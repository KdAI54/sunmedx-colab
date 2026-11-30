import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  X,
  ArrowUpRight,
  Clock,
  Users,
  Pin,
  LogIn,
} from 'lucide-react';
import type { Colab, FeedFilter } from '../types/colab';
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

interface HomeFeedProps {
  colabs: Colab[];
  isLoading: boolean;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onOpenColab: (colabId: string) => void;
  onStartCreate: () => void;
}

const FILTERS: FeedFilter[] = ['All', 'Open', 'In Progress', 'Closed', 'My Colabs'];
const PAGE_SIZE = 10;

export function HomeFeed({
  colabs,
  isLoading,
  isAuthenticated,
  onSignIn,
  onOpenColab,
  onStartCreate,
}: HomeFeedProps) {
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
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

  // 300ms debounced search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
      setVisibleLimit(PAGE_SIZE);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filteredColabs = useMemo(() => {
    return colabs.filter((colab) => {
      if (colab.status === 'Suspended' && !colab.isOwner) return false;
      if (activeFilter === 'Open' && colab.status !== 'Open') return false;
      if (activeFilter === 'In Progress' && colab.status !== 'In Progress')
        return false;
      if (activeFilter === 'Closed' && colab.status !== 'Closed') return false;
      if (activeFilter === 'My Colabs' && !colab.isOwner && !colab.joinedByMe)
        return false;

      if (!debouncedSearch) return true;
      return (
        colab.title.toLowerCase().includes(debouncedSearch) ||
        colab.domain.toLowerCase().includes(debouncedSearch) ||
        colab.description.toLowerCase().includes(debouncedSearch) ||
        colab.tags.some((t) => t.toLowerCase().includes(debouncedSearch))
      );
    });
  }, [colabs, activeFilter, debouncedSearch]);

  const visibleColabs = useMemo(
    () => filteredColabs.slice(0, visibleLimit),
    [filteredColabs, visibleLimit]
  );

  const metrics = useMemo(() => {
    const activePool = colabs
      .filter((c) => c.status !== 'Closed' && c.status !== 'Suspended')
      .reduce((sum, c) => sum + c.bounty, 0);
    const openCount = colabs.filter((c) => c.status === 'Open').length;
    const contributors = colabs.reduce((sum, c) => sum + c.contributorsCount, 0);
    return { activePool, openCount, contributors };
  }, [colabs]);

  const resetFilters = () => {
    setActiveFilter('All');
    setSearchInput('');
    setDebouncedSearch('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Banner (#0F172A to #1E3A5F) */}
      <section className="rounded-xl bg-gradient-to-br from-[#0F172A] to-[#1E3A5F] text-white p-6 sm:p-8 border border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-semibold text-[#06B6D4] tracking-wide">
              SunMedX Biomedical Network
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Start a Colab. Solve together. Earn ⊕ Recognition.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Where biomedical minds meet, solve, and earn ⊕ Colab Recognition.
              Collaborate on clinical equipment protocols, calibration RCA, and
              hospital workflows.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onSignIn}
                className="h-11 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartCreate}
              className="h-11 px-5 rounded-lg bg-[#F4A724] hover:bg-[#e59816] text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Colab</span>
            </button>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-3 gap-4 sm:gap-8">
          <div>
            <p className="text-xs text-slate-300">⊕ Colab Recognition Pool</p>
            <p className="mt-0.5 text-lg sm:text-xl font-mono-tabular font-bold text-[#F4A724]">
              {formatINR(metrics.activePool)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Open Colabs</p>
            <p className="mt-0.5 text-lg sm:text-xl font-mono-tabular font-bold text-white">
              {metrics.openCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Contributors</p>
            <p className="mt-0.5 text-lg sm:text-xl font-mono-tabular font-bold text-[#06B6D4]">
              {metrics.contributors}
            </p>
          </div>
        </div>
      </section>

      {!isAuthenticated && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-cyan-200 dark:border-cyan-900/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <p className="text-slate-700 dark:text-slate-300">
            Browsing preview challenges. Sign in with Google or Email to sync
            live Firestore updates, submit deliverables, and access your workspace.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In
          </button>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter Colabs"
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg overflow-x-auto"
        >
          {FILTERS.map((filter) => {
            const active = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveFilter(filter);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#06B6D4] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search Colabs, domains, tags..."
            aria-label="Search Colabs"
            className="w-full h-10 pl-9 pr-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#06B6D4]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setDebouncedSearch('');
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Feed Content */}
      {isLoading ? (
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
          aria-busy="true"
          aria-label="Loading Colabs"
        >
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-36 rounded skeleton-shimmer" />
                <div className="h-3.5 w-16 rounded skeleton-shimmer" />
              </div>
              <div className="h-5 w-3/4 rounded skeleton-shimmer" />
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded skeleton-shimmer" />
                <div className="h-3.5 w-5/6 rounded skeleton-shimmer" />
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="h-4 w-24 rounded skeleton-shimmer" />
                <div className="h-9 w-28 rounded-lg skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleColabs.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-10 text-center flex flex-col items-center justify-center space-y-4">
          <EmptyStateIllustration className="w-36 h-28" />
          <div className="space-y-1 max-w-md">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No Colabs match your view
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No Colabs yet for this filter. Be the first to start one or reset your
              search filters.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={resetFilters}
              className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={onStartCreate}
              className="h-10 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
            >
              Start New Colab
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleColabs.map((colab) => (
              <article
                key={colab.id}
                onClick={() => onOpenColab(colab.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenColab(colab.id);
                  }
                }}
                tabIndex={0}
                role="button"
                className="group rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#06B6D4]/60 shadow-xs p-5 flex flex-col justify-between gap-4 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs min-w-0">
                      {colab.featured && (
                        <Pin
                          className="w-3.5 h-3.5 text-[#06B6D4] shrink-0"
                          aria-label="Featured Colab"
                        />
                      )}
                      <span className="font-semibold text-[#0891B2] dark:text-[#06B6D4] truncate">
                        {colab.domain}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">
                        {colab.isOwner ? 'Created by you' : colab.ownerName}
                      </span>
                    </div>
                    <StatusIndicator status={colab.status} />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-[#0891B2] dark:group-hover:text-[#06B6D4] transition-colors">
                      {colab.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {colab.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-1">
                    <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] dark:bg-amber-950/60 text-[#92400E] dark:text-[#F4A724] font-mono-tabular font-bold text-sm inline-flex items-center gap-1">
                      <span className="text-emerald-600 dark:text-emerald-400">
                        ⊕
                      </span>
                      {formatINR(colab.bounty)}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                      ~{formatUsdEquivalent(colab.bounty, usdRate)}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span className="font-mono-tabular">{colab.daysLeftLabel}</span>
                    </span>
                    {colab.requireNda && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          NDA required
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex -space-x-2">
                      {colab.contributorInitials.slice(0, 3).map((init, idx) => (
                        <AvatarCircle
                          key={`${colab.id}-av-${idx}`}
                          initialsOverride={init}
                          size="xs"
                          variant={
                            idx === 0 ? 'cyan' : idx === 1 ? 'amber' : 'slate'
                          }
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                      <Users className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" aria-hidden="true" />
                      <span className="font-mono-tabular">{colab.contributorsCount}</span>{' '}
                      {colab.contributorsCount === 1 ? 'contributor' : 'contributors'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenColab(colab.id);
                    }}
                    className="h-9 px-3.5 rounded-lg border border-[#06B6D4]/50 text-[#0891B2] dark:text-[#06B6D4] hover:bg-[#06B6D4] hover:text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Colab</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {filteredColabs.length > visibleLimit && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                className="h-10 px-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Load more Colabs ({filteredColabs.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
