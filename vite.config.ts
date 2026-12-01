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

const SUPERADMIN_EMAILS = ['gml87518@gmail.com', 'krishnadigitalai@gmail.com'];

function formatPhoneE164(raw: string): string {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 10 || digits.length > 15) return '';
  return `+${digits}`;
}

function isValidEmailAddress(raw: string): boolean {
  const trimmed = String(raw || '').trim();
  return (
    trimmed.length >= 5 &&
    trimmed.length <= 160 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  );
}

async function verifyFirebaseBearerToken(
  authHeader: string | undefined,
  firebaseApiKey: string,
): Promise<{ok: true; uid: string; email: string; emailVerified: boolean} | {ok: false; error: string}> {
  const match = String(authHeader || '').match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();
  if (!idToken) {
    return {ok: false, error: 'Missing Authorization Bearer token.'};
  }
  if (firebaseApiKey) {
    try {
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({idToken}),
        },
      );
      if (!lookupRes.ok) {
        return {ok: false, error: 'Invalid or expired Firebase session token.'};
      }
      const data = (await lookupRes.json()) as {
        users?: Array<{localId?: string; email?: string; emailVerified?: boolean}>;
      };
      const user = data.users?.[0];
      if (!user?.localId) {
        return {ok: false, error: 'Firebase user not found for token.'};
      }
      return {
        ok: true,
        uid: user.localId,
        email: (user.email || '').toLowerCase(),
        emailVerified: Boolean(user.emailVerified),
      };
    } catch {
      return {ok: false, error: 'Failed to verify Firebase session token.'};
    }
  }
  return {ok: false, error: 'FIREBASE_API_KEY is not configured for server verification.'};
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

          server.middlewares.use('/api/whatsapp/status', (_req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            const hasKey = Boolean(resolveKey('BREVO_API_KEY'));
            const hasSender = Boolean(resolveKey('BREVO_WHATSAPP_SENDER'));
            res.end(
              JSON.stringify({
                configured: hasKey && hasSender,
                hasApiKey: hasKey,
                hasSender,
                provider: 'brevo',
              }),
            );
          });

          server.middlewares.use('/api/whatsapp/send', async (req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.end(JSON.stringify({ok: false, error: 'Method not allowed'}));
              return;
            }
            const fbKey =
              resolveKey('FIREBASE_API_KEY') ||
              resolveKey('VITE_FIREBASE_API_KEY');
            const authCheck = await verifyFirebaseBearerToken(
              req.headers.authorization,
              fbKey,
            );
            if (!authCheck.ok) {
              res.statusCode = 401;
              res.end(JSON.stringify({ok: false, error: authCheck.error}));
              return;
            }

            const brevoKey = resolveKey('BREVO_API_KEY');
            const senderRaw = resolveKey('BREVO_WHATSAPP_SENDER');
            const senderNumber = formatPhoneE164(senderRaw);
            if (!brevoKey || !senderNumber) {
              res.statusCode = 501;
              res.end(
                JSON.stringify({
                  ok: false,
                  missingSecret: true,
                  error:
                    'Brevo WhatsApp requires BREVO_API_KEY and BREVO_WHATSAPP_SENDER in server secrets.',
                }),
              );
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
                phoneNumber?: string;
                text?: string;
                templateId?: number;
                params?: Record<string, string>;
              };
              const recipient = formatPhoneE164(body.phoneNumber || '');
              const text = String(body.text || '').trim().slice(0, 1000);
              if (!recipient) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'Valid recipient WhatsApp number is required.',
                  }),
                );
                return;
              }
              if (!text && !body.templateId) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'Message text or templateId is required.',
                  }),
                );
                return;
              }

              const brevoPayload: Record<string, unknown> = {
                senderNumber,
                contactNumbers: [recipient],
              };
              if (typeof body.templateId === 'number' && body.templateId > 0) {
                brevoPayload.templateId = body.templateId;
                if (body.params) brevoPayload.params = body.params;
              } else {
                brevoPayload.text = text;
              }

              const upstream = await fetch(
                'https://api.brevo.com/v3/whatsapp/sendMessage',
                {
                  method: 'POST',
                  headers: {
                    'api-key': brevoKey,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(brevoPayload),
                },
              );
              const data = (await upstream.json().catch(() => ({}))) as {
                message?: string;
                messageId?: string;
              };
              if (!upstream.ok) {
                res.statusCode = upstream.status;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: data.message || 'Brevo WhatsApp send failed.',
                  }),
                );
                return;
              }
              res.end(
                JSON.stringify({
                  ok: true,
                  messageId: data.messageId || 'sent',
                }),
              );
            } catch (err) {
              res.statusCode = 500;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: extractReadableError(err, 'WhatsApp send failed.'),
                }),
              );
            }
          });

          server.middlewares.use('/api/whatsapp/broadcast', async (req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.end(JSON.stringify({ok: false, error: 'Method not allowed'}));
              return;
            }
            const fbKey =
              resolveKey('FIREBASE_API_KEY') ||
              resolveKey('VITE_FIREBASE_API_KEY');
            const authCheck = await verifyFirebaseBearerToken(
              req.headers.authorization,
              fbKey,
            );
            if (!authCheck.ok) {
              res.statusCode = 401;
              res.end(JSON.stringify({ok: false, error: authCheck.error}));
              return;
            }
            if (
              !authCheck.emailVerified ||
              !SUPERADMIN_EMAILS.includes(authCheck.email)
            ) {
              res.statusCode = 403;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: 'Super Admin authorization required for broadcasts.',
                }),
              );
              return;
            }

            const brevoKey = resolveKey('BREVO_API_KEY');
            const senderNumber = formatPhoneE164(
              resolveKey('BREVO_WHATSAPP_SENDER'),
            );
            if (!brevoKey || !senderNumber) {
              res.statusCode = 501;
              res.end(
                JSON.stringify({
                  ok: false,
                  missingSecret: true,
                  error:
                    'Brevo WhatsApp requires BREVO_API_KEY and BREVO_WHATSAPP_SENDER in server secrets.',
                }),
              );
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
                message?: string;
                recipients?: string[];
              };
              const message = String(body.message || '').trim().slice(0, 500);
              const recipients = Array.isArray(body.recipients)
                ? body.recipients
                    .map((p) => formatPhoneE164(p))
                    .filter(Boolean)
                    .slice(0, 500)
                : [];
              if (message.length < 2) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'Broadcast message must be at least 2 characters.',
                  }),
                );
                return;
              }
              if (recipients.length === 0) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'No valid opted-in recipient phone numbers provided.',
                  }),
                );
                return;
              }

              let sentCount = 0;
              let failedCount = 0;
              const formattedText = `🔬 *SunMedX Colab*\n\n${message}\n\nsunmedxcolab.com`;

              for (const phone of recipients) {
                try {
                  const upstream = await fetch(
                    'https://api.brevo.com/v3/whatsapp/sendMessage',
                    {
                      method: 'POST',
                      headers: {
                        'api-key': brevoKey,
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({
                        senderNumber,
                        contactNumbers: [phone],
                        text: formattedText,
                      }),
                    },
                  );
                  if (upstream.ok) {
                    sentCount += 1;
                  } else {
                    failedCount += 1;
                  }
                } catch {
                  failedCount += 1;
                }
                await new Promise((r) => setTimeout(r, 80));
              }

              res.end(
                JSON.stringify({
                  ok: true,
                  sentCount,
                  failedCount,
                  total: recipients.length,
                }),
              );
            } catch (err) {
              res.statusCode = 500;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: extractReadableError(err, 'Broadcast failed.'),
                }),
              );
            }
          });

          server.middlewares.use('/api/email/status', (_req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            const hasApiKey = Boolean(resolveKey('BREVO_API_KEY'));
            const senderEmail = (
              resolveKey('BREVO_SENDER_EMAIL') ||
              resolveKey('BREVO_EMAIL_SENDER') ||
              'noreply@sunmedx.com'
            ).trim();
            res.end(
              JSON.stringify({
                configured: hasApiKey,
                hasApiKey,
                senderEmail,
                senderName: 'SunMedX Colab',
                replyTo: 'krishnadigitalai@gmail.com',
                provider: 'brevo',
              }),
            );
          });

          server.middlewares.use('/api/email/send', async (req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.end(JSON.stringify({ok: false, error: 'Method not allowed'}));
              return;
            }
            const fbKey =
              resolveKey('FIREBASE_API_KEY') ||
              resolveKey('VITE_FIREBASE_API_KEY');
            const authCheck = await verifyFirebaseBearerToken(
              req.headers.authorization,
              fbKey,
            );
            if (!authCheck.ok) {
              res.statusCode = 401;
              res.end(JSON.stringify({ok: false, error: authCheck.error}));
              return;
            }

            const brevoKey = resolveKey('BREVO_API_KEY');
            if (!brevoKey) {
              res.statusCode = 501;
              res.end(
                JSON.stringify({
                  ok: false,
                  missingSecret: true,
                  error:
                    'Brevo Email requires BREVO_API_KEY in server secrets.',
                }),
              );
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
                toEmail?: string;
                toName?: string;
                subject?: string;
                htmlContent?: string;
                priority?: 'high' | 'normal';
              };

              const toEmail = String(body.toEmail || '').trim();
              const toEmailLower = toEmail.toLowerCase();
              const toName = String(body.toName || '').trim().slice(0, 100);
              const subject = String(body.subject || '').trim().slice(0, 200);
              const htmlContent = String(body.htmlContent || '').slice(0, 120000);
              const priority = body.priority === 'high' ? 'high' : 'normal';

              if (!isValidEmailAddress(toEmail)) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'Valid recipient email address is required.',
                  }),
                );
                return;
              }

              const isCallerSuperAdmin =
                authCheck.emailVerified &&
                SUPERADMIN_EMAILS.includes(authCheck.email);
              const isSelfOrAdmin =
                (authCheck.email && toEmailLower === authCheck.email) ||
                SUPERADMIN_EMAILS.includes(toEmailLower);
              if (!isCallerSuperAdmin && !isSelfOrAdmin) {
                res.statusCode = 403;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error:
                      'Cross-user transactional email dispatch requires Super Admin authorization.',
                  }),
                );
                return;
              }

              if (!subject || !htmlContent) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'Email subject and HTML content are required.',
                  }),
                );
                return;
              }

              const senderEmail = (
                resolveKey('BREVO_SENDER_EMAIL') ||
                resolveKey('BREVO_EMAIL_SENDER') ||
                'noreply@sunmedx.com'
              ).trim();

              const brevoPayload: Record<string, unknown> = {
                sender: {
                  name: 'SunMedX Colab',
                  email: senderEmail,
                },
                to: [{email: toEmail, name: toName || toEmail}],
                replyTo: {
                  name: 'SunMedX Colab',
                  email: 'krishnadigitalai@gmail.com',
                },
                subject,
                htmlContent,
              };
              if (priority === 'high') {
                brevoPayload.headers = {
                  'X-Priority': '1',
                  'X-MSMail-Priority': 'High',
                };
              }

              const upstream = await fetch(
                'https://api.brevo.com/v3/smtp/email',
                {
                  method: 'POST',
                  headers: {
                    'api-key': brevoKey,
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                  },
                  body: JSON.stringify(brevoPayload),
                },
              );
              const data = (await upstream.json().catch(() => ({}))) as {
                message?: string;
                messageId?: string;
              };
              if (!upstream.ok) {
                res.statusCode = upstream.status;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: data.message || 'Brevo Email send failed.',
                  }),
                );
                return;
              }
              res.end(
                JSON.stringify({
                  ok: true,
                  messageId: data.messageId || 'sent',
                }),
              );
            } catch (err) {
              res.statusCode = 500;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: extractReadableError(err, 'Email send failed.'),
                }),
              );
            }
          });

          server.middlewares.use('/api/email/broadcast', async (req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'no-store');
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.end(JSON.stringify({ok: false, error: 'Method not allowed'}));
              return;
            }
            const fbKey =
              resolveKey('FIREBASE_API_KEY') ||
              resolveKey('VITE_FIREBASE_API_KEY');
            const authCheck = await verifyFirebaseBearerToken(
              req.headers.authorization,
              fbKey,
            );
            if (!authCheck.ok) {
              res.statusCode = 401;
              res.end(JSON.stringify({ok: false, error: authCheck.error}));
              return;
            }
            if (
              !authCheck.emailVerified ||
              !SUPERADMIN_EMAILS.includes(authCheck.email)
            ) {
              res.statusCode = 403;
              res.end(
                JSON.stringify({
                  ok: false,
                  error:
                    'Super Admin authorization required for email broadcasts.',
                }),
              );
              return;
            }

            const brevoKey = resolveKey('BREVO_API_KEY');
            if (!brevoKey) {
              res.statusCode = 501;
              res.end(
                JSON.stringify({
                  ok: false,
                  missingSecret: true,
                  error:
                    'Brevo Email requires BREVO_API_KEY in server secrets.',
                }),
              );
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
                subject?: string;
                htmlContent?: string;
                recipients?: Array<{email?: string; name?: string}>;
              };
              const subject = String(body.subject || '').trim().slice(0, 200);
              const htmlContent = String(body.htmlContent || '').slice(0, 120000);
              const dedupMap = new Map<string, {email: string; name: string}>();
              if (Array.isArray(body.recipients)) {
                for (const r of body.recipients) {
                  const em = String(r?.email || '').trim();
                  if (!isValidEmailAddress(em)) continue;
                  const key = em.toLowerCase();
                  if (!dedupMap.has(key)) {
                    dedupMap.set(key, {
                      email: em,
                      name: String(r?.name || em).trim().slice(0, 100),
                    });
                  }
                  if (dedupMap.size >= 500) break;
                }
              }
              const recipients = Array.from(dedupMap.values());

              if (subject.length < 2 || htmlContent.length < 10) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'Broadcast subject and HTML body are required.',
                  }),
                );
                return;
              }
              if (recipients.length === 0) {
                res.statusCode = 400;
                res.end(
                  JSON.stringify({
                    ok: false,
                    error: 'No valid opted-in recipient email addresses provided.',
                  }),
                );
                return;
              }

              const senderEmail = (
                resolveKey('BREVO_SENDER_EMAIL') ||
                resolveKey('BREVO_EMAIL_SENDER') ||
                'noreply@sunmedx.com'
              ).trim();

              let sentCount = 0;
              let failedCount = 0;

              for (const rec of recipients) {
                try {
                  const upstream = await fetch(
                    'https://api.brevo.com/v3/smtp/email',
                    {
                      method: 'POST',
                      headers: {
                        'api-key': brevoKey,
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                      },
                      body: JSON.stringify({
                        sender: {name: 'SunMedX Colab', email: senderEmail},
                        to: [{email: rec.email, name: rec.name}],
                        replyTo: {
                          name: 'SunMedX Colab',
                          email: 'krishnadigitalai@gmail.com',
                        },
                        subject,
                        htmlContent,
                      }),
                    },
                  );
                  if (upstream.ok) {
                    sentCount += 1;
                  } else {
                    failedCount += 1;
                  }
                } catch {
                  failedCount += 1;
                }
                await new Promise((r) => setTimeout(r, 60));
              }

              res.end(
                JSON.stringify({
                  ok: true,
                  sentCount,
                  failedCount,
                  total: recipients.length,
                }),
              );
            } catch (err) {
              res.statusCode = 500;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: extractReadableError(err, 'Email broadcast failed.'),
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
