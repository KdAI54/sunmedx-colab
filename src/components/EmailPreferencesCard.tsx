import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Lock, Mail, Send } from 'lucide-react';
import type { UserProfile } from '../types/colab';
import {
  EMAIL_TEMPLATES,
  fetchEmailServerStatus,
  sendEmailViaProxy,
  type EmailServerStatus,
} from '../lib/emailAlerts';
import { logEmailAlert, saveEmailPreferences } from '../lib/db';

interface EmailPreferencesCardProps {
  profile: UserProfile;
  onUpdated?: (updates: Partial<UserProfile>) => void;
  onToast?: (msg: string) => void;
}

export function EmailPreferencesCard({
  profile,
  onUpdated,
  onToast,
}: EmailPreferencesCardProps) {
  const [emailOptOut, setEmailOptOut] = useState(Boolean(profile.emailOptOut));
  const [notifyNewColabs, setNotifyNewColabs] = useState(
    profile.notifyNewColabs !== false
  );
  const [notifyHypotheses, setNotifyHypotheses] = useState(
    profile.notifyHypotheses !== false
  );
  const [notifyAwards, setNotifyAwards] = useState(
    profile.notifyAwards !== false
  );
  const [notifyAcademy, setNotifyAcademy] = useState(
    profile.notifyAcademy !== false
  );
  const [busy, setBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<EmailServerStatus>({
    configured: false,
    hasApiKey: false,
    senderEmail: 'noreply@sunmedx.com',
    senderName: 'SunMedX Colab',
    replyTo: 'krishnadigitalai@gmail.com',
    provider: 'brevo',
  });

  useEffect(() => {
    setEmailOptOut(Boolean(profile.emailOptOut));
    setNotifyNewColabs(profile.notifyNewColabs !== false);
    setNotifyHypotheses(profile.notifyHypotheses !== false);
    setNotifyAwards(profile.notifyAwards !== false);
    setNotifyAcademy(profile.notifyAcademy !== false);
  }, [
    profile.emailOptOut,
    profile.notifyNewColabs,
    profile.notifyHypotheses,
    profile.notifyAwards,
    profile.notifyAcademy,
  ]);

  useEffect(() => {
    let active = true;
    void fetchEmailServerStatus().then((s) => {
      if (active) setServerStatus(s);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (nextOptOut: boolean) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      await saveEmailPreferences(profile.uid, {
        emailOptOut: nextOptOut,
        notifyNewColabs,
        notifyHypotheses,
        notifyAwards,
        notifyAcademy,
      });

      setEmailOptOut(nextOptOut);
      onUpdated?.({
        emailOptOut: nextOptOut,
        notifyNewColabs,
        notifyHypotheses,
        notifyAwards,
        notifyAcademy,
      });

      setStatusMsg(
        nextOptOut
          ? 'Transactional email alerts paused. Critical account security notices remain active.'
          : 'Transactional email preferences saved via Brevo.'
      );
      onToast?.(
        nextOptOut ? 'Email alerts paused' : 'Email alert preferences saved'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not update email alert preferences.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!profile.email || !profile.email.includes('@')) {
      setErrorMsg('A verified email address is required on your account.');
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    setTestBusy(true);
    try {
      const tpl = EMAIL_TEMPLATES.colab_created;
      const sampleData = {
        ...tpl.sampleData,
        ownerName: profile.name,
      };
      const subject = tpl.subject(sampleData);
      const htmlContent = tpl.html(sampleData);
      const res = await sendEmailViaProxy({
        toEmail: profile.email,
        toName: profile.name,
        subject,
        htmlContent,
        priority: tpl.priority,
      });
      await logEmailAlert({
        template: 'colab_created',
        actorId: profile.uid,
        userId: profile.uid,
        userName: profile.name,
        toEmail: profile.email,
        subject,
        status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
        priority: tpl.priority,
        messageId: res.messageId,
        error: res.error,
        templateData: sampleData,
      });
      if (res.ok) {
        setStatusMsg(`Sample transactional email dispatched to ${profile.email}.`);
        onToast?.('Test email sent via Brevo');
      } else if (res.missingSecret) {
        setStatusMsg(
          'Test email queued. Add BREVO_API_KEY in Worker Secrets for live SMTP delivery.'
        );
      } else {
        setErrorMsg(res.error || 'Could not dispatch test email.');
      }
    } finally {
      setTestBusy(false);
    }
  };

  const isEnabled = !emailOptOut;

  return (
    <section className="rounded-xl bg-white dark:bg-[#111827] border border-cyan-200 dark:border-cyan-900/60 shadow-xs p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#06B6D4]/10 text-[#0284C7] dark:text-[#06B6D4] flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Transactional Email Alerts
              </h3>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                  isEnabled
                    ? 'bg-[#06B6D4]/15 text-[#0284C7] dark:text-[#06B6D4]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {isEnabled ? 'Active' : 'Paused'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rich HTML notifications via Brevo for Colab launches, deliverables, ⊕ awards, payouts, and Academy certificates.
            </p>
          </div>
        </div>

        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {serverStatus.configured
            ? `Brevo SMTP Ready (${serverStatus.senderEmail})`
            : 'Queued Mode (Server Secret Pending)'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 py-2.5">
        <div className="text-xs text-slate-700 dark:text-slate-300">
          <span className="text-slate-500 dark:text-slate-400">Delivery inbox: </span>
          <strong className="font-mono-tabular">{profile.email || 'Not set'}</strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSave(false)}
            className="h-9 px-3.5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isEnabled ? 'Save Preferences' : 'Resume Email Alerts'}</span>
          </button>
          {isEnabled && (
            <>
              <button
                type="button"
                disabled={testBusy}
                onClick={() => void handleSendTestEmail()}
                className="h-9 px-3 rounded-lg border border-cyan-300 dark:border-cyan-800 text-xs font-semibold text-[#0284C7] dark:text-[#06B6D4] hover:bg-cyan-50 dark:hover:bg-cyan-950/30 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testBusy ? 'Sending...' : 'Send Test Email'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSave(true)}
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Pause
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        {[
          {
            label: 'New Colabs & live confirmation',
            checked: notifyNewColabs,
            set: setNotifyNewColabs,
          },
          {
            label: 'Hypotheses, deliverables & AI analyses',
            checked: notifyHypotheses,
            set: setNotifyHypotheses,
          },
          {
            label: '⊕ Recognition awards & bank payouts',
            checked: notifyAwards,
            set: setNotifyAwards,
          },
          {
            label: 'Academy enrollments & certificates',
            checked: notifyAcademy,
            set: setNotifyAcademy,
          },
        ].map((item) => (
          <label
            key={item.label}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={item.checked}
              onChange={(e) => item.set(e.target.checked)}
              className="rounded border-slate-300 text-[#06B6D4] focus:ring-[#06B6D4]"
            />
            <BellRing className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
            <span>{item.label}</span>
          </label>
        ))}
      </div>

      {errorMsg && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {errorMsg}
        </p>
      )}
      {statusMsg && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}

      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <Lock className="w-3 h-3 shrink-0" />
        <span>
          Your email address is stored in an owner-isolated private Firestore subcollection and never exposed in public profiles.
        </span>
      </p>
    </section>
  );
}
