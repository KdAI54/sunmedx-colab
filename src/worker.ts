import { GoogleGenAI, ThinkingLevel } from '@google/genai';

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
        error?: { code?: number; message?: string; status?: string };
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
  const msg = (
    err instanceof Error ? err.message : String(err || '')
  ).toLowerCase();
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
  authHeader: string | null,
  firebaseApiKey: string
): Promise<
  | { ok: true; uid: string; email: string; emailVerified: boolean }
  | { ok: false; error: string }
> {
  const match = String(authHeader || '').match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();
  if (!idToken) {
    return { ok: false, error: 'Missing Authorization Bearer token.' };
  }
  if (!firebaseApiKey) {
    return {
      ok: false,
      error: 'FIREBASE_API_KEY is not configured in Worker secrets.',
    };
  }
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      return { ok: false, error: 'Invalid or expired Firebase session token.' };
    }
    const data = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) {
      return { ok: false, error: 'Firebase user not found for token.' };
    }
    return {
      ok: true,
      uid: user.localId,
      email: (user.email || '').toLowerCase(),
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return { ok: false, error: 'Failed to verify Firebase session token.' };
  }
}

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
  BREVO_API_KEY?: string;
  BREVO_SENDER_EMAIL?: string;
  BREVO_EMAIL_SENDER?: string;
  BREVO_WHATSAPP_SENDER?: string;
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
          models: ALLOWED_MODELS,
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

          const primaryModel = ALLOWED_MODELS.gemini.includes(
            body.model as (typeof ALLOWED_MODELS.gemini)[number]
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
            apiKey: env.GEMINI_API_KEY,
            httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
          });

          const callGemini = async (modelId: string) => {
            const response = await ai.models.generateContent({
              model: modelId,
              contents: prompt,
              config: {
                systemInstruction: systemPrompt || undefined,
                thinkingConfig: { thinkingLevel },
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
              return new Response(
                JSON.stringify({
                  ok: true,
                  engine: 'gemini',
                  model: modelId,
                  fallbackFrom:
                    modelId !== primaryModel ? primaryModel : undefined,
                  content: text,
                }),
                { headers: jsonHeaders }
              );
            } catch (err) {
              lastErr = err;
              if (!isTransientDemandError(err) || i === candidates.length - 1) {
                break;
              }
            }
          }

          return new Response(
            JSON.stringify({
              ok: false,
              error: extractReadableError(
                lastErr,
                'Gemini request could not be completed.'
              ),
            }),
            {
              status: isTransientDemandError(lastErr) ? 503 : 502,
              headers: jsonHeaders,
            }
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
          const modelId = ALLOWED_MODELS.claude.includes(
            body.model as (typeof ALLOWED_MODELS.claude)[number]
          )
            ? (body.model as string)
            : 'claude-sonnet-4-6';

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
                model: modelId,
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
              model: modelId,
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
          const modelId = ALLOWED_MODELS.gpt4o.includes(
            body.model as (typeof ALLOWED_MODELS.gpt4o)[number]
          )
            ? (body.model as string)
            : 'gpt-4o';

          const upstream = await fetch(
            'https://api.openai.com/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${env.OPENAI_API_KEY}`,
              },
              body: JSON.stringify({
                model: modelId,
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
              model: modelId,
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
            error: extractReadableError(err, 'AI generation failed.'),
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

    if (url.pathname === '/api/whatsapp/status') {
      const hasApiKey = Boolean(env.BREVO_API_KEY);
      const hasSender = Boolean(env.BREVO_WHATSAPP_SENDER);
      return new Response(
        JSON.stringify({
          configured: hasApiKey && hasSender,
          hasApiKey,
          hasSender,
          provider: 'brevo',
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    if (url.pathname === '/api/whatsapp/send' && request.method === 'POST') {
      const jsonHeaders = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      };
      const fbKey = env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || '';
      const authCheck = await verifyFirebaseBearerToken(
        request.headers.get('Authorization'),
        fbKey
      );
      if (!authCheck.ok) {
        return new Response(
          JSON.stringify({ ok: false, error: authCheck.error }),
          { status: 401, headers: jsonHeaders }
        );
      }

      const senderNumber = formatPhoneE164(env.BREVO_WHATSAPP_SENDER || '');
      if (!env.BREVO_API_KEY || !senderNumber) {
        return new Response(
          JSON.stringify({
            ok: false,
            missingSecret: true,
            error:
              'Brevo WhatsApp requires BREVO_API_KEY and BREVO_WHATSAPP_SENDER in Worker secrets.',
          }),
          { status: 501, headers: jsonHeaders }
        );
      }

      try {
        const body = (await request.json()) as {
          phoneNumber?: string;
          text?: string;
          templateId?: number;
          params?: Record<string, string>;
        };
        const recipient = formatPhoneE164(body.phoneNumber || '');
        const text = String(body.text || '').trim().slice(0, 1000);
        if (!recipient) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'Valid recipient WhatsApp number is required.',
            }),
            { status: 400, headers: jsonHeaders }
          );
        }
        if (!text && !body.templateId) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'Message text or templateId is required.',
            }),
            { status: 400, headers: jsonHeaders }
          );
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
              'api-key': env.BREVO_API_KEY,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(brevoPayload),
          }
        );
        const data = (await upstream.json().catch(() => ({}))) as {
          message?: string;
          messageId?: string;
        };
        if (!upstream.ok) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: data.message || 'Brevo WhatsApp send failed.',
            }),
            { status: upstream.status, headers: jsonHeaders }
          );
        }
        return new Response(
          JSON.stringify({ ok: true, messageId: data.messageId || 'sent' }),
          { headers: jsonHeaders }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: extractReadableError(err, 'WhatsApp send failed.'),
          }),
          { status: 500, headers: jsonHeaders }
        );
      }
    }

    if (
      url.pathname === '/api/whatsapp/broadcast' &&
      request.method === 'POST'
    ) {
      const jsonHeaders = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      };
      const fbKey = env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || '';
      const authCheck = await verifyFirebaseBearerToken(
        request.headers.get('Authorization'),
        fbKey
      );
      if (!authCheck.ok) {
        return new Response(
          JSON.stringify({ ok: false, error: authCheck.error }),
          { status: 401, headers: jsonHeaders }
        );
      }
      if (
        !authCheck.emailVerified ||
        !SUPERADMIN_EMAILS.includes(authCheck.email)
      ) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Super Admin authorization required for broadcasts.',
          }),
          { status: 403, headers: jsonHeaders }
        );
      }

      const senderNumber = formatPhoneE164(env.BREVO_WHATSAPP_SENDER || '');
      if (!env.BREVO_API_KEY || !senderNumber) {
        return new Response(
          JSON.stringify({
            ok: false,
            missingSecret: true,
            error:
              'Brevo WhatsApp requires BREVO_API_KEY and BREVO_WHATSAPP_SENDER in Worker secrets.',
          }),
          { status: 501, headers: jsonHeaders }
        );
      }

      try {
        const body = (await request.json()) as {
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
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'Broadcast message must be at least 2 characters.',
            }),
            { status: 400, headers: jsonHeaders }
          );
        }
        if (recipients.length === 0) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'No valid opted-in recipient phone numbers provided.',
            }),
            { status: 400, headers: jsonHeaders }
          );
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
                  'api-key': env.BREVO_API_KEY,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  senderNumber,
                  contactNumbers: [phone],
                  text: formattedText,
                }),
              }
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

        return new Response(
          JSON.stringify({
            ok: true,
            sentCount,
            failedCount,
            total: recipients.length,
          }),
          { headers: jsonHeaders }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: extractReadableError(err, 'Broadcast failed.'),
          }),
          { status: 500, headers: jsonHeaders }
        );
      }
    }

    if (url.pathname === '/api/email/status') {
      const hasApiKey = Boolean(env.BREVO_API_KEY);
      const senderEmail = (
        env.BREVO_SENDER_EMAIL ||
        env.BREVO_EMAIL_SENDER ||
        'noreply@sunmedx.com'
      ).trim();
      return new Response(
        JSON.stringify({
          configured: hasApiKey,
          hasApiKey,
          senderEmail,
          senderName: 'SunMedX Colab',
          replyTo: 'krishnadigitalai@gmail.com',
          provider: 'brevo',
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    if (url.pathname === '/api/email/send' && request.method === 'POST') {
      const jsonHeaders = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      };
      const fbKey = env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || '';
      const authCheck = await verifyFirebaseBearerToken(
        request.headers.get('Authorization'),
        fbKey
      );
      if (!authCheck.ok) {
        return new Response(
          JSON.stringify({ ok: false, error: authCheck.error }),
          { status: 401, headers: jsonHeaders }
        );
      }

      if (!env.BREVO_API_KEY) {
        return new Response(
          JSON.stringify({
            ok: false,
            missingSecret: true,
            error: 'Brevo Email requires BREVO_API_KEY in Worker secrets.',
          }),
          { status: 501, headers: jsonHeaders }
        );
      }

      try {
        const body = (await request.json()) as {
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
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'Valid recipient email address is required.',
            }),
            { status: 400, headers: jsonHeaders }
          );
        }

        const isCallerSuperAdmin =
          authCheck.emailVerified &&
          SUPERADMIN_EMAILS.includes(authCheck.email);
        const isSelfOrAdmin =
          (authCheck.email && toEmailLower === authCheck.email) ||
          SUPERADMIN_EMAILS.includes(toEmailLower);
        if (!isCallerSuperAdmin && !isSelfOrAdmin) {
          return new Response(
            JSON.stringify({
              ok: false,
              error:
                'Cross-user transactional email dispatch requires Super Admin authorization.',
            }),
            { status: 403, headers: jsonHeaders }
          );
        }

        if (!subject || !htmlContent) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'Email subject and HTML content are required.',
            }),
            { status: 400, headers: jsonHeaders }
          );
        }

        const senderEmail = (
          env.BREVO_SENDER_EMAIL ||
          env.BREVO_EMAIL_SENDER ||
          'noreply@sunmedx.com'
        ).trim();
        const brevoPayload: Record<string, unknown> = {
          sender: { name: 'SunMedX Colab', email: senderEmail },
          to: [{ email: toEmail, name: toName || toEmail }],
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

        const upstream = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'api-key': env.BREVO_API_KEY,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(brevoPayload),
        });
        const data = (await upstream.json().catch(() => ({}))) as {
          message?: string;
          messageId?: string;
        };
        if (!upstream.ok) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: data.message || 'Brevo Email send failed.',
            }),
            { status: upstream.status, headers: jsonHeaders }
          );
        }
        return new Response(
          JSON.stringify({ ok: true, messageId: data.messageId || 'sent' }),
          { headers: jsonHeaders }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: extractReadableError(err, 'Email send failed.'),
          }),
          { status: 500, headers: jsonHeaders }
        );
      }
    }

    if (url.pathname === '/api/email/broadcast' && request.method === 'POST') {
      const jsonHeaders = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      };
      const fbKey = env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || '';
      const authCheck = await verifyFirebaseBearerToken(
        request.headers.get('Authorization'),
        fbKey
      );
      if (!authCheck.ok) {
        return new Response(
          JSON.stringify({ ok: false, error: authCheck.error }),
          { status: 401, headers: jsonHeaders }
        );
      }
      if (
        !authCheck.emailVerified ||
        !SUPERADMIN_EMAILS.includes(authCheck.email)
      ) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Super Admin authorization required for email broadcasts.',
          }),
          { status: 403, headers: jsonHeaders }
        );
      }
      if (!env.BREVO_API_KEY) {
        return new Response(
          JSON.stringify({
            ok: false,
            missingSecret: true,
            error: 'Brevo Email requires BREVO_API_KEY in Worker secrets.',
          }),
          { status: 501, headers: jsonHeaders }
        );
      }

      try {
        const body = (await request.json()) as {
          subject?: string;
          htmlContent?: string;
          recipients?: Array<{ email?: string; name?: string }>;
        };
        const subject = String(body.subject || '').trim().slice(0, 200);
        const htmlContent = String(body.htmlContent || '').slice(0, 120000);
        const dedupMap = new Map<string, { email: string; name: string }>();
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
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'Broadcast subject and HTML body are required.',
            }),
            { status: 400, headers: jsonHeaders }
          );
        }
        if (recipients.length === 0) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: 'No valid opted-in recipient email addresses provided.',
            }),
            { status: 400, headers: jsonHeaders }
          );
        }

        const senderEmail = (
          env.BREVO_SENDER_EMAIL ||
          env.BREVO_EMAIL_SENDER ||
          'noreply@sunmedx.com'
        ).trim();
        let sentCount = 0;
        let failedCount = 0;

        for (const rec of recipients) {
          try {
            const upstream = await fetch('https://api.brevo.com/v3/smtp/email', {
              method: 'POST',
              headers: {
                'api-key': env.BREVO_API_KEY,
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({
                sender: { name: 'SunMedX Colab', email: senderEmail },
                to: [{ email: rec.email, name: rec.name }],
                replyTo: {
                  name: 'SunMedX Colab',
                  email: 'krishnadigitalai@gmail.com',
                },
                subject,
                htmlContent,
              }),
            });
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

        return new Response(
          JSON.stringify({
            ok: true,
            sentCount,
            failedCount,
            total: recipients.length,
          }),
          { headers: jsonHeaders }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: extractReadableError(err, 'Email broadcast failed.'),
          }),
          { status: 500, headers: jsonHeaders }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
