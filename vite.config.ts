import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {GoogleGenAI, ThinkingLevel} from '@google/genai';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const ALLOWED_MODELS = {
  gemini: ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const,
  claude: ['claude-sonnet-4-6', 'claude-haiku-4-5'] as const,
  gpt4o: ['gpt-4o', 'gpt-4o-mini'] as const,
};

function extractReadableError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || fallback);
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') || trimmed.includes('"error"')) {
    try {
      const jsonStart = trimmed.indexOf('{');
      const parsed = JSON.parse(trimmed.slice(jsonStart)) as {
        error?: {code?: number; message?: string; status?: string};
        message?: string;
      };
      if (parsed.error?.code === 503 || parsed.error?.status === 'UNAVAILABLE') {
        return 'This model is temporarily experiencing high demand (503). Please try Gemini 3.1 Flash Lite or retry shortly.';
      }
      if (parsed.error?.message) return parsed.error.message;
      if (parsed.message) return parsed.message;
    } catch {
      // fall through
    }
  }
  return trimmed || fallback;
}

function isTransientDemandError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted')
  );
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');

  const resolveKey = (name: string) => process.env[name] || env[name] || '';

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Dev-only endpoints mirroring src/worker.ts so server secrets work in both dev and Cloudflare Workers
      {
        name: 'sunmedx-runtime-api-dev',
        configureServer(server) {
          server.middlewares.use('/api/firebase-config', (_req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            res.end(
              JSON.stringify({
                apiKey:
                  resolveKey('FIREBASE_API_KEY') ||
                  resolveKey('VITE_FIREBASE_API_KEY'),
              }),
            );
          });

          server.middlewares.use('/api/ai-engines', (_req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            res.end(
              JSON.stringify({
                engines: {
                  gemini: Boolean(resolveKey('GEMINI_API_KEY')),
                  claude: Boolean(resolveKey('ANTHROPIC_API_KEY')),
                  gpt4o: Boolean(resolveKey('OPENAI_API_KEY')),
                },
                models: ALLOWED_MODELS,
              }),
            );
          });

          server.middlewares.use('/api/ai-solve', async (req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.end(JSON.stringify({ok: false, error: 'Method not allowed'}));
              return;
            }

            try {
              const chunks: Buffer[] = [];
              for await (const chunk of req) {
                chunks.push(
                  typeof chunk === 'string' ? Buffer.from(chunk) : chunk,
                );
              }
              const body = JSON.parse(
                Buffer.concat(chunks).toString('utf8') || '{}',
              ) as {
                engine?: string;
                model?: string;
                autoFallback?: boolean;
                systemPrompt?: string;
                prompt?: string;
                depth?: string;
              };

              const engine = body.engine || 'gemini';
              const systemPrompt = String(body.systemPrompt || '');
              const prompt = String(body.prompt || '').trim();
              const autoFallback = body.autoFallback !== false;
              const maxTokens =
                body.depth === 'quick'
                  ? 1024
                  : body.depth === 'deep'
                    ? 3600
                    : 2048;

              if (!prompt) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({ok: false, error: 'Prompt is required.'}),
                );
                return;
              }

              if (engine === 'gemini') {
                const apiKey = resolveKey('GEMINI_API_KEY');
                if (!apiKey) {
                  res.statusCode = 501;
                  res.end(
                    JSON.stringify({
                      ok: false,
                      missingKey: true,
                      error:
                        'GEMINI_API_KEY is not configured in server secrets.',
                    }),
                  );
                  return;
                }

                const primaryModel = ALLOWED_MODELS.gemini.includes(
                  body.model as (typeof ALLOWED_MODELS.gemini)[number],
                )
                  ? (body.model as (typeof ALLOWED_MODELS.gemini)[number])
                  : 'gemini-4-hydrogen';
                const alternateModel =
                  primaryModel === 'gemini-4-hydrogen'
                    ? 'gemini-3.1-flash-lite'
                    : 'gemini-4-hydrogen';

                const thinkingLevel =
                  body.depth === 'quick'
                    ? ThinkingLevel.LOW
                    : body.depth === 'deep'
                      ? ThinkingLevel.HIGH
                      : ThinkingLevel.MEDIUM;

                const ai = new GoogleGenAI({
                  apiKey,
                  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
                });

                const callGemini = async (modelId: string) => {
                  const response = await ai.models.generateContent({
                    model: modelId,
                    contents: prompt,
                    config: {
                      systemInstruction: systemPrompt || undefined,
                      thinkingConfig: {thinkingLevel},
                    },
                  });
                  return response.text?.trim() || '';
                };

                const candidates = autoFallback
                  ? [primaryModel, primaryModel, alternateModel]
                  : [primaryModel];
                let lastErr: unknown = null;

                for (let i = 0; i < candidates.length; i++) {
                  const modelId = candidates[i];
                  if (i === 1) {
                    await new Promise((r) => setTimeout(r, 450));
                  }
                  try {
                    const text = await callGemini(modelId);
                    if (!text) {
                      throw new Error('Gemini returned an empty response.');
                    }
                    res.end(
                      JSON.stringify({
                        ok: true,
                        engine: 'gemini',
                        model: modelId,
                        fallbackFrom:
                          modelId !== primaryModel ? primaryModel : undefined,
                        content: text,
                      }),
                    );
                    return;
                  } catch (err) {
                    lastErr = err;
                    if (!isTransientDemandError(err) || i === candidates.length - 1) {
                      break;
                    }
                  }
                }

                res.statusCode = isTransientDemandError(lastErr) ? 503 : 502;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: extractReadableError(
                      lastErr,
                      'Gemini request could not be completed.',
                    ),
                  }),
                );
                return;
              }

              if (engine === 'claude') {
                const apiKey = resolveKey('ANTHROPIC_API_KEY');
                if (!apiKey) {
                  res.statusCode = 501;
                  res.end(
                    JSON.stringify({
                      ok: false,
                      missingKey: true,
                      error:
                        'Claude Sonnet requires ANTHROPIC_API_KEY in server/Worker secrets. Select Gemini to run immediately, or configure ANTHROPIC_API_KEY.',
                    }),
                  );
                  return;
                }
                const modelId = ALLOWED_MODELS.claude.includes(
                  body.model as (typeof ALLOWED_MODELS.claude)[number],
                )
                  ? (body.model as string)
                  : 'claude-sonnet-4-6';

                const upstream = await fetch(
                  'https://api.anthropic.com/v1/messages',
                  {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'x-api-key': apiKey,
                      'anthropic-version': '2023-06-01',
                    },
                    body: JSON.stringify({
                      model: modelId,
                      max_tokens: maxTokens,
                      system: systemPrompt,
                      messages: [{role: 'user', content: prompt}],
                    }),
                  },
                );
                const data = (await upstream.json()) as {
                  content?: Array<{text?: string}>;
                  error?: {message?: string};
                };
                if (!upstream.ok) {
                  res.statusCode = upstream.status;
                  res.end(
                    JSON.stringify({
                      ok: false,
                      error:
                        data.error?.message || 'Anthropic API request failed.',
                    }),
                  );
                  return;
                }
                const text = data.content?.[0]?.text?.trim() || '';
                res.end(
                  JSON.stringify({
                    ok: true,
                    engine: 'claude',
                    model: modelId,
                    content: text,
                  }),
                );
                return;
              }

              if (engine === 'gpt4o') {
                const apiKey = resolveKey('OPENAI_API_KEY');
                if (!apiKey) {
                  res.statusCode = 501;
                  res.end(
                    JSON.stringify({
                      ok: false,
                      missingKey: true,
                      error:
                        'GPT-4o requires OPENAI_API_KEY in server/Worker secrets. Select Gemini to run immediately, or configure OPENAI_API_KEY.',
                    }),
                  );
                  return;
                }
                const modelId = ALLOWED_MODELS.gpt4o.includes(
                  body.model as (typeof ALLOWED_MODELS.gpt4o)[number],
                )
                  ? (body.model as string)
                  : 'gpt-4o';

                const upstream = await fetch(
                  'https://api.openai.com/v1/chat/completions',
                  {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${apiKey}`,
                    },
                    body: JSON.stringify({
                      model: modelId,
                      max_tokens: maxTokens,
                      temperature: 0.65,
                      messages: [
                        ...(systemPrompt
                          ? [{role: 'system', content: systemPrompt}]
                          : []),
                        {role: 'user', content: prompt},
                      ],
                    }),
                  },
                );
                const data = (await upstream.json()) as {
                  choices?: Array<{message?: {content?: string}}>;
                  error?: {message?: string};
                };
                if (!upstream.ok) {
                  res.statusCode = upstream.status;
                  res.end(
                    JSON.stringify({
                      ok: false,
                      error:
                        data.error?.message || 'OpenAI API request failed.',
                    }),
                  );
                  return;
                }
                const text = data.choices?.[0]?.message?.content?.trim() || '';
                res.end(
                  JSON.stringify({
                    ok: true,
                    engine: 'gpt4o',
                    model: modelId,
                    content: text,
                  }),
                );
                return;
              }

              res.statusCode = 400;
              res.end(
                JSON.stringify({ok: false, error: 'Unsupported AI engine.'}),
              );
            } catch (err) {
              res.statusCode = 500;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: extractReadableError(err, 'AI generation failed.'),
                }),
              );
            }
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
