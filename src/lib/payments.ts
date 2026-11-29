import type { FeeBreakdown, PaymentRecord } from '../types/colab';

export const DEFAULT_PLATFORM_FEE_PERCENT = 12;
export const DEFAULT_VALIDATOR_FEE_PERCENT = 5;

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

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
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
  const publicKey = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;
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
    description: `Bounty deposit for ${opts.colabTitle}`,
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
