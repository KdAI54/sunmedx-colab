import { GoogleGenAI } from '@google/genai';

interface AssetFetcher {
  fetch(input: Request | string): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetFetcher;
  FIREBASE_API_KEY?: string;
  VITE_FIREBASE_API_KEY?: string;
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_APP_ID?: string;
  FIREBASE_AUTH_DOMAIN?: string;
  FIREBASE_FIRESTORE_DATABASE_ID?: string;
  FIREBASE_STORAGE_BUCKET?: string;
  FIREBASE_MESSAGING_SENDER_ID?: string;
  STRIPE_SECRET_KEY?: string;
  GEMINI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  OPENAI_API_KEY?: string;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return new Response(
        JSON.stringify({ ok: true, service: 'sunmedx-colab' }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    if (url.pathname === '/api/firebase-config') {
      const payload = {
        apiKey: env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || '',
        projectId: env.FIREBASE_PROJECT_ID || '',
        appId: env.FIREBASE_APP_ID || '',
        authDomain: env.FIREBASE_AUTH_DOMAIN || '',
        firestoreDatabaseId: env.FIREBASE_FIRESTORE_DATABASE_ID || '',
        storageBucket: env.FIREBASE_STORAGE_BUCKET || '',
        messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || '',
      };

      return new Response(JSON.stringify(payload), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      });
    }

    if (url.pathname === '/api/ai-engines') {
      return new Response(
        JSON.stringify({
          engines: {
            gemini: Boolean(env.GEMINI_API_KEY),
            claude: Boolean(env.ANTHROPIC_API_KEY),
            gpt4o: Boolean(env.OPENAI_API_KEY),
          },
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    if (url.pathname === '/api/ai-solve' && request.method === 'POST') {
      const jsonHeaders = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      };
      try {
        const body = (await request.json()) as {
          engine?: string;
          systemPrompt?: string;
          prompt?: string;
          depth?: string;
        };
        const engine = body.engine || 'gemini';
        const systemPrompt = String(body.systemPrompt || '');
        const prompt = String(body.prompt || '').trim();
        const maxTokens =
          body.depth === 'quick'
            ? 1024
            : body.depth === 'deep'
              ? 3600
              : 2048;

        if (!prompt) {
          return new Response(
            JSON.stringify({ ok: false, error: 'Prompt is required.' }),
            { status: 400, headers: jsonHeaders }
          );
        }

        if (engine === 'gemini') {
          if (!env.GEMINI_API_KEY) {
            return new Response(
              JSON.stringify({
                ok: false,
                missingKey: true,
                error: 'GEMINI_API_KEY is not configured in Worker secrets.',
              }),
              { status: 501, headers: jsonHeaders }
            );
          }
          const ai = new GoogleGenAI({
            apiKey: env.GEMINI_API_KEY,
            httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
          });
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              systemInstruction: systemPrompt || undefined,
              temperature: 0.65,
              maxOutputTokens: maxTokens,
            },
          });
          const text = response.text?.trim() || '';
          if (!text) {
            return new Response(
              JSON.stringify({
                ok: false,
                error: 'Gemini returned an empty response.',
              }),
              { status: 502, headers: jsonHeaders }
            );
          }
          return new Response(
            JSON.stringify({
              ok: true,
              engine: 'gemini',
              model: 'gemini-4-hydrogen',
              content: text,
            }),
            { headers: jsonHeaders }
          );
        }

        if (engine === 'claude') {
          if (!env.ANTHROPIC_API_KEY) {
            return new Response(
              JSON.stringify({
                ok: false,
                missingKey: true,
                error:
                  'Claude Sonnet requires ANTHROPIC_API_KEY in Worker secrets. Select Gemini to run immediately, or configure ANTHROPIC_API_KEY.',
              }),
              { status: 501, headers: jsonHeaders }
            );
          }
          const upstream = await fetch(
            'https://api.anthropic.com/v1/messages',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-api-key': env.ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01',
              },
              body: JSON.stringify({
                model: 'claude-sonnet-4-6',
                max_tokens: maxTokens,
                system: systemPrompt,
                messages: [{ role: 'user', content: prompt }],
              }),
            }
          );
          const data = (await upstream.json()) as {
            content?: Array<{ text?: string }>;
            error?: { message?: string };
          };
          if (!upstream.ok) {
            return new Response(
              JSON.stringify({
                ok: false,
                error: data.error?.message || 'Anthropic API request failed.',
              }),
              { status: upstream.status, headers: jsonHeaders }
            );
          }
          return new Response(
            JSON.stringify({
              ok: true,
              engine: 'claude',
              model: 'claude-sonnet-4-6',
              content: data.content?.[0]?.text?.trim() || '',
            }),
            { headers: jsonHeaders }
          );
        }

        if (engine === 'gpt4o') {
          if (!env.OPENAI_API_KEY) {
            return new Response(
              JSON.stringify({
                ok: false,
                missingKey: true,
                error:
                  'GPT-4o requires OPENAI_API_KEY in Worker secrets. Select Gemini to run immediately, or configure OPENAI_API_KEY.',
              }),
              { status: 501, headers: jsonHeaders }
            );
          }
          const upstream = await fetch(
            'https://api.openai.com/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${env.OPENAI_API_KEY}`,
              },
              body: JSON.stringify({
                model: 'gpt-4o',
                max_tokens: maxTokens,
                temperature: 0.65,
                messages: [
                  ...(systemPrompt
                    ? [{ role: 'system', content: systemPrompt }]
                    : []),
                  { role: 'user', content: prompt },
                ],
              }),
            }
          );
          const data = (await upstream.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            error?: { message?: string };
          };
          if (!upstream.ok) {
            return new Response(
              JSON.stringify({
                ok: false,
                error: data.error?.message || 'OpenAI API request failed.',
              }),
              { status: upstream.status, headers: jsonHeaders }
            );
          }
          return new Response(
            JSON.stringify({
              ok: true,
              engine: 'gpt4o',
              model: 'gpt-4o',
              content: data.choices?.[0]?.message?.content?.trim() || '',
            }),
            { headers: jsonHeaders }
          );
        }

        return new Response(
          JSON.stringify({ ok: false, error: 'Unsupported AI engine.' }),
          { status: 400, headers: jsonHeaders }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({
            ok: false,
            error:
              err instanceof Error ? err.message : 'AI generation failed.',
          }),
          { status: 500, headers: jsonHeaders }
        );
      }
    }

    if (
      url.pathname === '/api/create-payment-intent' &&
      request.method === 'POST'
    ) {
      if (!env.STRIPE_SECRET_KEY) {
        return new Response(
          JSON.stringify({
            ok: false,
            status: 'coming_soon',
            error:
              'International Stripe USD payments are coming soon. Join the waitlist to get notified.',
          }),
          {
            status: 501,
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-store',
            },
          }
        );
      }

      try {
        const body = (await request.json()) as {
          amount?: number;
          currency?: string;
          colabTitle?: string;
          userId?: string;
        };
        const amountCents = Math.max(100, Math.round(Number(body.amount) || 0));
        const currency =
          typeof body.currency === 'string' && body.currency.length === 3
            ? body.currency.toLowerCase()
            : 'usd';

        const params = new URLSearchParams();
        params.set('amount', String(amountCents));
        params.set('currency', currency);
        params.set('automatic_payment_methods[enabled]', 'true');
        if (body.colabTitle) {
          params.set(
            'description',
            `⊕ Colab Recognition: ${String(body.colabTitle).slice(0, 120)}`
          );
        }
        if (body.userId) {
          params.set('metadata[userId]', String(body.userId).slice(0, 128));
        }

        const stripeRes = await fetch(
          'https://api.stripe.com/v1/payment_intents',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        );

        const stripeJson = (await stripeRes.json()) as {
          client_secret?: string;
          error?: { message?: string };
        };

        if (!stripeRes.ok || !stripeJson.client_secret) {
          return new Response(
            JSON.stringify({
              ok: false,
              error:
                stripeJson.error?.message ||
                'Failed to create Stripe PaymentIntent.',
            }),
            {
              status: stripeRes.status || 500,
              headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-store',
              },
            }
          );
        }

        return new Response(
          JSON.stringify({
            ok: true,
            clientSecret: stripeJson.client_secret,
          }),
          {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-store',
            },
          }
        );
      } catch {
        return new Response(
          JSON.stringify({ ok: false, error: 'Invalid payment payload.' }),
          {
            status: 400,
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-store',
            },
          }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
