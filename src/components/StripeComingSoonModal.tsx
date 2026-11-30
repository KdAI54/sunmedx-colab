import React, { useState } from 'react';
import { CheckCircle2, Globe2, Mail, X } from 'lucide-react';
import { joinInternationalPaymentWaitlist } from '../lib/db';
import type { PaymentRegion } from '../lib/payments';

interface StripeComingSoonModalProps {
  isOpen: boolean;
  defaultEmail?: string;
  region?: PaymentRegion;
  source?: 'landing' | 'create_colab' | 'modal';
  onClose: () => void;
  onSuccessToast?: (msg: string) => void;
}

export function StripeComingSoonModal({
  isOpen,
  defaultEmail = '',
  region = 'international',
  source = 'modal',
  onClose,
  onSuccessToast,
}: StripeComingSoonModalProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Please enter a valid work or hospital email address.');
      return;
    }

    setSubmitting(true);
    try {
      await joinInternationalPaymentWaitlist(clean, region, source);
      setSubmitted(true);
      onSuccessToast?.('Added to the international Stripe USD waitlist.');
    } catch {
      setError(
        'Could not save your email right now. Please try again in a moment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stripe-coming-soon-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in">
        <div className="bg-[#0F172A] px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#06B6D4] flex items-center justify-center shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="stripe-coming-soon-title"
                className="font-display font-bold text-base text-white"
              >
                International Payments Coming Soon
              </h3>
              <p className="text-xs text-slate-400">
                Stripe USD · EUR · GBP integration
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {submitted ? (
            <div className="py-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                You&apos;re on the priority list
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                We&apos;ll notify <span className="font-semibold">{email}</span>{' '}
                the moment Stripe USD, Apple Pay, and Google Pay go live on
                SunMedX Colab.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-10 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                We are finalizing Stripe for global USD, EUR, and GBP{' '}
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  ⊕ Colab
                </span>{' '}
                Recognition pools (Cards · Apple Pay · Google Pay).
              </p>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Currently active gateway
                </p>
                <p>
                  Razorpay (India): UPI · RuPay/Visa/Mastercard · Net Banking ·
                  Wallets in ₹ INR
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label
                    htmlFor="waitlist-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Notify me when Stripe launches
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="waitlist-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="engineer@hospital.org"
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
                    />
                  </div>
                  {error && (
                    <p className="mt-1.5 text-xs font-medium text-[#EF4444]">
                      {error}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 h-10 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Saving...' : 'Notify Me'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
