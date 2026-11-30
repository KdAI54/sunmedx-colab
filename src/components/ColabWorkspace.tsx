import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Link2,
  Paperclip,
  Share2,
  ThumbsUp,
  Trash2,
  UploadCloud,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  Colab,
  InsightType,
  UserProfile,
  WorkspaceTab,
} from '../types/colab';
import { formatINR } from '../data/seedData';
import {
  FALLBACK_INR_TO_USD,
  fetchInrToUsdRate,
  formatUsdEquivalent,
} from '../lib/payments';
import {
  AvatarCircle,
  EmptyStateIllustration,
  StatusIndicator,
} from './BrandPrimitives';
import { uploadDeliverableFile, validateUploadFile } from '../lib/storage';

interface ColabWorkspaceProps {
  colab: Colab;
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  profile: UserProfile;
  isAuthenticated: boolean;
  onBack: () => void;
  onShare: (colab: Colab) => void;
  onToggleJoin: (colabId: string) => void;
  onAddHypothesis: (colabId: string, content: string) => Promise<void>;
  onToggleUpvote: (colabId: string, hypothesisId: string) => Promise<void>;
  onDeleteHypothesis: (colabId: string, hypothesisId: string) => Promise<void>;
  onAddInsight: (
    colabId: string,
    type: InsightType,
    summary: string,
    url?: string
  ) => Promise<void>;
  onSubmitDeliverable: (
    colabId: string,
    fileName: string,
    fileSize: string,
    fileUrl: string,
    summary: string
  ) => Promise<void>;
  onReleaseBounty: (colabId: string, deliverableId: string) => Promise<void>;
  onRejectDeliverable: (
    colabId: string,
    deliverableId: string,
    reason: string
  ) => Promise<void>;
}

function useCountdown(deadlineDate: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const target = new Date(`${deadlineDate}T23:59:59`).getTime();
  if (Number.isNaN(target)) return { days: 0, hours: 0, mins: 0 };
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return { days, hours, mins };
}

