import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Paperclip,
  Trash2,
  Bookmark,
  ShieldCheck,
  CreditCard,
  Globe2,
} from 'lucide-react';
import type {
  ColabDomain,
  ColabDraft,
  PlatformConfig,
  UserProfile,
} from '../types/colab';
import { formatINR, futureDateIso } from '../data/seedData';
import {
  calculateFees,
  detectUserRegion,
  FALLBACK_INR_TO_USD,
  fetchInrToUsdRate,
  formatUsdEquivalent,
  initiateStripePayment,
  launchRazorpayCheckout,
  type PaymentRegion,
} from '../lib/payments';
import { formatFileSize } from '../lib/storage';
import { StripeComingSoonModal } from './StripeComingSoonModal';

const DOMAINS: ColabDomain[] = [
  'Biomedical Maintenance',
  'Device Calibration',
  'Clinical Workflow',
  'Hospital Ops',
  'Medical Devices',
  'AI in Health',
  'Sterilization',
  'Radiology',
  'Lab Equipment',
];

const BOUNTY_PRESETS = [2500, 3500, 5000, 8000, 15000];

export interface NewColabPayload {
  title: string;
  domain: ColabDomain;
  description: string;
  tags: string[];
  attachmentName?: string;
  attachmentSize?: string;
  bounty: number;
  deadlineDate: string;
  deliverableCriteria: string;
  allowTeamCollaboration: boolean;
  requireNda: boolean;
  razorpayPaymentId: string;
}

interface CreateColabProps {
  savedDraft: ColabDraft | null;
  profile: UserProfile;
  platformConfig: PlatformConfig;
  onSaveDraft: (draft: ColabDraft) => void;
  onDiscardDraft: () => void;
  onPublish: (payload: NewColabPayload) => Promise<void>;
  onCancel: () => void;
}

