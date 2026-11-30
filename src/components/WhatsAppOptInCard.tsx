import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Lock, MessageSquare, Send } from 'lucide-react';
import type { UserProfile } from '../types/colab';
import {
  fetchWhatsAppStatus,
  formatPhone,
  isValidWhatsAppPhone,
  sendWhatsAppViaProxy,
  WA_TEMPLATES,
  type WhatsAppServerStatus,
} from '../lib/whatsapp';
import { logWhatsAppEvent, saveWhatsAppPreferences } from '../lib/db';

interface WhatsAppOptInCardProps {
  profile: UserProfile;
  compact?: boolean;
  onUpdated?: (updates: Partial<UserProfile>) => void;
  onToast?: (msg: string) => void;
}

export function WhatsAppOptInCard({
  profile,
  compact = false,
  onUpdated,
  onToast,
}: WhatsAppOptInCardProps) {
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [optIn, setOptIn] = useState(Boolean(profile.whatsappOptIn));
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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<WhatsAppServerStatus>({
    configured: false,
    hasApiKey: false,
    hasSender: false,
    provider: 'brevo',
  });

  useEffect(() => {
    setPhone(profile.phone ?? '');
    setOptIn(Boolean(profile.whatsappOptIn));
    setNotifyNewColabs(profile.notifyNewColabs !== false);
    setNotifyHypotheses(profile.notifyHypotheses !== false);
    setNotifyAwards(profile.notifyAwards !== false);
    setNotifyAcademy(profile.notifyAcademy !== false);
  }, [
    profile.phone,
    profile.whatsappOptIn,
    profile.notifyNewColabs,
    profile.notifyHypotheses,
    profile.notifyAwards,
    profile.notifyAcademy,
  ]);

  useEffect(() => {
    let active = true;
    void fetchWhatsAppStatus().then((s) => {
      if (active) setServerStatus(s);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (nextOptIn: boolean) => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (nextOptIn && !isValidWhatsAppPhone(phone)) {
      setErrorMsg(
        'Enter a valid 10-digit Indian or E.164 WhatsApp number (e.g. +91 98765 43210).'
      );
      return;
    }

    const formatted = phone.trim() ? formatPhone(phone) || phone.trim() : '';
    setBusy(true);
    try {
      await saveWhatsAppPreferences(profile.uid, {
        phone: formatted,
        whatsappOptIn: nextOptIn,
        notifyNewColabs,
        notifyHypotheses,
        notifyAwards,
        notifyAcademy,
      });

      setOptIn(nextOptIn);
      onUpdated?.({
        phone: formatted,
        whatsappOptIn: nextOptIn,
        notifyNewColabs,
        notifyHypotheses,
        notifyAwards,
        notifyAcademy,
      });

      if (nextOptIn && formatted) {
        const welcomeText = WA_TEMPLATES.superadmin_alert.preview({
          alertType: 'SunMedX WhatsApp Active',
          details:
            'You are subscribed to alerts for Colab hypotheses, awards, and Academy courses.',
          timestamp: new Date().toLocaleString('en-IN'),
        });

        if (serverStatus.configured) {
          const sent = await sendWhatsAppViaProxy({
            phoneNumber: formatted,
            text: welcomeText,
          });
          await logWhatsAppEvent({
            template: 'superadmin_alert',
            actorId: profile.uid,
            userId: profile.uid,
            userName: profile.name,
            status: sent.ok ? 'sent' : 'failed',
            error: sent.error,
            preview: welcomeText,
          });
          if (sent.ok) {
            setStatusMsg('WhatsApp alerts active. Welcome message sent via Brevo.');
            onToast?.('WhatsApp alerts enabled');
          } else {
            setStatusMsg(
              'Preferences saved. Live message pending Brevo configuration.'
            );
          }
        } else {
          await logWhatsAppEvent({
            template: 'superadmin_alert',
            actorId: profile.uid,
            userId: profile.uid,
            userName: profile.name,
            status: 'queued',
            preview: welcomeText,
          });
          setStatusMsg(
            'WhatsApp alerts enabled and queued (add BREVO_API_KEY & BREVO_WHATSAPP_SENDER in Worker Secrets for live delivery).'
          );
          onToast?.('WhatsApp alert preferences saved');
        }
      } else {
        setStatusMsg('WhatsApp alerts paused. You can re-enable anytime.');
        onToast?.('WhatsApp alerts paused');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not update WhatsApp alert preferences.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl bg-white dark:bg-[#111827] border border-emerald-200 dark:border-emerald-900/60 shadow-xs p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                WhatsApp Alerts
              </h3>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                  optIn
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {optIn ? 'Active' : 'Off'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Instant notifications for ⊕ Colab updates, hypotheses, awards, and Academy modules.
            </p>
          </div>
        </div>

        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {serverStatus.configured ? 'Brevo Gateway Ready' : 'Queued Mode (Server Secret Pending)'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98765 43210"
          aria-label="WhatsApp phone number"
          className="flex-1 h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSave(true)}
            className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{optIn ? 'Save Settings' : 'Enable Alerts'}</span>
          </button>
          {optIn && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSave(false)}
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Pause
            </button>
          )}
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {[
            {
              label: 'New Colabs in my domain',
              checked: notifyNewColabs,
              set: setNotifyNewColabs,
            },
            {
              label: 'Hypotheses & peer replies',
              checked: notifyHypotheses,
              set: setNotifyHypotheses,
            },
            {
              label: '⊕ Recognition awards & payouts',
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
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <BellRing className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      )}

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
          Your phone number is stored in an owner-isolated private Firestore subcollection and never shown publicly.
        </span>
      </p>
    </section>
  );
}