export function ColabWorkspace({
  colab,
  activeTab,
  onChangeTab,
  profile,
  isAuthenticated,
  onBack,
  onShare,
  onToggleJoin,
  onAddHypothesis,
  onToggleUpvote,
  onDeleteHypothesis,
  onAddInsight,
  onSubmitDeliverable,
  onReleaseBounty,
  onRejectDeliverable,
}: ColabWorkspaceProps) {
  const countdown = useCountdown(colab.deadlineDate);

  const [hypothesisInput, setHypothesisInput] = useState('');
  const [hypothesisError, setHypothesisError] = useState('');
  const [hypothesisSort, setHypothesisSort] = useState<'latest' | 'upvoted'>(
    'latest'
  );

  const [insightType, setInsightType] = useState<InsightType>('Protocol');
  const [insightInput, setInsightInput] = useState('');
  const [insightUrl, setInsightUrl] = useState('');
  const [insightError, setInsightError] = useState('');

  const [deliverableSummary, setDeliverableSummary] = useState('');
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [deliverableError, setDeliverableError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);
  const [usdRate, setUsdRate] = useState<number>(FALLBACK_INR_TO_USD);

  useEffect(() => {
    let active = true;
    void fetchInrToUsdRate().then((rate) => {
      if (active) setUsdRate(rate);
    });
    return () => {
      active = false;
    };
  }, []);

  const sortedHypotheses = useMemo(() => {
    const copy = [...colab.hypotheses];
    if (hypothesisSort === 'upvoted') {
      copy.sort((a, b) => b.upvotes - a.upvotes);
    }
    return copy;
  }, [colab.hypotheses, hypothesisSort]);

  const canSelfSolve =
    !colab.isOwner || profile.role === 'superadmin';

  const handlePostHypothesis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSelfSolve) {
      setHypothesisError('Colab owners cannot submit hypotheses on their own Colab.');
      return;
    }
    if (hypothesisInput.trim().length < 8) {
      setHypothesisError('Write at least 8 characters for your hypothesis.');
      return;
    }
    await onAddHypothesis(colab.id, hypothesisInput.trim());
    setHypothesisInput('');
    setHypothesisError('');
  };

  const handlePostInsight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (insightInput.trim().length < 8) {
      setInsightError('Enter a reference note or data point (min 8 characters).');
      return;
    }
    const cleanUrl = insightUrl.trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      setInsightError('Include https:// or http:// in your reference URL.');
      return;
    }
    await onAddInsight(colab.id, insightType, insightInput.trim(), cleanUrl || undefined);
    setInsightInput('');
    setInsightUrl('');
    setInsightError('');
  };

  const handleFileSelection = (file: File | undefined) => {
    if (!file) return;
    const validationErr = validateUploadFile(file);
    if (validationErr) {
      setDeliverableError(validationErr);
      return;
    }
    setRawFile(file);
    setDeliverableError('');
  };

  const handleDeliverableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSelfSolve) {
      setDeliverableError('Colab owners cannot submit deliverables to their own Colab.');
      return;
    }
    if (!rawFile) {
      setDeliverableError('Attach or drop a deliverable file before submitting.');
      return;
    }
    if (deliverableSummary.trim().length < 10) {
      setDeliverableError(
        'Provide a brief summary of your solution (min 10 characters).'
      );
      return;
    }

    setUploadProgress(5);
    const uploaded = await uploadDeliverableFile(
      colab.id,
      rawFile,
      (pct) => setUploadProgress(pct)
    );
    await onSubmitDeliverable(
      colab.id,
      uploaded.fileName,
      uploaded.fileSize,
      uploaded.fileUrl,
      deliverableSummary.trim()
    );
    setRawFile(null);
    setDeliverableSummary('');
    setUploadProgress(null);
    setDeliverableError('');
  };

  const handleRelease = async (delId: string) => {
    await onReleaseBounty(colab.id, delId);
    setShowConfetti(true);
    window.setTimeout(() => setShowConfetti(false), 1800);
  };

  const tabs: Array<{ id: WorkspaceTab; label: string; count?: number }> = [
    { id: 'problem', label: 'Problem' },
    { id: 'hypotheses', label: 'Hypotheses', count: colab.hypotheses.length },
    { id: 'insights', label: 'Insights', count: colab.insights.length },
    { id: 'deliverables', label: 'Deliverables', count: colab.deliverables.length },
  ];

  return (
    <div className="space-y-6 animate-fade-in relative">
      {/* Confetti overlay on bounty release */}
      {showConfetti && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center gap-6 overflow-hidden h-44"
        >
          {['#06B6D4', '#F4A724', '#10B981', '#06B6D4', '#F4A724', '#10B981'].map(
            (clr, i) => (
              <span
                key={i}
                style={{
                  backgroundColor: clr,
                  animationDelay: `${i * 90}ms`,
                }}
                className="w-2.5 h-5 rounded-xs confetti-piece"
              />
            )
          )}
        </div>
      )}

      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Explore Colabs</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onShare(colab)}
            className="h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>

          {!colab.isOwner && colab.status !== 'Closed' && (
            <button
              type="button"
              onClick={() => onToggleJoin(colab.id)}
              className={`h-10 px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                colab.joinedByMe
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>{colab.joinedByMe ? 'Joined Colab' : 'Join this Colab'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Workspace Header Card */}
      <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#0891B2] dark:text-[#06B6D4]">
              {colab.domain}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <StatusIndicator status={colab.status} />
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Created {colab.createdAt}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-md bg-[#FEF3C7] dark:bg-amber-950/60 text-[#92400E] dark:text-[#F4A724] text-base sm:text-lg font-mono-tabular font-bold inline-flex items-center gap-1.5">
              <span className="text-emerald-600 dark:text-emerald-400">⊕</span>
              {formatINR(colab.bounty)}
            </span>
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              ~{formatUsdEquivalent(colab.bounty, usdRate)}
            </span>
          </div>
        </div>

        <h2
          className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
          style={{ textWrap: 'balance' }}
        >
          {colab.title}
        </h2>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
              {countdown.days}d : {String(countdown.hours).padStart(2, '0')}h :{' '}
              {String(countdown.mins).padStart(2, '0')}m left
            </span>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono-tabular">{colab.contributorsCount}</span>{' '}
            {colab.contributorsCount === 1 ? 'contributor' : 'contributors'}
          </span>
          {colab.tags.length > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {colab.tags.join(' / ')}
              </span>
            </>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Colab workspace sections"
          className="pt-2 flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#06B6D4] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Tab 1: Problem */}
      {activeTab === 'problem' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-6">
            <div className="space-y-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Problem Statement
              </h3>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {colab.description}
              </p>
            </div>

            <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Deliverable Acceptance Criteria
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {colab.deliverableCriteria}
              </p>
            </div>

            {colab.attachmentName && (
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Reference Specification
                </h3>
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Paperclip className="w-4 h-4 text-[#06B6D4] shrink-0" />
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {colab.attachmentName}
                    </span>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                    {colab.attachmentSize}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Colab Owner
              </h3>
              <div className="flex items-center gap-3">
                <AvatarCircle
                  name={colab.isOwner ? profile.name : colab.ownerName}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {colab.isOwner ? profile.name : colab.ownerName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    {colab.isOwner ? profile.title : colab.ownerRole}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 truncate mt-0.5">
                    {colab.isOwner ? profile.institution : colab.ownerInstitution}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Escrow &amp; Countdown
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Escrowed Bounty
                  </p>
                  <p className="text-2xl font-mono-tabular font-bold text-[#F4A724] mt-0.5">
                    {formatINR(colab.bounty)}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Time Remaining
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                    {countdown.days}d {countdown.hours}h {countdown.mins}m
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Escrow State
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 capitalize">
                    {colab.bountyStatus}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Hypotheses */}
      {activeTab === 'hypotheses' && (
        <div className="space-y-5 animate-fade-in">
          <form
            onSubmit={(e) => void handlePostHypothesis(e)}
            className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <label
                htmlFor="hypothesis-input"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Propose a Clinical or Engineering Hypothesis
              </label>
              {!canSelfSolve && (
                <span className="text-xs text-amber-600 dark:text-amber-400">
                  Owner review mode (anti-self-solving enabled)
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                id="hypothesis-input"
                rows={2}
                disabled={!isAuthenticated || !canSelfSolve}
                value={hypothesisInput}
                onChange={(e) => {
                  setHypothesisInput(e.target.value);
                  if (hypothesisError) setHypothesisError('');
                }}
                placeholder={
                  !isAuthenticated
                    ? 'Sign in with Google to post hypotheses...'
                    : !canSelfSolve
                    ? 'Colab owners review contributor hypotheses below...'
                    : 'Share your diagnostic hypothesis...'
                }
                className="flex-1 p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!isAuthenticated || !canSelfSolve}
                className="h-11 sm:h-auto px-5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
              >
                Post Hypothesis
              </button>
            </div>
            {hypothesisError && (
              <p className="text-[13px] text-[#EF4444] font-medium">
                {hypothesisError}
              </p>
            )}
          </form>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {sortedHypotheses.length} hypotheses
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setHypothesisSort('latest')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  hypothesisSort === 'latest'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Latest
              </button>
              <button
                type="button"
                onClick={() => setHypothesisSort('upvoted')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  hypothesisSort === 'upvoted'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Most Upvoted
              </button>
            </div>
          </div>

          {sortedHypotheses.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center flex flex-col items-center gap-3">
              <EmptyStateIllustration className="w-28 h-24" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                No hypotheses yet. Share your approach!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedHypotheses.map((hyp) => {
                const canDelete =
                  hyp.authorId === profile.uid || profile.role === 'superadmin';
                return (
                  <article
                    key={hyp.id}
                    className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarCircle
                          name={hyp.authorName}
                          size="sm"
                          variant="amber"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {hyp.authorName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {hyp.authorRole} · {hyp.timestamp}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              void onDeleteHypothesis(colab.id, hyp.id)
                            }
                            aria-label="Delete hypothesis"
                            className="p-2 text-slate-400 hover:text-[#EF4444] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onToggleUpvote(colab.id, hyp.id)}
                          aria-pressed={Boolean(hyp.upvotedByMe)}
                          className={`h-9 px-3 rounded-lg border text-xs font-mono-tabular font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            hyp.upvotedByMe
                              ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#0891B2] dark:text-[#06B6D4]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>{hyp.upvotes}</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {hyp.content}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Insights */}
      {activeTab === 'insights' && (
        <div className="space-y-5 animate-fade-in">
          <form
            onSubmit={(e) => void handlePostInsight(e)}
            className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-3"
          >
            <label
              htmlFor="insight-input"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Add Literature, Standards, or Bench Data
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={insightType}
                onChange={(e) => setInsightType(e.target.value as InsightType)}
                aria-label="Insight type"
                className="h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4]"
              >
                <option value="Protocol">Protocol</option>
                <option value="Data">Data</option>
                <option value="Research">Research</option>
                <option value="Tool">Tool</option>
              </select>
              <input
                id="insight-input"
                type="text"
                disabled={!isAuthenticated}
                value={insightInput}
                onChange={(e) => {
                  setInsightInput(e.target.value);
                  if (insightError) setInsightError('');
                }}
                placeholder="Add a reference, link, or data point..."
                className="flex-1 h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4] disabled:opacity-60"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Link2
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="url"
                  disabled={!isAuthenticated}
                  value={insightUrl}
                  onChange={(e) => {
                    setInsightUrl(e.target.value);
                    if (insightError) setInsightError('');
                  }}
                  placeholder="Optional source URL (https://...)"
                  aria-label="Optional source URL"
                  className="w-full h-10 pl-9 pr-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4] disabled:opacity-60"
                />
              </div>
              <button
                type="submit"
                disabled={!isAuthenticated}
                className="h-10 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
              >
                + Add Insight
              </button>
            </div>
            {insightError && (
              <p className="text-[13px] text-[#EF4444] font-medium">
                {insightError}
              </p>
            )}
          </form>

          {colab.insights.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center flex flex-col items-center gap-3">
              <EmptyStateIllustration className="w-28 h-24" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                No insights yet. Add references or data points!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {colab.insights.map((ins) => (
                <article
                  key={ins.id}
                  className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#0891B2] dark:text-[#06B6D4] truncate">
                        {ins.sourceLabel}
                      </span>
                      <span className="shrink-0">{ins.timestamp}</span>
                    </div>
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {ins.title}
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {ins.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Added by {ins.authorName}
                    </span>
                    {ins.url && (
                      <a
                        href={ins.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0891B2] dark:text-[#06B6D4] hover:underline"
                      >
                        <span>Open Source</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Deliverables */}
      {activeTab === 'deliverables' && (
        <div className="space-y-5 animate-fade-in">
          {colab.status !== 'Closed' && canSelfSolve && (
            <form
              onSubmit={(e) => void handleDeliverableSubmit(e)}
              className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-4"
            >
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Submit your deliverable
              </h3>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileSelection(e.dataTransfer.files?.[0]);
                }}
                className={`block rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? 'border-[#06B6D4] bg-[#06B6D4]/5'
                    : 'border-slate-300 dark:border-slate-700 hover:border-[#06B6D4]/60 bg-slate-50/70 dark:bg-slate-900/40'
                }`}
              >
                <UploadCloud className="w-7 h-7 mx-auto text-[#06B6D4] mb-2" />
                {rawFile ? (
                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    Selected: {rawFile.name}
                  </p>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Drop your deliverable here or click to browse
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      PDF, DOCX, XLSX, ZIP, JSON, CSV, Images, MP4 — max 25MB
                    </p>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.xlsx,.csv,.png,.jpg,.jpeg,.mp4,.zip,.json,.md"
                  onChange={(e) => handleFileSelection(e.target.files?.[0])}
                  className="sr-only"
                />
              </label>

              {uploadProgress !== null && (
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#06B6D4] transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-xs font-mono-tabular text-slate-500">
                    Uploading {uploadProgress}%
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  disabled={!isAuthenticated}
                  value={deliverableSummary}
                  onChange={(e) => {
                    setDeliverableSummary(e.target.value);
                    if (deliverableError) setDeliverableError('');
                  }}
                  placeholder="Summarize your deliverable and verification notes..."
                  aria-label="Deliverable summary"
                  className="flex-1 h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!isAuthenticated || uploadProgress !== null}
                  className="h-11 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Submit Deliverable
                </button>
              </div>
              {deliverableError && (
                <p className="text-[13px] text-[#EF4444] font-medium">
                  {deliverableError}
                </p>
              )}
            </form>
          )}

          {colab.deliverables.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center flex flex-col items-center gap-3">
              <EmptyStateIllustration className="w-28 h-24" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                No deliverables submitted yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {colab.deliverables.map((del) => {
                const isAccepted = del.status === 'Accepted';
                const isRejected = del.status === 'Rejected';
                return (
                  <article
                    key={del.id}
                    className={`rounded-xl border p-5 space-y-4 shadow-xs ${
                      isAccepted
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/70'
                        : isRejected
                        ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/70'
                        : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarCircle
                          name={del.authorName}
                          size="sm"
                          variant="emerald"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {del.authorName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {del.authorRole} · Submitted {del.timestamp}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                          isAccepted
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : isRejected
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-[#F4A724]'
                        }`}
                      >
                        {isRejected ? (
                          <XCircle className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>
                          {isAccepted
                            ? `Accepted · ${formatINR(colab.bounty)} Released`
                            : isRejected
                            ? 'Revision Requested'
                            : 'Pending Review'}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#06B6D4] shrink-0" />
                        <span className="text-sm font-mono-tabular font-medium text-slate-800 dark:text-slate-200 truncate">
                          {del.fileName}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                          {del.fileSize}
                        </span>
                        {del.fileUrl && (
                          <a
                            href={del.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-[#0891B2] dark:text-[#06B6D4] hover:underline"
                          >
                            Download
                          </a>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {del.summary}
                    </p>

                    {del.rejectionReason && (
                      <p className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                        Revision Note: {del.rejectionReason}
                      </p>
                    )}

                    {(colab.isOwner || profile.role === 'superadmin') &&
                      colab.status !== 'Closed' &&
                      del.status === 'Pending Review' && (
                        <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(del.id);
                              setRejectReason('');
                            }}
                            className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Request Revision
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRelease(del.id)}
                            className="h-10 px-4 rounded-lg bg-[#10B981] hover:bg-[#0ea572] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              Accept &amp; Release Bounty {formatINR(colab.bounty)}
                            </span>
                          </button>
                        </div>
                      )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Request Revision Modal */}
      {rejectingId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Request Deliverable Revision
            </h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain what calibration metrics or protocol steps are missing..."
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const reason =
                    rejectReason.trim() || 'Additional clinical verification requested.';
                  void onRejectDeliverable(colab.id, rejectingId, reason);
                  setRejectingId(null);
                }}
                className="h-9 px-4 rounded-lg bg-[#EF4444] text-white text-xs font-semibold cursor-pointer"
              >
                Send Revision Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
