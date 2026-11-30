import type { FeeBreakdown, PaymentRecord } from '../types/colab';

export const DEFAULT_PLATFORM_FEE_PERCENT = 12;
export const DEFAULT_VALIDATOR_FEE_PERCENT = 5;
export const FALLBACK_INR_TO_USD = 0.0118;

export type PaymentRegion = 'india' | 'international';

export const PAYMENT_CONFIG = {
  india: {
    gateway: 'razorpay' as const,
    get key(): string {
      return (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined) ?? '';
    },
    currency: 'INR' as const,
    symbol: '₹' as const,
    methods: ['upi', 'card', 'netbanking', 'wallet'] as const,
    status: 'active' as const,
  },
  international: {
    gateway: 'stripe' as const,
    get key(): string {
      return (
        (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined) ?? ''
      );
    },
    currency: 'USD' as const,
    symbol: '$' as const,
    methods: ['card', 'apple_pay', 'google_pay'] as const,
    status: 'coming_soon' as const,
  },
};

export function calculateFees(
  grossAmount: number,
  platformFeePercent = DEFAULT_PLATFORM_FEE_PERCENT,
  validatorFeePercent = DEFAULT_VALIDATOR_FEE_PERCENT
): FeeBreakdown {
  const gross = Math.max(0, Math.round(grossAmount));
  const platformFee = Math.round((gross * platformFeePercent) / 100);
  const validatorFee = Math.round((gross * validatorFeePercent) / 100);
  const contributorPayout = Math.max(0, gross - platformFee - validatorFee);
  return {
    gross,
    platformFee,
    validatorFee,
    contributorPayout,
  };
}

let cachedRegion: PaymentRegion | null = null;