export function CreateColab({
  savedDraft,
  profile,
  platformConfig,
  onSaveDraft,
  onDiscardDraft,
  onPublish,
  onCancel,
}: CreateColabProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [title, setTitle] = useState(savedDraft?.title ?? '');
  const [domain, setDomain] = useState<ColabDomain>(
    savedDraft?.domain ?? 'Biomedical Maintenance'
  );
  const [description, setDescription] = useState(savedDraft?.description ?? '');
  const [tagsText, setTagsText] = useState(savedDraft?.tagsText ?? '');
  const [attachmentName, setAttachmentName] = useState<string | undefined>(
    savedDraft?.attachmentName
  );
  const [attachmentSize, setAttachmentSize] = useState<string | undefined>(
    savedDraft?.attachmentSize
  );

  const [bounty, setBounty] = useState(savedDraft?.bounty ?? '5000');
  const [deadlineDate, setDeadlineDate] = useState(
    savedDraft?.deadlineDate ?? futureDateIso(7)
  );
  const [deliverableCriteria, setDeliverableCriteria] = useState(
    savedDraft?.deliverableCriteria ?? ''
  );
  const [allowTeamCollaboration, setAllowTeamCollaboration] = useState(
    savedDraft?.allowTeamCollaboration ?? true
  );
  const [requireNda, setRequireNda] = useState(
    savedDraft?.requireNda ?? false
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [showTestEscrowModal, setShowTestEscrowModal] = useState(false);
  const [showStripeComingSoon, setShowStripeComingSoon] = useState(false);
  const [paymentRegion, setPaymentRegion] = useState<PaymentRegion>('india');
  const [usdRate, setUsdRate] = useState<number>(FALLBACK_INR_TO_USD);

  useEffect(() => {
    let active = true;
    void detectUserRegion().then((reg) => {
      if (active) setPaymentRegion(reg);
    });
    void fetchInrToUsdRate().then((rate) => {
      if (active) setUsdRate(rate);
    });
    return () => {
      active = false;
    };
  }, []);

  const parsedBounty = Number(bounty) || 0;
  const fees = useMemo(
    () =>
      calculateFees(
        parsedBounty,
        platformConfig.platformFeePercent,
        platformConfig.validatorFeePercent
      ),
    [
      parsedBounty,
      platformConfig.platformFeePercent,
      platformConfig.validatorFeePercent,
    ]
  );

  const parsedTags = useMemo(
    () =>
      tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10),
    [tagsText]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachmentName(file.name);
    setAttachmentSize(formatFileSize(file.size));
  };

  const validateStep1 = () => {
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 5 || title.trim().length > 100) {
      nextErrors.title = 'Enter a Colab title between 5 and 100 characters.';
    }
    if (description.trim().length < 50) {
      nextErrors.description = `Describe the problem in detail (at least 50 characters; currently ${description.trim().length}).`;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = () => {
    const nextErrors: Record<string, string> = {};
    const minB = platformConfig.minBounty || 500;
    if (!bounty || Number.isNaN(parsedBounty) || parsedBounty < minB || parsedBounty > 100000) {
      nextErrors.bounty = `Set a recognition amount between ${formatINR(minB)} and ₹1,00,000.`;
    }
    const minDate = futureDateIso(3);
    if (!deadlineDate || deadlineDate < minDate) {
      nextErrors.deadlineDate = `Deadline must be at least 3 days from today (${minDate}).`;
    }
    if (deliverableCriteria.trim().length < 15) {
      nextErrors.deliverableCriteria =
        'Specify what a good solution looks like (at least 15 characters).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleSaveDraftClick = () => {
    const draft: ColabDraft = {
      title,
      domain,
      description,
      tagsText,
      attachmentName,
      attachmentSize,
      bounty,
      deadlineDate,
      deliverableCriteria,
      allowTeamCollaboration,
      requireNda,
      savedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    onSaveDraft(draft);
    setDraftNotice(`Draft saved at ${draft.savedAt}.`);
  };

  const completePublish = async (razorpayPaymentId: string) => {
    setIsPaying(true);
    try {
      await onPublish({
        title: title.trim(),
        domain,
        description: description.trim(),
        tags: parsedTags,
        attachmentName,
        attachmentSize,
        bounty: parsedBounty,
        deadlineDate,
        deliverableCriteria: deliverableCriteria.trim(),
        allowTeamCollaboration,
        requireNda,
        razorpayPaymentId,
      });
    } finally {
      setIsPaying(false);
      setShowTestEscrowModal(false);
    }
  };

  const handlePayAndPublish = async () => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }

    if (paymentRegion === 'international') {
      await initiateStripePayment({
        amountUsd: Math.max(1, parsedBounty * usdRate),
        colabTitle: title.trim(),
        userId: profile.uid,
        stripeStatus: platformConfig.stripeStatus,
        onComingSoon: () => {
          setShowStripeComingSoon(true);
        },
        onSuccess: (intentRef) => {
          void completePublish(intentRef);
        },
        onFailure: (msg) => {
          setErrors({ publish: msg });
        },
      });
      return;
    }

    await launchRazorpayCheckout({
      colabTitle: title.trim(),
      amountInr: parsedBounty,
      ownerName: profile.name,
      ownerEmail: profile.email,
      onSuccess: (paymentId) => {
        void completePublish(paymentId);
      },
      onFallbackTestCheckout: () => {
        setShowTestEscrowModal(true);
      },
      onFailure: (msg) => {
        setErrors({ publish: msg });
      },
    });
  };

  const handleRestoreClearDraft = () => {
    onDiscardDraft();
    setTitle('');
    setDomain('Biomedical Maintenance');
    setDescription('');
    setTagsText('');
    setAttachmentName(undefined);
    setAttachmentSize(undefined);
    setBounty('5000');
    setDeadlineDate(futureDateIso(7));
    setDeliverableCriteria('');
    setAllowTeamCollaboration(true);
    setRequireNda(false);
    setErrors({});
    setDraftNotice(null);
  };

  const stepsMeta = [
    { num: 1 as const, label: 'Problem Statement' },
    { num: 2 as const, label: 'Recognition & Terms' },
    { num: 3 as const, label: 'Review & Escrow' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[40px] px-3 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Feed</span>
        </button>

        <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          Step {step} of 3
        </span>
      </div>

      {savedDraft && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <p className="text-amber-900 dark:text-amber-200 font-medium">
            Draft loaded ({savedDraft.title || 'Untitled Colab'}) saved at{' '}
            <span className="font-mono-tabular">{savedDraft.savedAt}</span>.
          </p>
          <button
            type="button"
            onClick={handleRestoreClearDraft}
            className="text-xs font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2 self-start sm:self-auto cursor-pointer"
          >
            Clear Draft
          </button>
        </div>
      )}

      {draftNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 font-medium"
        >
          {draftNotice}
        </div>
      )}

      {/* Progress Bar */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
        <div className="grid grid-cols-3 gap-3">
          {stepsMeta.map((item) => {
            const isCompleted = step > item.num;
            const isCurrent = step === item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num < step) setStep(item.num);
                }}
                disabled={item.num > step}
                className={`text-left space-y-2 focus:outline-none ${
                  item.num <= step ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                }`}
              >
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    isCompleted
                      ? 'bg-[#10B981]'
                      : isCurrent
                      ? 'bg-[#06B6D4]'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
                <div className="flex items-center gap-2">
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-mono-tabular font-bold flex items-center justify-center shrink-0 ${
                      isCompleted
                        ? 'bg-[#10B981] text-white'
                        : isCurrent
                        ? 'bg-[#06B6D4] text-slate-950'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3 h-3" /> : item.num}
                  </span>
                  <span
                    className={`text-xs font-semibold truncate ${
                      isCurrent || isCompleted
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-7 space-y-6">
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Step 1: Problem Statement
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Define the clinical, metrology, or biomedical device challenge clearly.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="colab-title"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Colab Title
                </label>
                <span className="text-xs font-mono-tabular text-slate-500">
                  {title.length}/100
                </span>
              </div>
              <input
                id="colab-title"
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors({ ...errors, title: '' });
                }}
                placeholder="Name your Colab"
                className={`w-full h-11 px-3.5 rounded-lg border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none ${
                  errors.title
                    ? 'border-[#EF4444]'
                    : 'border-slate-300 dark:border-slate-700 focus:border-[#06B6D4]'
                }`}
              />
              {errors.title && (
                <p className="text-[13px] text-[#EF4444] font-medium">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="colab-domain"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Domain
                </label>
                <select
                  id="colab-domain"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as ColabDomain)}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="colab-tags"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Tags (comma-separated)
                </label>
                <input
                  id="colab-tags"
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="ICU, Ventilator, NABH"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="colab-description"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Problem Description (min 50 characters)
                </label>
                <span className="text-xs font-mono-tabular text-slate-500">
                  {description.trim().length} chars
                </span>
              </div>
              <textarea
                id="colab-description"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors({ ...errors, description: '' });
                }}
                placeholder="Describe the clinical context, failure symptoms, or workflow bottleneck in detail..."
                className={`w-full p-3.5 rounded-lg border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none ${
                  errors.description
                    ? 'border-[#EF4444]'
                    : 'border-slate-300 dark:border-slate-700 focus:border-[#06B6D4]'
                }`}
              />
              {errors.description && (
                <p className="text-[13px] text-[#EF4444] font-medium">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Attach reference document (optional)
              </span>
              {attachmentName ? (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Paperclip className="w-4 h-4 text-[#06B6D4] shrink-0" />
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {attachmentName}
                    </span>
                    <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                      {attachmentSize}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentName(undefined);
                      setAttachmentSize(undefined);
                    }}
                    aria-label="Remove attachment"
                    className="p-1.5 text-slate-500 hover:text-[#EF4444] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors">
                  <Paperclip className="w-4 h-4" />
                  <span>Attach Reference Document</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.csv,.json,.md"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Step 2: ⊕ Recognition &amp; Terms
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Set Recognition amount, fee allocation, submission deadline, and
                collaboration rules.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="colab-bounty"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Recognition Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-tabular font-bold text-[#F4A724]">
                  ₹
                </span>
                <input
                  id="colab-bounty"
                  type="number"
                  inputMode="numeric"
                  min={platformConfig.minBounty || 500}
                  max={100000}
                  step={500}
                  value={bounty}
                  onChange={(e) => {
                    setBounty(e.target.value);
                    if (errors.bounty) setErrors({ ...errors, bounty: '' });
                  }}
                  className={`w-full h-12 pl-8 pr-4 rounded-lg border bg-white dark:bg-slate-900 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white focus:outline-none ${
                    errors.bounty
                      ? 'border-[#EF4444]'
                      : 'border-slate-300 dark:border-slate-700 focus:border-[#06B6D4]'
                  }`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {BOUNTY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setBounty(String(preset));
                      if (errors.bounty) setErrors({ ...errors, bounty: '' });
                    }}
                    className={`h-8 px-3 rounded-lg border text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                      parsedBounty === preset
                        ? 'border-[#F4A724] bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/60 dark:text-[#F4A724]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {formatINR(preset)}
                  </button>
                ))}
              </div>
              {errors.bounty && (
                <p className="text-[13px] text-[#EF4444] font-medium">
                  {errors.bounty}
                </p>
              )}
            </div>

            {/* Live Fee Calculator */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-sm">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Live Escrow Breakdown
              </p>
              <div className="flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300">
                  You deposit into escrow (⊕ Colab)
                </span>
                <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                  {formatINR(fees.gross)}{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    (~{formatUsdEquivalent(fees.gross, usdRate)})
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Platform fee ({platformConfig.platformFeePercent}%)
                </span>
                <span className="font-mono-tabular">
                  {formatINR(fees.platformFee)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Peer validator fee ({platformConfig.validatorFeePercent}%)
                </span>
                <span className="font-mono-tabular">
                  {formatINR(fees.validatorFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between font-semibold">
                <span className="text-emerald-700 dark:text-emerald-400">
                  Contributor net recognition (
                  {100 -
                    platformConfig.platformFeePercent -
                    platformConfig.validatorFeePercent}
                  %)
                </span>
                <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400">
                  {formatINR(fees.contributorPayout)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="colab-deadline"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Target Deadline (min 3 days from today)
              </label>
              <input
                id="colab-deadline"
                type="date"
                min={futureDateIso(3)}
                value={deadlineDate}
                onChange={(e) => {
                  setDeadlineDate(e.target.value);
                  if (errors.deadlineDate)
                    setErrors({ ...errors, deadlineDate: '' });
                }}
                className={`w-full h-11 px-3.5 rounded-lg border bg-white dark:bg-slate-900 font-mono-tabular text-sm text-slate-900 dark:text-white focus:outline-none ${
                  errors.deadlineDate
                    ? 'border-[#EF4444]'
                    : 'border-slate-300 dark:border-slate-700 focus:border-[#06B6D4]'
                }`}
              />
              {errors.deadlineDate && (
                <p className="text-[13px] text-[#EF4444] font-medium">
                  {errors.deadlineDate}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="colab-criteria"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Deliverable Criteria
              </label>
              <textarea
                id="colab-criteria"
                rows={3}
                value={deliverableCriteria}
                onChange={(e) => {
                  setDeliverableCriteria(e.target.value);
                  if (errors.deliverableCriteria)
                    setErrors({ ...errors, deliverableCriteria: '' });
                }}
                placeholder="What does a good solution look like?"
                className={`w-full p-3.5 rounded-lg border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none ${
                  errors.deliverableCriteria
                    ? 'border-[#EF4444]'
                    : 'border-slate-300 dark:border-slate-700 focus:border-[#06B6D4]'
                }`}
              />
              {errors.deliverableCriteria && (
                <p className="text-[13px] text-[#EF4444] font-medium">
                  {errors.deliverableCriteria}
                </p>
              )}
            </div>

            <div className="pt-2 space-y-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Allow team collaboration
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Multiple biomedical specialists can co-author hypotheses.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={allowTeamCollaboration}
                  onClick={() => setAllowTeamCollaboration((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                    allowTeamCollaboration
                      ? 'bg-[#10B981]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      allowTeamCollaboration ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Require NDA from contributors
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Flag confidential hospital equipment telemetry under NDA terms.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={requireNda}
                  onClick={() => setRequireNda((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                    requireNda ? 'bg-[#06B6D4]' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      requireNda ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Step 3: Review &amp; Escrow Recognition
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Verify details and escrow the ⊕ Recognition pool via Razorpay to
                publish live.
              </p>
            </div>

            <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3.5 bg-slate-50 dark:bg-slate-900/50 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Colab Title
                </dt>
                <dd className="sm:col-span-2 text-sm font-bold text-slate-900 dark:text-white">
                  {title}
                </dd>
              </div>

              <div className="px-4 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Domain &amp; Tags
                </dt>
                <dd className="sm:col-span-2 text-sm flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#0891B2] dark:text-[#06B6D4]">
                    {domain}
                  </span>
                  {parsedTags.length > 0 && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {parsedTags.join(', ')}
                    </span>
                  )}
                </dd>
              </div>

              <div className="px-4 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Escrow &amp; Terms
                </dt>
                <dd className="sm:col-span-2 text-sm flex flex-wrap items-center gap-3">
                  <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] font-mono-tabular font-bold">
                    ⊕ {formatINR(fees.gross)}
                  </span>
                  <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    (~{formatUsdEquivalent(fees.gross, usdRate)})
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Contributor earns {formatINR(fees.contributorPayout)} · Due{' '}
                    {deadlineDate}
                  </span>
                </dd>
              </div>

              <div className="px-4 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Problem Statement
                </dt>
                <dd className="sm:col-span-2 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                  {description}
                </dd>
              </div>

              <div className="px-4 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Deliverable Criteria
                </dt>
                <dd className="sm:col-span-2 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                  {deliverableCriteria}
                </dd>
              </div>
            </dl>

            {/* Dual Gateway Selector */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Payment Gateway
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentRegion('india')}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    paymentRegion === 'india'
                      ? 'border-[#06B6D4] bg-cyan-50/60 dark:bg-cyan-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      Razorpay (India)
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Active · ₹ INR
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    UPI · Cards · Net Banking · Wallets
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentRegion('international')}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    paymentRegion === 'international'
                      ? 'border-[#F4A724] bg-amber-50/60 dark:bg-amber-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <Globe2 className="w-4 h-4 text-[#F4A724]" />
                      Stripe (International)
                    </span>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      Coming Soon · $ USD
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Cards · Apple Pay · Google Pay (~
                    {formatUsdEquivalent(fees.gross, usdRate)})
                  </p>
                </button>
              </div>
            </div>

            {errors.publish && (
              <p className="text-[13px] text-[#EF4444] font-medium">
                {errors.publish}
              </p>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveDraftClick}
                className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Bookmark className="w-4 h-4" />
                <span>Save as Draft</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="h-10 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleSaveDraftClick}
                  className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>Save as Draft</span>
                </button>
                <button
                  type="button"
                  disabled={isPaying}
                  onClick={() => void handlePayAndPublish()}
                  className="h-10 px-5 rounded-lg bg-[#F4A724] hover:bg-[#e59816] text-slate-950 text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {isPaying
                      ? 'Publishing...'
                      : `Pay ${formatINR(fees.gross)} & Publish Colab`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* MVP Test Escrow Checkout Modal (used when VITE_RAZORPAY_KEY_ID is unset) */}
      {showTestEscrowModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#F4A724]/15 text-[#F4A724] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  SunMedX Test Escrow Checkout
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Razorpay MVP Escrow Sandbox
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Colab</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[220px]">
                  {title}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Escrow Deposit
                </span>
                <span className="font-mono-tabular font-bold text-[#F4A724]">
                  {formatINR(fees.gross)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              No live <code>VITE_RAZORPAY_KEY_ID</code> is configured yet, so this
              sandbox confirms your escrow ledger entry in Firestore directly.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTestEscrowModal(false)}
                className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPaying}
                onClick={() => void completePublish(`pay_test_${Date.now()}`)}
                className="h-10 px-4 rounded-lg bg-[#F4A724] hover:bg-[#e59816] text-slate-950 text-sm font-semibold cursor-pointer"
              >
                {isPaying ? 'Confirming...' : 'Confirm Escrow & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* International Stripe Coming Soon Modal */}
      <StripeComingSoonModal
        isOpen={showStripeComingSoon}
        defaultEmail={profile.email}
        region={paymentRegion}
        source="create_colab"
        onClose={() => setShowStripeComingSoon(false)}
      />
    </div>
  );
}
