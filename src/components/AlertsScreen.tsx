import React from 'react';
import {
  CheckCheck,
  CheckCircle2,
  DollarSign,
  FileCheck2,
  Lightbulb,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { NotificationItem, WorkspaceTab } from '../types/colab';
import { EmptyStateIllustration } from './BrandPrimitives';

interface AlertsScreenProps {
  notifications: NotificationItem[];
  onOpenNotification: (
    notifId: string,
    colabId: string,
    targetTab: WorkspaceTab
  ) => void;
  onMarkAllRead: () => void;
}

export function AlertsScreen({
  notifications,
  onOpenNotification,
  onMarkAllRead,
}: AlertsScreenProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'bounty_released':
      case 'payment_received':
        return (
          <DollarSign className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
        );
      case 'hypothesis_added':
        return (
          <Lightbulb className="w-4 h-4 text-amber-700 dark:text-[#F4A724]" />
        );
      case 'ai_hypothesis':
        return (
          <Sparkles className="w-4 h-4 text-[#0891B2] dark:text-[#06B6D4]" />
        );
      case 'contributor_joined':
        return (
          <UserCheck className="w-4 h-4 text-[#0891B2] dark:text-[#06B6D4]" />
        );
      case 'deliverable_submitted':
        return (
          <FileCheck2 className="w-4 h-4 text-amber-700 dark:text-[#F4A724]" />
        );
      case 'colab_accepted':
        return (
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
        );
      case 'colab_rejected':
        return <XCircle className="w-4 h-4 text-rose-700 dark:text-rose-300" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Activity &amp; Alerts
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time updates on your Colabs, peer hypotheses, AI insights, and ⊕ Colab awards.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-10 text-center flex flex-col items-center gap-3">
          <EmptyStateIllustration className="w-32 h-28" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            You are all caught up.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => {
            const isBounty =
              notif.type === 'bounty_released' ||
              notif.type === 'payment_received' ||
              notif.type === 'colab_accepted';
            return (
              <button
                key={notif.id}
                type="button"
                onClick={() =>
                  onOpenNotification(notif.id, notif.colabId, notif.targetTab)
                }
                className={`w-full text-left rounded-xl border p-4 sm:p-5 flex items-start gap-4 transition-colors cursor-pointer ${
                  isBounty
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100/60 dark:hover:bg-emerald-950/50'
                    : !notif.read
                    ? 'bg-white dark:bg-[#111827] border-[#06B6D4]/50 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 opacity-85'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    isBounty
                      ? 'bg-emerald-500/15'
                      : notif.type === 'hypothesis_added' ||
                        notif.type === 'deliverable_submitted'
                      ? 'bg-[#F4A724]/15'
                      : notif.type === 'colab_rejected'
                      ? 'bg-rose-500/15'
                      : 'bg-[#06B6D4]/15'
                  }`}
                >
                  {getIcon(notif.type)}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {notif.title}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                      {notif.timestamp}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {notif.message}
                  </p>
                  {!notif.read && (
                    <p className="text-[11px] font-semibold text-[#0891B2] dark:text-[#06B6D4] pt-0.5">
                      Unread · Click to open Colab
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
