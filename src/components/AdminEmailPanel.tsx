import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  AcademyEnrollment,
  Colab,
  EmailBroadcast,
  EmailLog,
  EmailTemplateKey,
  PaymentRecord,
  UserProfile,
} from '../types/colab';
import { ACADEMY_DOMAINS } from '../data/academyData';
import {
  BREVO_PUBLIC_CONFIG,
  buildBroadcastEmailHtml,
  EMAIL_TEMPLATES,
  fetchEmailServerStatus,
  formatCurrencyINR,
  formatDateIN,
  sendEmailBroadcastViaProxy,
  sendEmailViaProxy,
  type EmailServerStatus,
} from '../lib/emailAlerts';
import {
  fetchOptedInEmailsForAdmin,
  fetchUserEmailOptStatusForAdmin,
  logEmailAlert,
  logEmailBroadcast,
  updateEmailLogStatus,
} from '../lib/db';

interface AdminEmailPanelProps {
  currentUser: UserProfile;
  users: UserProfile[];
  colabs: Colab[];
  payments: PaymentRecord[];
  enrollments: AcademyEnrollment[];
  emailLogs: EmailLog[];
  emailBroadcasts: EmailBroadcast[];
  onToast: (msg: string) => void;
}

export function AdminEmailPanel({
  currentUser,
  users,
  colabs,
  payments,
  enrollments,
  emailLogs,
  emailBroadcasts,
  onToast,
}: AdminEmailPanelProps) {
  const [serverStatus, setServerStatus] = useState<EmailServerStatus>({
    configured: false,
    hasApiKey: false,
    senderEmail: BREVO_PUBLIC_CONFIG.senderEmail,
    senderName: BREVO_PUBLIC_CONFIG.senderName,
    replyTo: BREVO_PUBLIC_CONFIG.replyTo,
    provider: 'brevo',
  });

  const [selectedTemplate, setSelectedTemplate] =
    useState<EmailTemplateKey>('colab_awarded');
  const [targetGroup, setTargetGroup] = useState('all');
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const [digestBusy, setDigestBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [queueBusy, setQueueBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchEmailServerStatus().then((s) => {
      if (active) setServerStatus(s);
    });
    return () => {
      active = false;
    };
  }, []);

  const optedInUsers = useMemo(
    () => users.filter((u) => u.status === 'active' && u.emailOptOut !== true),
    [users]
  );

  const resolvedTargetUids = useMemo(() => {
    if (targetGroup === 'all') {
      return optedInUsers.map((u) => u.uid);
    }
    if (targetGroup === 'contributors') {
      return optedInUsers
        .filter((u) => u.role === 'contributor' || u.role === 'validator')
        .map((u) => u.uid);
    }
    if (targetGroup === 'owners') {
      return optedInUsers
        .filter((u) => u.role === 'owner' || u.role === 'orgadmin')
        .map((u) => u.uid);
    }
    if (targetGroup === 'students') {
      const enrolledIds = new Set(enrollments.map((e) => e.userId));
      return optedInUsers
        .filter((u) => enrolledIds.has(u.uid))
        .map((u) => u.uid);
    }
    if (targetGroup.startsWith('domain:')) {
      const domain = targetGroup.replace('domain:', '');
      return optedInUsers
        .filter((u) => u.specializations.includes(domain))
        .map((u) => u.uid);
    }
    return [];
  }, [optedInUsers, enrollments, targetGroup]);

  const digestStats = useMemo(() => {
    const isRecent = (ts: string) =>
      ts === 'Just now' ||
      ts.includes('min') ||
      ts.includes('hour') ||
      ts.startsWith('1 day');

    const awardedColabs = colabs.filter((c) => c.status === 'Closed');
    const recentAwarded = awardedColabs.filter((c) => isRecent(c.createdAt));
    const totalRecognitionNum = (
      recentAwarded.length > 0 ? recentAwarded : awardedColabs
    ).reduce((sum, c) => sum + c.bounty, 0);
    const pendingPayouts = payments.filter(
      (p) => p.status === 'payout_pending'
    ).length;
    const disputes = colabs.filter((c) => Boolean(c.disputeNotes)).length;
    const emailsSent = emailLogs.filter((l) => l.status === 'sent').length;
    const failedEmails = emailLogs.filter((l) => l.status === 'failed').length;

    return {
      date: formatDateIN(new Date()),
      newUsers: users.length,
      newColabs: colabs.filter((c) => isRecent(c.createdAt)).length || colabs.length,
      awarded: recentAwarded.length || awardedColabs.length,
      totalRecognition: formatCurrencyINR(totalRecognitionNum),
      enrollments: enrollments.length,
      emailsSent,
      revenue: formatCurrencyINR(Math.round(totalRecognitionNum * 0.12)),
      pendingPayouts,
      disputes,
      failedEmails,
    };
  }, [users.length, colabs, payments, enrollments.length, emailLogs]);

  const queuedLogs = useMemo(
    () => emailLogs.filter((l) => l.status === 'queued'),
    [emailLogs]
  );

  const handleSendDailyDigest = async () => {
    setDigestBusy(true);
    try {
      const tpl = EMAIL_TEMPLATES.superadmin_digest;
      const subject = tpl.subject(digestStats);
      const htmlContent = tpl.html(digestStats);
      const res = await sendEmailViaProxy({
        toEmail: BREVO_PUBLIC_CONFIG.adminEmail,
        toName: 'Super Duper Admin',
        subject,
        htmlContent,
        priority: tpl.priority,
      });
      await logEmailAlert({
        template: 'superadmin_digest',
        actorId: currentUser.uid,
        userId: currentUser.uid,
        userName: currentUser.name,
        toEmail: BREVO_PUBLIC_CONFIG.adminEmail,
        subject,
        status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
        priority: tpl.priority,
        messageId: res.messageId,
        error: res.error,
        templateData: digestStats,
      });
      if (res.ok) {
        onToast(`Daily Digest sent to ${BREVO_PUBLIC_CONFIG.adminEmail}`);
      } else {
        onToast(res.error || 'Could not send Daily Digest.');
      }
    } finally {
      setDigestBusy(false);
    }
  };

  const handleSendSampleToAdmin = async () => {
    setTestBusy(true);
    try {
      const tpl = EMAIL_TEMPLATES[selectedTemplate];
      const subject = tpl.subject(tpl.sampleData);
      const htmlContent = tpl.html(tpl.sampleData);
      const res = await sendEmailViaProxy({
        toEmail: BREVO_PUBLIC_CONFIG.adminEmail,
        toName: currentUser.name || 'Super Admin',
        subject: `[TEST] ${subject}`,
        htmlContent,
        priority: tpl.priority,
      });
      await logEmailAlert({
        template: selectedTemplate,
        actorId: currentUser.uid,
        userId: currentUser.uid,
        userName: currentUser.name,
        toEmail: BREVO_PUBLIC_CONFIG.adminEmail,
        subject: `[TEST] ${subject}`,
        status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
        priority: tpl.priority,
        messageId: res.messageId,
        error: res.error,
      });
      if (res.ok) {
        onToast(`Test "${tpl.label}" sent to ${BREVO_PUBLIC_CONFIG.adminEmail}`);
      } else {
        onToast(res.error || 'Could not send test email.');
      }
    } finally {
      setTestBusy(false);
    }
  };

  const handleDispatchQueued = async () => {
    if (queuedLogs.length === 0) return;
    setQueueBusy(true);
    let sent = 0;
    let skipped = 0;
    let failed = 0;
    try {
      for (const log of queuedLogs.slice(0, 40)) {
        const tplKey = log.template as EmailTemplateKey;
        const tpl = EMAIL_TEMPLATES[tplKey];
        if (!tpl || !log.userId) {
          await updateEmailLogStatus(log.id, {
            status: 'skipped',
            error: 'Missing template or recipient UID.',
          });
          skipped += 1;
          continue;
        }
        const userOpt = await fetchUserEmailOptStatusForAdmin(log.userId);
        if (!userOpt || userOpt.emailOptOut) {
          await updateEmailLogStatus(log.id, {
            status: 'skipped',
            error: 'User opted out or email unavailable.',
          });
          skipped += 1;
          continue;
        }
        const data = log.templateData || tpl.sampleData;
        const subject = log.subject || tpl.subject(data);
        const htmlContent = tpl.html(data);
        const res = await sendEmailViaProxy({
          toEmail: userOpt.email,
          toName: log.userName || userOpt.email.split('@')[0],
          subject,
          htmlContent,
          priority: tpl.priority,
        });
        await updateEmailLogStatus(log.id, {
          status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
          toEmail: userOpt.email,
          messageId: res.messageId,
          error: res.error,
        });
        if (res.ok) sent += 1;
        else failed += 1;
      }
      onToast(
        `Queued dispatch complete: ${sent} sent, ${skipped} skipped, ${failed} failed.`
      );
    } finally {
      setQueueBusy(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = broadcastSubject.trim();
    const msg = broadcastMsg.trim();
    if (subject.length < 3 || msg.length < 5) {
      onToast('Enter a subject and broadcast message before sending.');
      return;
    }
    setBroadcastBusy(true);
    try {
      const recipients = await fetchOptedInEmailsForAdmin(resolvedTargetUids);
      if (recipients.length === 0) {
        onToast('No opted-in member emails matched that audience.');
        return;
      }
      const htmlContent = buildBroadcastEmailHtml({
        subject,
        message: msg,
        senderName: currentUser.name || 'SunMedX Super Admin',
      });
      const result = await sendEmailBroadcastViaProxy({
        subject,
        htmlContent,
        recipients: recipients.map((r) => ({ email: r.email, name: r.name })),
      });
      await logEmailBroadcast({
        subject,
        message: msg,
        targetGroup,
        recipientCount: recipients.length,
        sentCount: result.sentCount ?? 0,
        failedCount: result.failedCount ?? (result.ok ? 0 : recipients.length),
        senderId: currentUser.uid,
        senderName: currentUser.name,
      });
      if (result.ok) {
        onToast(
          `Email broadcast sent to ${result.sentCount ?? 0}/${recipients.length} recipients.`
        );
        setBroadcastSubject('');
        setBroadcastMsg('');
      } else {
        onToast(result.error || 'Email broadcast could not be delivered.');
      }
    } finally {
      setBroadcastBusy(false);
    }
  };

  const tplDef = EMAIL_TEMPLATES[selectedTemplate];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Brevo Transactional Email Relay Banner */}
      <div
        className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
          serverStatus.configured
            ? 'bg-cyan-50 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-800/60'
            : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
        }`}
      >
        <div className="flex items-center gap-3">
          <Mail
            className={`w-5 h-5 ${
              serverStatus.configured
                ? 'text-[#0284C7] dark:text-[#06B6D4]'
                : 'text-amber-600 dark:text-[#F4A724]'
            }`}
          />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Brevo Transactional Email SMTP ·{' '}
              {serverStatus.configured ? 'Connected & Ready' : 'BREVO_API_KEY Required'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Sender: <span className="font-mono">{serverStatus.senderEmail}</span> · Reply-To:{' '}
              <span className="font-mono">{serverStatus.replyTo}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
            {optedInUsers.length} email-enabled members
          </span>
          <button
            type="button"
            disabled={digestBusy}
            onClick={() => void handleSendDailyDigest()}
            className="h-9 px-3.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 dark:bg-[#06B6D4] dark:hover:bg-[#0891B2] text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{digestBusy ? 'Sending Digest...' : 'Send Daily Digest Now'}</span>
          </button>
        </div>
      </div>

      {/* Queued Cross-User Alerts Banner */}
      {queuedLogs.length > 0 && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-600 dark:text-[#F4A724] shrink-0" />
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200">
              <strong>{queuedLogs.length}</strong> cross-user transactional email alerts are queued for owner delivery.
            </p>
          </div>
          <button
            type="button"
            disabled={queueBusy}
            onClick={() => void handleDispatchQueued()}
            className="h-9 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{queueBusy ? 'Dispatching...' : 'Dispatch Queued Emails'}</span>
          </button>
        </div>
      )}

      {/* Daily Digest Live Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Users', value: digestStats.newUsers },
          { label: 'Colabs', value: digestStats.newColabs },
          { label: 'Awarded', value: digestStats.awarded },
          { label: 'Recognition', value: digestStats.totalRecognition },
          { label: 'Academy', value: digestStats.enrollments },
          { label: 'Emails Sent', value: digestStats.emailsSent },
          { label: 'Pending Payouts', value: digestStats.pendingPayouts },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5"
          >
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {kpi.label}
            </p>
            <p className="mt-1 text-lg font-mono-tabular font-bold text-slate-900 dark:text-white">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Email Broadcast Composer */}
        <form
          onSubmit={(e) => void handleSendBroadcast(e)}
          className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Email Broadcast Composer
            </h3>
            <span className="text-xs font-mono-tabular text-slate-500">
              {resolvedTargetUids.length} recipients
            </span>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="email-target-group"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Target Audience
            </label>
            <select
              id="email-target-group"
              value={targetGroup}
              onChange={(e) => setTargetGroup(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white"
            >
              <option value="all">All Opted-In Members</option>
              <option value="contributors">Contributors &amp; Validators</option>
              <option value="owners">Colab Owners &amp; Org Admins</option>
              <option value="students">Academy Students</option>
              {ACADEMY_DOMAINS.map((dom) => (
                <option key={dom} value={`domain:${dom}`}>
                  Domain: {dom}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="email-broadcast-subject"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Subject Line
            </label>
            <input
              id="email-broadcast-subject"
              type="text"
              maxLength={200}
              value={broadcastSubject}
              onChange={(e) => setBroadcastSubject(e.target.value)}
              placeholder="🔬 SunMedX Update: New ICU Ventilator Colab Live"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="email-broadcast-msg"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Email Body (Wrapped in SunMedX Master Template)
            </label>
            <textarea
              id="email-broadcast-msg"
              rows={6}
              maxLength={3000}
              value={broadcastMsg}
              onChange={(e) => setBroadcastMsg(e.target.value)}
              placeholder="Write your announcement for biomedical engineers, clinicians, and Academy learners..."
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Respects per-user emailOptOut preferences.
            </p>
            <button
              type="submit"
              disabled={broadcastBusy}
              className="h-10 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] disabled:opacity-60 text-slate-950 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {broadcastBusy ? 'Dispatching...' : 'Send Email Broadcast'}
              </span>
            </button>
          </div>
        </form>

        {/* Live HTML Template Previewer (All 11 Templates) */}
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Transactional HTML Template Previewer (11)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Subject: <span className="font-medium text-slate-800 dark:text-slate-200">{tplDef.subject(tplDef.sampleData)}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedTemplate}
                onChange={(e) =>
                  setSelectedTemplate(e.target.value as EmailTemplateKey)
                }
                aria-label="Select Email template"
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
              >
                {Object.values(EMAIL_TEMPLATES).map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    [{tpl.category}] {tpl.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={testBusy}
                onClick={() => void handleSendSampleToAdmin()}
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
              >
                {testBusy ? 'Sending...' : 'Test to Admin'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-mono">template: {tplDef.key}</span>
            {tplDef.priority === 'high' ? (
              <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-[#F4A724]">
                <ShieldAlert className="w-3.5 h-3.5" />
                X-Priority: 1 (High)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Standard Transactional Priority
              </span>
            )}
          </div>

          <iframe
            title={`Preview of ${tplDef.label}`}
            srcDoc={tplDef.html(tplDef.sampleData)}
            sandbox=""
            className="w-full h-[460px] rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F0F4F8]"
          />
        </div>
      </div>

      {/* Email Broadcast History */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Email Broadcast History ({emailBroadcasts.length})
          </h3>
        </div>
        {emailBroadcasts.length === 0 ? (
          <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
            No transactional email broadcasts sent yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                  <th className="py-2.5 px-4 font-semibold">Subject</th>
                  <th className="py-2.5 px-4 font-semibold">Audience</th>
                  <th className="py-2.5 px-4 font-semibold">Delivered</th>
                  <th className="py-2.5 px-4 font-semibold">Sent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {emailBroadcasts.slice(0, 10).map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-4 max-w-md truncate font-medium text-slate-800 dark:text-slate-200">
                      {b.subject}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500">
                      {b.targetGroup}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {b.sentCount}/{b.recipientCount}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500">
                      {b.createdAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Automated Transactional Email Logs */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Automated Transactional Email Logs ({emailLogs.length})
          </h3>
        </div>
        {emailLogs.length === 0 ? (
          <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
            Transactional email dispatches across Colabs, Awards, AI Solves, and Academy will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                  <th className="py-2.5 px-4 font-semibold">Template</th>
                  <th className="py-2.5 px-4 font-semibold">Recipient</th>
                  <th className="py-2.5 px-4 font-semibold">Subject</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {emailLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#0284C7] dark:text-[#06B6D4]">
                      {log.template}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {log.userName || log.userId || log.actorId}
                      {log.toEmailMasked ? (
                        <span className="block text-[11px] text-slate-400 font-mono">
                          {log.toEmailMasked}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2.5 px-4 max-w-sm truncate text-xs text-slate-600 dark:text-slate-300">
                      {log.subject}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                          log.status === 'sent'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : log.status === 'failed'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                            : log.status === 'skipped'
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            : 'bg-amber-500/15 text-amber-700 dark:text-[#F4A724]'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500">
                      {log.createdAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
