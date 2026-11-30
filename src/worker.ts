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
