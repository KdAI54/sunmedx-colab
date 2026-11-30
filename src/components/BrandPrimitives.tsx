import React from 'react';
import type { ColabStatus, UserRole } from '../types/colab';
import { getInitials } from '../data/seedData';
import { getRoleLabel } from '../lib/roles';

export function BrandMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="7"
        stroke="#06B6D4"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {/* Radiant Solar Halo ("Sun") */}
      <path
        d="M9.5 14A6.5 6.5 0 0 1 22.5 14"
        stroke="#F4A724"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Collaborative X-Helix Arms ("Colab + X") */}
      <path
        d="M9 9.5L23 22.5"
        stroke="#06B6D4"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M23 9.5L9 22.5"
        stroke="#10B981"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Central Biomedical Pulse Core ("Med") */}
      <circle
        cx="16"
        cy="16"
        r="3.2"
        fill="#0F172A"
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
      <circle cx="16" cy="16" r="1.4" fill="#F4A724" />
      {/* Interconnected Collaborator Nodes */}
      <circle cx="9" cy="9.5" r="2" fill="#06B6D4" />
      <circle cx="23" cy="9.5" r="2" fill="#10B981" />
      <circle cx="9" cy="22.5" r="2" fill="#10B981" />
      <circle cx="23" cy="22.5" r="2" fill="#06B6D4" />
    </svg>
  );
}

export function StatusIndicator({ status }: { status: ColabStatus }) {
  if (status === 'Open') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
        <span aria-hidden="true" className="text-[10px] leading-none">
          ●
        </span>
        Open
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
        <span aria-hidden="true" className="text-[11px] leading-none">
          ◐
        </span>
        In Progress
      </span>
    );
  }
  if (status === 'Suspended') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
        <span aria-hidden="true" className="text-[11px] leading-none">
          ⊘
        </span>
        Suspended
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap shrink-0">
      <span aria-hidden="true" className="text-[11px] leading-none">
        ✕
      </span>
      Closed
    </span>
  );
}

export function RoleBadgeText({ role }: { role: UserRole }) {
  const meta = getRoleLabel(role);
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${meta.textColor}`}>
      {meta.label}
    </span>
  );
}

export function AvatarCircle({
  name,
  initialsOverride,
  size = 'sm',
  variant = 'cyan',
}: {
  name?: string;
  initialsOverride?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'cyan' | 'amber' | 'emerald' | 'slate';
}) {
  const initials = initialsOverride ?? getInitials(name ?? 'SM');
  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 text-[11px]'
      : size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'md'
      ? 'w-10 h-10 text-sm'
      : 'w-20 h-20 text-2xl';

  const colorClass =
    variant === 'amber'
      ? 'bg-[#F4A724]/20 text-amber-900 dark:bg-[#F4A724]/25 dark:text-amber-200 border-amber-300/60 dark:border-amber-500/30'
      : variant === 'emerald'
      ? 'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 border-emerald-400/40'
      : variant === 'slate'
      ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 border-slate-300 dark:border-slate-600'
      : 'bg-[#06B6D4] text-slate-950 border-cyan-400/40';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-display font-bold border shrink-0 select-none ${sizeClass} ${colorClass}`}
      aria-label={name ? `${name} avatar` : undefined}
    >
      {initials}
    </span>
  );
}

export function EmptyStateIllustration({
  className = 'w-32 h-28',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="20"
        y="16"
        width="120"
        height="88"
        rx="12"
        className="fill-slate-100 dark:fill-slate-800/70 stroke-slate-300 dark:stroke-slate-700"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <circle
        cx="78"
        cy="56"
        r="20"
        className="fill-white dark:fill-slate-900 stroke-[#06B6D4]"
        strokeWidth="2"
      />
      <path
        d="M93 71L108 86"
        className="stroke-[#0F172A] dark:stroke-cyan-400"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M70 56H86M78 48V64"
        stroke="#F4A724"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect
        x="34"
        y="30"
        width="18"
        height="4"
        rx="2"
        className="fill-slate-300 dark:fill-slate-600"
      />
      <rect
        x="34"
        y="38"
        width="12"
        height="4"
        rx="2"
        className="fill-slate-200 dark:fill-slate-700"
      />
    </svg>
  );
}