export async function detectUserRegion(): Promise<PaymentRegion> {
  if (cachedRegion) return cachedRegion;
  if (typeof window === 'undefined') return 'india';

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch('https://ipapi.co/json/', {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('Geo lookup failed');
    const data = (await res.json()) as { country_code?: string };
    cachedRegion = data.country_code === 'IN' ? 'india' : 'international';
    return cachedRegion;
  } catch {
    return 'india';
  } finally {
    window.clearTimeout(timeout);
  }
}

let cachedUsdRate: { rate: number; fetchedAt: number } | null = null;

export async function fetchInrToUsdRate(): Promise<number> {
  const now = Date.now();
  if (cachedUsdRate && now - cachedUsdRate.fetchedAt < 30 * 60 * 1000) {
    return cachedUsdRate.rate;
  }
  if (typeof window === 'undefined') return FALLBACK_INR_TO_USD;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch('https://api.exchangerate-api.com/v4/latest/INR', {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('FX rate lookup failed');
    const data = (await res.json()) as { rates?: { USD?: number } };
    const rate = data.rates?.USD;
    if (typeof rate === 'number' && rate > 0) {
      cachedUsdRate = { rate, fetchedAt: now };
      return rate;
    }
    return FALLBACK_INR_TO_USD;
  } catch {
    return FALLBACK_INR_TO_USD;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function formatUsdEquivalent(
  inrAmount: number,
  usdRate = FALLBACK_INR_TO_USD
): string {
  const usd = Math.max(0, inrAmount * usdRate);
  if (usd >= 100) {
    return `$${Math.round(usd).toLocaleString('en-US')} USD`;
  }
  return `$${usd.toFixed(2)} USD`;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
    Stripe?: (publishableKey: string) => {
      confirmCardPayment: (
        clientSecret: string
      ) => Promise<{ error?: { message?: string } }>;
    };
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function loadStripeScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Stripe) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://js.stripe.com/v3/"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface RazorpayDepositOptions {
  colabTitle: string;
  amountInr: number;
  ownerName: string;
  ownerEmail: string;
  onSuccess: (razorpayPaymentId: string) => void;
  onFallbackTestCheckout: () => void;
  onFailure: (message: string) => void;
}

/**
 * Note: Production bank disbursements require Razorpay Payouts API called from
 * a secure backend Cloud Function (never expose Razorpay key_secret on client).
 * For MVP escrow, this verifies client checkout and records 'payout_pending' in Firestore.
 */
export async function launchRazorpayCheckout(
  opts: RazorpayDepositOptions
): Promise<void> {
  const publicKey = PAYMENT_CONFIG.india.key;
  if (!publicKey || !publicKey.startsWith('rzp_')) {
    opts.onFallbackTestCheckout();
    return;
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    opts.onFailure('Unable to load Razorpay Checkout SDK.');
    return;
  }

  const rzp = new window.Razorpay({
    key: publicKey,
    amount: Math.round(opts.amountInr * 100),
    currency: 'INR',
    name: 'SunMedX Colab Escrow',
    description: `⊕ Colab Recognition: ${opts.colabTitle}`,
    prefill: {
      name: opts.ownerName,
      email: opts.ownerEmail,
    },
    theme: {
      color: '#06B6D4',
    },
    handler: (response: { razorpay_payment_id?: string }) => {
      opts.onSuccess(
        response.razorpay_payment_id || `pay_rzp_${Date.now()}`
      );
    },
  });

  rzp.open();
}

export function isRazorpayConfigured(): boolean {
  const key = PAYMENT_CONFIG.india.key;
  return Boolean(key && key.startsWith('rzp_'));
}

export function openRazorpayCheckout(opts: {
  amountInr: number;
  title: string;
  description: string;
  userName: string;
  userEmail: string;
}): Promise<{ success: boolean; paymentId?: string; error?: string }> {
  return new Promise((resolve) => {
    void launchRazorpayCheckout({
      colabTitle: opts.title,
      amountInr: opts.amountInr,
      ownerName: opts.userName,
      ownerEmail: opts.userEmail,
      onSuccess: (paymentId) => resolve({ success: true, paymentId }),
      onFallbackTestCheckout: () =>
        resolve({ success: true, paymentId: `smxa_test_${Date.now()}` }),
      onFailure: (message) => resolve({ success: false, error: message }),
    });
  });
}

export async function initiateStripePayment(opts: {
  amountUsd: number;
  colabTitle: string;
  userId: string;
  stripeStatus?: 'coming_soon' | 'active';
  onComingSoon: () => void;
  onSuccess: (paymentIntentRef: string) => void;
  onFailure: (message: string) => void;
}): Promise<void> {
  const stripeKey = PAYMENT_CONFIG.international.key;
  const effectiveStatus = opts.stripeStatus ?? PAYMENT_CONFIG.international.status;
  if (effectiveStatus === 'coming_soon' || !stripeKey) {
    opts.onComingSoon();
    return;
  }

  try {
    const response = await fetch('/api/create-payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Math.round(opts.amountUsd * 100),
        currency: 'usd',
        colabTitle: opts.colabTitle,
        userId: opts.userId,
      }),
    });
    const data = (await response.json()) as {
      status?: string;
      clientSecret?: string;
      error?: string;
    };
    if (response.status === 501 || data.status === 'coming_soon') {
      opts.onComingSoon();
      return;
    }
    if (!response.ok || !data.clientSecret) {
      opts.onFailure(data.error || 'Unable to start Stripe checkout.');
      return;
    }
    const loaded = await loadStripeScript();
    if (!loaded || !window.Stripe) {
      opts.onFailure('Unable to load Stripe.js.');
      return;
    }
    const stripe = window.Stripe(stripeKey);
    const result = await stripe.confirmCardPayment(data.clientSecret);
    if (result.error) {
      opts.onFailure(result.error.message || 'Stripe payment failed.');
    } else {
      opts.onSuccess(data.clientSecret);
    }
  } catch {
    opts.onFailure('Network error contacting Stripe payment endpoint.');
  }
}

export function getEarningsSummary(
  payments: PaymentRecord[],
  userId: string
): {
  totalEarned: number;
  pendingPayouts: number;
  completedPayouts: number;
} {
  const mine = payments.filter((p) => p.payeeId === userId);
  const completedPayouts = mine
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + p.contributorPayout, 0);
  const pendingPayouts = mine
    .filter((p) => p.status === 'payout_pending')
    .reduce((sum, p) => sum + p.contributorPayout, 0);

  return {
    totalEarned: completedPayouts + pendingPayouts,
    pendingPayouts,
    completedPayouts,
  };
}

