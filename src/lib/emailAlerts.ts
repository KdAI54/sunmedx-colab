import { auth } from './firebase';
import type { EmailTemplateKey } from '../types/colab';

export const BREVO_PUBLIC_CONFIG = {
  senderName: 'SunMedX Colab',
  senderEmail: 'noreply@sunmedx.com',
  replyTo: 'krishnadigitalai@gmail.com',
  adminEmail: 'krishnadigitalai@gmail.com',
  platformUrl: 'https://sunmedx-colab.krishnadigitalai.workers.dev',
  academyUrl: 'https://sunmedx-colab.krishnadigitalai.workers.dev/?view=academy',
} as const;

export type EmailTemplateData = Record<string, string | number>;

export interface EmailTemplateDef {
  key: EmailTemplateKey;
  label: string;
  category: 'Colab' | 'Academy' | 'Admin';
  priority: 'normal' | 'high';
  subject: (data: EmailTemplateData) => string;
  html: (data: EmailTemplateData) => string;
  sampleData: EmailTemplateData;
}

export interface EmailServerStatus {
  configured: boolean;
  hasApiKey: boolean;
  senderEmail: string;
  senderName: string;
  replyTo: string;
  provider: string;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function maskEmailAddress(email: string): string {
  const trimmed = String(email || '').trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 1) return trimmed ? '***@***' : '';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  return `${local.slice(0, 2)}***@${domain}`;
}

export function formatCurrencyINR(amount: unknown): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatNumericINR(amount: unknown): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

export function formatDateIN(dateInput: unknown): string {
  if (!dateInput) return '—';
  const d =
    dateInput instanceof Date ? dateInput : new Date(String(dateInput));
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatTimestampIN(dateInput?: unknown): string {
  const d = dateInput
    ? dateInput instanceof Date
      ? dateInput
      : new Date(String(dateInput))
    : new Date();
  if (Number.isNaN(d.getTime())) return String(dateInput || 'Just now');
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateDaysLeft(deadline: unknown): number | string {
  if (!deadline) return '—';
  const target = new Date(String(deadline));
  if (Number.isNaN(target.getTime())) return '—';
  const diff = target.getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function getInitials(name: unknown): string {
  const parts = String(name || 'S')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function resolvePlatformOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    /^https?:/i.test(window.location.origin) &&
    !window.location.origin.includes('localhost')
  ) {
    return BREVO_PUBLIC_CONFIG.platformUrl;
  }
  return BREVO_PUBLIC_CONFIG.platformUrl;
}

function wrapEmailLayout(params: {
  bodyHtml: string;
  headerOverrideHtml?: string;
  headerTheme?: 'colab' | 'academy';
}): string {
  const platformUrl = resolvePlatformOrigin();
  const headerHtml =
    params.headerOverrideHtml ??
    (params.headerTheme === 'academy'
      ? `<div class="header" style="background:#1E1B4B;padding:26px 32px;text-align:center;">
           <div class="header-logo" style="color:#C4B5FD;font-size:22px;font-weight:700;letter-spacing:-0.5px;">🎓 SunMedX Academy</div>
           <div class="header-sub" style="color:#A5B4FC;font-size:12px;margin-top:4px;">Clinical &amp; Biomedical Engineering Knowledge Network</div>
         </div>`
      : `<div class="header" style="background:#0F172A;padding:24px 32px;text-align:center;">
           <div class="header-logo" style="color:#06B6D4;font-size:22px;font-weight:700;letter-spacing:-0.5px;">🔬 SunMedX Colab</div>
           <div class="header-sub" style="color:#94A3B8;font-size:12px;margin-top:4px;">Clinical &amp; Biomedical Engineering Network</div>
         </div>`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin:0; padding:0; background:#F0F4F8; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; color:#374151; }
    .outer { width:100%; background:#F0F4F8; padding:24px 12px; box-sizing:border-box; }
    .wrapper { max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #E2E8F0; }
    .header { background:#0F172A; padding:24px 32px; text-align:center; }
    .header-logo { color:#06B6D4; font-size:22px; font-weight:700; letter-spacing:-0.5px; }
    .header-sub { color:#94A3B8; font-size:12px; margin-top:4px; }
    .body { padding:32px; }
    .footer { background:#F8FAFC; padding:20px 32px; text-align:center; border-top:1px solid #E2E8F0; }
    .footer-links { margin-bottom:8px; }
    .footer-links a { color:#64748B; font-size:12px; text-decoration:none; margin:0 8px; }
    .footer-copy { color:#94A3B8; font-size:11px; line-height:1.5; }
    .btn { display:inline-block; padding:12px 24px; border-radius:8px; font-weight:600; font-size:14px; text-decoration:none; margin-top:16px; }
    .btn-primary { background:#06B6D4; color:#ffffff !important; }
    .btn-success { background:#10B981; color:#ffffff !important; }
    .btn-gold { background:#F4A724; color:#0F172A !important; }
    .btn-violet { background:#7C3AED; color:#ffffff !important; }
    .btn-slate { background:#0F172A; color:#ffffff !important; }
    .btn-outline { background:#ffffff; color:#0F172A !important; border:1px solid #CBD5E1; }
    .colab-card { background:#F8FAFC; border-left:4px solid #06B6D4; border-radius:8px; padding:16px 20px; margin:16px 0; }
    .recognition-badge { background:#FEF3C7; border:1px solid #F4A724; border-radius:8px; padding:14px 16px; margin:16px 0; text-align:center; }
    .recognition-amount { color:#92400E; font-size:28px; font-weight:700; }
    .recognition-label { color:#78350F; font-size:13px; }
    .success-banner { background:#ECFDF5; border:1px solid #10B981; border-radius:8px; padding:14px 16px; margin:16px 0; text-align:center; color:#065F46; font-weight:600; font-size:14px; }
    .ai-banner { background:#EDE9FE; border:1px solid #7C3AED; border-radius:8px; padding:14px 16px; margin:16px 0; color:#4C1D95; font-weight:600; font-size:14px; }
    .urgent-banner { background:#FFFBEB; border:1px solid #F59E0B; border-radius:8px; padding:14px 16px; margin:16px 0; color:#92400E; font-weight:600; font-size:14px; }
    .divider { border:none; border-top:1px solid #E2E8F0; margin:24px 0; }
    .meta-row { font-size:13px; color:#64748B; margin:8px 0; }
    .meta-label { font-weight:600; color:#374151; }
    h2 { color:#0F172A; font-size:20px; margin:0 0 8px; }
    p { color:#374151; font-size:15px; line-height:1.7; margin:0 0 12px; }
    .muted { color:#64748B; font-size:13px; }
    @media only screen and (max-width: 600px) {
      .body { padding:20px !important; }
      .header, .footer { padding:20px !important; }
    }
  </style>
</head>
<body>
  <div class="outer">
    <div class="wrapper">
      ${headerHtml}
      <div class="body">
        ${params.bodyHtml}
      </div>
      <div class="footer">
        <div class="footer-links">
          <a href="${platformUrl}">Platform</a>
          <a href="${platformUrl}/legal#privacy">Privacy</a>
          <a href="${platformUrl}/legal#terms">Terms</a>
          <a href="${platformUrl}/profile">Unsubscribe</a>
        </div>
        <div class="footer-copy">
          © 2026 SunMedX Colab · Krishna Digital AI · Mumbai, India<br>
          You received this because you are a member of SunMedX Colab.
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export const EMAIL_TEMPLATES: Record<EmailTemplateKey, EmailTemplateDef> = {
  colab_created: {
    key: 'colab_created',
    label: '1. Colab Published',
    category: 'Colab',
    priority: 'normal',
    sampleData: {
      ownerName: 'Dr. Priya Nair',
      colabTitle: 'Ventilator PM Checklist Automation',
      colabId: 'colab_sample_1',
      domain: 'Biomedical Maintenance',
      recognitionAmount: '15,000',
      deadline: '25 May 2026',
      tags: 'ICU · Ventilator · PM Checklist',
    },
    subject: (d) =>
      `🔬 Your Colab is Live — ${String(d.colabTitle || 'SunMedX Colab')}`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const colabId = encodeURIComponent(String(d.colabId || ''));
      const colabUrl = colabId ? `${platformUrl}/?colab=${colabId}` : platformUrl;
      const tagsList = String(d.tags || '')
        .split('·')
        .map((t) => t.trim())
        .filter(Boolean);
      const tagsHtml =
        tagsList.length > 0
          ? `<div style="margin-top:10px;">${tagsList
              .map(
                (t) =>
                  `<span style="display:inline-block;background:#E2E8F0;color:#334155;font-size:11px;font-weight:600;padding:3px 9px;border-radius:4px;margin:2px 4px 2px 0;">#${escapeHtml(t)}</span>`
              )
              .join('')}</div>`
          : '';

      return wrapEmailLayout({
        bodyHtml: `
          <p>Hi ${escapeHtml(d.ownerName || 'Specialist')},</p>
          <div class="success-banner">✅ Your Colab is now live and open for contributors!</div>
          <div class="colab-card">
            <div style="margin-bottom:8px;">
              <span style="display:inline-block;background:#CFFAFE;color:#0E7490;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;">${escapeHtml(d.domain || 'Biomedical')}</span>
            </div>
            <h2 style="margin:6px 0 10px;">${escapeHtml(d.colabTitle || 'Biomedical Colab')}</h2>
            <div class="recognition-badge" style="text-align:left;display:inline-block;padding:8px 14px;margin:6px 0 10px;">
              <span class="recognition-amount" style="font-size:20px;">⊕ ₹${escapeHtml(d.recognitionAmount || '5,000')}</span>
              <span class="recognition-label" style="margin-left:6px;">Escrowed Recognition</span>
            </div>
            <div class="meta-row"><span class="meta-label">Deadline:</span> ${escapeHtml(d.deadline || 'Flexible')}</div>
            ${tagsHtml}
          </div>
          <p>Your Colab has been published to the SunMedX biomedical network. Contributors can now browse, join, and submit hypotheses and deliverables. You will be notified as the community engages.</p>
          <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:14px 16px;margin:16px 0;font-size:13px;color:#1E3A8A;line-height:1.6;">
            <strong>💡 Tips for a great Colab:</strong><br>
            · Be specific in your acceptance criteria<br>
            · Respond to hypotheses within 24 hours<br>
            · Share your Colab link with your network
          </div>
          <a href="${colabUrl}" class="btn btn-primary">View Your Colab →</a>
          <p class="muted" style="margin-top:16px;">Share with colleagues: <a href="${colabUrl}" style="color:#0284C7;">${escapeHtml(colabUrl)}</a></p>
        `,
      });
    },
  },

  hypothesis_added: {
    key: 'hypothesis_added',
    label: '2. Hypothesis Added',
    category: 'Colab',
    priority: 'normal',
    sampleData: {
      ownerName: 'Dr. Neha Kulkarni',
      contributorName: 'Sandeep Rao',
      contributorRole: 'Respiratory BME Lead',
      colabTitle: 'ECG Calibration Drift RCA',
      colabId: 'colab_sample_2',
      hypothesisPreview:
        'Check galvanic O2 sensor reference impedance and inspect EEPROM gain table stability across thermal cycles.',
      timestamp: 'Today, 10:15 AM',
    },
    subject: (d) =>
      `💡 New Hypothesis on your Colab — ${String(d.colabTitle || 'Colab')}`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const colabId = encodeURIComponent(String(d.colabId || ''));
      const colabUrl = colabId ? `${platformUrl}/?colab=${colabId}` : platformUrl;
      const initials = getInitials(d.contributorName);

      return wrapEmailLayout({
        bodyHtml: `
          <p>Hi ${escapeHtml(d.ownerName || 'Owner')},</p>
          <p>A new hypothesis has been posted on your Colab.</p>
          <div style="display:flex;align-items:center;gap:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px 14px;margin:14px 0;">
            <div style="width:40px;height:40px;border-radius:50%;background:#06B6D4;color:#ffffff;font-weight:700;font-size:14px;line-height:40px;text-align:center;flex-shrink:0;">
              ${escapeHtml(initials)}
            </div>
            <div>
              <div style="font-weight:700;color:#0F172A;font-size:14px;">${escapeHtml(d.contributorName || 'Contributor')}</div>
              <div style="font-size:12px;color:#64748B;">${escapeHtml(d.contributorRole || 'Biomedical Specialist')} · ${escapeHtml(d.timestamp || 'Just now')}</div>
            </div>
          </div>
          <div style="background:#F1F5F9;border-left:4px solid #94A3B8;border-radius:6px;padding:14px 16px;margin:14px 0;font-style:italic;color:#1E293B;font-size:14px;line-height:1.6;">
            "${escapeHtml(String(d.hypothesisPreview || '').slice(0, 220))}..."
          </div>
          <p class="muted">On your Colab: <strong style="color:#0F172A;">${escapeHtml(d.colabTitle || 'Colab')}</strong></p>
          <p>Review this hypothesis and engage with the contributor. Early engagement encourages more contributions and leads to better deliverables.</p>
          <div style="margin-top:16px;">
            <a href="${colabUrl}" class="btn btn-primary" style="margin-right:10px;">View Hypothesis →</a>
            <a href="${colabUrl}" class="btn btn-outline">View All Hypotheses →</a>
          </div>
        `,
      });
    },
  },

  contributor_joined: {
    key: 'contributor_joined',
    label: '3. Contributor Joined',
    category: 'Colab',
    priority: 'normal',
    sampleData: {
      ownerName: 'Dr. Neha Kulkarni',
      contributorName: 'Amit Kulkarni',
      contributorRole: 'Senior Biomedical Engineer',
      institution: 'Sahyadri Multispecialty Hospital',
      colabTitle: 'OT Equipment Handover Workflow',
      colabId: 'colab_sample_3',
      contributorCount: 4,
    },
    subject: (d) =>
      `👥 ${String(d.contributorName || 'A contributor')} joined your Colab`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const colabId = encodeURIComponent(String(d.colabId || ''));
      const colabUrl = colabId ? `${platformUrl}/?colab=${colabId}` : platformUrl;
      const initials = getInitials(d.contributorName);

      return wrapEmailLayout({
        bodyHtml: `
          <p>Hi ${escapeHtml(d.ownerName || 'Owner')},</p>
          <p>A new contributor has joined your Colab.</p>
          <div style="display:flex;align-items:center;gap:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:14px;margin:14px 0;">
            <div style="width:44px;height:44px;border-radius:50%;background:#06B6D4;color:#ffffff;font-weight:700;font-size:15px;line-height:44px;text-align:center;flex-shrink:0;">
              ${escapeHtml(initials)}
            </div>
            <div>
              <div style="font-weight:700;color:#0F172A;font-size:15px;">${escapeHtml(d.contributorName || 'Specialist')}</div>
              <div style="font-size:13px;color:#475569;">${escapeHtml(d.contributorRole || 'Biomedical Professional')}</div>
              ${d.institution ? `<div style="font-size:12px;color:#64748B;">🏥 ${escapeHtml(d.institution)}</div>` : ''}
            </div>
          </div>
          <div class="colab-card">
            <div class="meta-label">Colab Workspace</div>
            <div style="font-size:16px;font-weight:700;color:#0F172A;margin-top:4px;">${escapeHtml(d.colabTitle || 'Colab Challenge')}</div>
          </div>
          <p>Welcome ${escapeHtml(d.contributorName || 'this contributor')} to your Colab workspace. They can now post hypotheses, add insights, and submit deliverables for ⊕ Colab recognition.</p>
          <a href="${colabUrl}" class="btn btn-primary">View Colab Workspace →</a>
          <p class="muted" style="margin-top:14px;">Total contributors: <strong style="color:#0F172A;">${escapeHtml(d.contributorCount || 1)}</strong></p>
        `,
      });
    },
  },

  deliverable_submitted: {
    key: 'deliverable_submitted',
    label: '4. Deliverable Submitted (High Priority)',
    category: 'Colab',
    priority: 'high',
    sampleData: {
      ownerName: 'Dr. Neha Kulkarni',
      contributorName: 'Sandeep Rao',
      contributorRole: 'Respiratory BME Lead',
      colabTitle: 'ECG Calibration Drift RCA',
      colabId: 'colab_sample_4',
      fileName: 'ECG_Calibration_SOP_v2.pdf',
      fileType: 'PDF Protocol & Checklist',
      summary:
        'Full 12-lead drift diagnostic matrix with Fluke ProSim verification thresholds and ward sign-off sheet.',
      recognitionAmount: '12,000',
      acceptanceCriteria:
        'Verified 5-minute SOP with traceability tolerances and technician pass/fail checklist.',
      daysLeft: 3,
      timestamp: 'Today, 2:40 PM',
    },
    subject: (d) =>
      `📄 Deliverable Ready for Review — ${String(d.colabTitle || 'Colab')}`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const colabId = encodeURIComponent(String(d.colabId || ''));
      const colabUrl = colabId ? `${platformUrl}/?colab=${colabId}` : platformUrl;
      const daysLeftNum = Number(d.daysLeft);
      const showDeadlineReminder =
        !Number.isNaN(daysLeftNum) && daysLeftNum >= 0 && daysLeftNum <= 14;

      return wrapEmailLayout({
        bodyHtml: `
          <p>Hi ${escapeHtml(d.ownerName || 'Owner')},</p>
          <div class="urgent-banner">⚡ Action Required — A deliverable awaits your review</div>
          <div class="colab-card">
            <div style="font-size:15px;font-weight:700;color:#0F172A;">📎 ${escapeHtml(d.fileName || 'Deliverable Package')} <span style="font-size:12px;font-weight:500;color:#64748B;">(${escapeHtml(d.fileType || 'Document')})</span></div>
            <div class="meta-row"><span class="meta-label">Submitted by:</span> ${escapeHtml(d.contributorName || 'Contributor')} (${escapeHtml(d.contributorRole || 'Specialist')})</div>
            <div class="meta-row"><span class="meta-label">Submitted:</span> ${escapeHtml(d.timestamp || 'Just now')}</div>
            ${d.summary ? `<p style="font-size:13px;color:#334155;margin-top:8px;margin-bottom:0;">${escapeHtml(String(d.summary).slice(0, 260))}</p>` : ''}
          </div>
          <div class="recognition-badge">
            <div class="recognition-amount" style="font-size:20px;">⊕ ₹${escapeHtml(d.recognitionAmount || '5,000')} in escrow — ready to award</div>
          </div>
          <div style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;padding:12px 16px;margin:14px 0;font-size:13px;">
            <strong style="color:#0F172A;">Your acceptance criteria:</strong><br>
            <span style="color:#475569;">${escapeHtml(d.acceptanceCriteria || 'As specified in workspace')}</span>
          </div>
          <p>Review the deliverable against your acceptance criteria. If it meets your requirements, award the ⊕ Colab recognition. If revisions are needed, you can request changes.</p>
          <div>
            <a href="${colabUrl}" class="btn btn-success" style="margin-right:10px;padding:14px 28px;">✅ Review &amp; Award ⊕ Colab</a>
            <a href="${colabUrl}" class="btn btn-outline">Request Revision</a>
          </div>
          ${showDeadlineReminder ? `<p class="muted" style="margin-top:16px;">⏰ Your Colab closes in <strong style="color:#B45309;">${escapeHtml(d.daysLeft)} days</strong></p>` : ''}
        `,
      });
    },
  },

  colab_awarded: {
    key: 'colab_awarded',
    label: '5. ⊕ Colab Awarded (Winner)',
    category: 'Colab',
    priority: 'high',
    sampleData: {
      contributorName: 'Sandeep Rao',
      colabTitle: 'ECG Calibration Drift RCA',
      colabId: 'colab_sample_5',
      recognitionAmount: '12,000',
      payoutAmount: '9,960',
      ownerName: 'Dr. Neha Kulkarni',
      ownerRole: 'Hospital Ops Director',
      awardDate: '12 May 2026',
      reputationScore: 1085,
    },
    subject: (d) =>
      `🏆 ⊕ Colab Awarded! ₹${String(d.recognitionAmount || d.amount || '5,000')} Recognition Earned`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const colabId = encodeURIComponent(String(d.colabId || ''));
      const colabUrl = colabId ? `${platformUrl}/?colab=${colabId}` : platformUrl;
      const profileUrl = `${platformUrl}/profile`;

      return wrapEmailLayout({
        headerOverrideHtml: `
          <div style="background:linear-gradient(135deg, #0F172A 0%, #064E3B 100%);padding:30px 32px;text-align:center;">
            <div style="font-size:36px;color:#F4A724;font-weight:800;line-height:1;">⊕</div>
            <div style="color:#F4A724;font-size:13px;font-weight:800;letter-spacing:2.5px;text-transform:uppercase;margin-top:8px;">COLAB AWARDED</div>
            <div style="color:#E2E8F0;font-size:12px;margin-top:4px;">SunMedX Colab · Clinical &amp; Biomedical Recognition</div>
          </div>
        `,
        bodyHtml: `
          <h2>Congratulations, ${escapeHtml(d.contributorName || 'Specialist')}! 🎉</h2>
          <div class="success-banner" style="font-size:15px;">Your solution has been accepted by ${escapeHtml(d.ownerName || 'the Colab Owner')}</div>
          <div class="recognition-badge" style="padding:20px;border:2px solid #F4A724;">
            <div class="recognition-label" style="font-weight:700;text-transform:uppercase;letter-spacing:0.8px;">⊕ Colab Recognition Awarded</div>
            <div class="recognition-amount" style="margin:6px 0;">₹${escapeHtml(d.recognitionAmount || d.amount || '5,000')}</div>
            <div class="recognition-label">Direct solution award (83% of posted recognition)</div>
            <hr style="border:none;border-top:1px solid #FDE68A;margin:14px 0;">
            <div style="text-align:left;font-size:13px;color:#78350F;line-height:1.7;">
              <strong>Colab:</strong> ${escapeHtml(d.colabTitle || 'Biomedical Colab')}<br>
              <strong>Awarded by:</strong> ${escapeHtml(d.ownerName || 'Owner')} · ${escapeHtml(d.ownerRole || 'Problem Owner')}<br>
              <strong>Date:</strong> ${escapeHtml(d.awardDate || formatDateIN(new Date()))}
            </div>
          </div>
          <div style="background:#ECFDF5;border-left:4px solid #10B981;border-radius:8px;padding:14px 16px;margin:14px 0;font-size:14px;color:#065F46;">
            💰 Your payout of <strong>₹${escapeHtml(d.payoutAmount || d.recognitionAmount || '4,150')}</strong> will be processed within 7 working days to your registered bank account.
          </div>
          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px 16px;margin:12px 0;font-size:14px;color:#0F172A;">
            ⭐ Your reputation score has increased! <strong>New score: ${escapeHtml(d.reputationScore || '—')}</strong>
          </div>
          <p class="muted">📜 Your ⊕ Colab achievement certificate is being generated. Share it on LinkedIn to showcase your expertise!</p>
          <div>
            <a href="${colabUrl}" class="btn btn-gold" style="margin-right:10px;">View Your ⊕ Colab</a>
            <a href="${profileUrl}" class="btn btn-outline" style="border-color:#F4A724;color:#92400E !important;">Download Certificate</a>
          </div>
          <p class="muted" style="margin-top:20px;">Keep solving. Keep growing. The biomedical community needs your expertise. 🔬</p>
        `,
      });
    },
  },

  colab_not_won: {
    key: 'colab_not_won',
    label: '6. Colab Closed (Encouragement)',
    category: 'Colab',
    priority: 'normal',
    sampleData: {
      contributorName: 'Dr. Arjun Verma',
      colabTitle: 'ECG Calibration Drift RCA',
      colabId: 'colab_sample_6',
      domain: 'Device Calibration',
      suggested1Title: 'Infusion Pump Occlusion Sensor Test Protocol',
      suggested2Title: 'Multi-Parameter Monitor NIBP Leak SOP',
      suggested3Title: 'Defibrillator Biphasic Energy Drift Audit',
    },
    subject: (d) =>
      `Your Colab submission — ${String(d.colabTitle || 'SunMedX Colab')}`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const s1 = String(
        d.suggested1Title || `Open ${String(d.domain || 'Biomedical')} Diagnostic Audit`
      );
      const s2 = String(
        d.suggested2Title || `Standard Operating Procedure (${String(d.domain || 'Clinical')})`
      );
      const s3 = String(
        d.suggested3Title || `Calibration & Preventive Maintenance Challenge`
      );

      return wrapEmailLayout({
        bodyHtml: `
          <p>Hi ${escapeHtml(d.contributorName || 'Specialist')},</p>
          <p>Thank you for your contribution to <strong>"${escapeHtml(d.colabTitle || 'this Colab')}"</strong>. The Colab owner has selected another solution for this challenge.</p>
          <div class="colab-card">
            Your hypothesis/insight contributed to the collective knowledge of the biomedical community. Every contribution makes the platform stronger.
          </div>
          <p>⭐ Your reputation score has been updated for your participation.</p>
          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:14px 16px;margin:16px 0;">
            <div style="font-weight:700;color:#0F172A;font-size:14px;margin-bottom:8px;">🔍 Explore more open Colabs matching your expertise (${escapeHtml(d.domain || 'Biomedical')}):</div>
            <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.8;color:#0284C7;">
              <li><a href="${platformUrl}" style="color:#0284C7;text-decoration:none;">${escapeHtml(s1)}</a></li>
              <li><a href="${platformUrl}" style="color:#0284C7;text-decoration:none;">${escapeHtml(s2)}</a></li>
              <li><a href="${platformUrl}" style="color:#0284C7;text-decoration:none;">${escapeHtml(s3)}</a></li>
            </ul>
          </div>
          <a href="${platformUrl}" class="btn btn-primary">Find Your Next Colab →</a>
          <p class="muted" style="margin-top:18px;">The best biomedical engineers learn from every challenge. Your next ⊕ Colab win is waiting. 🔬</p>
        `,
      });
    },
  },

  payout_processed: {
    key: 'payout_processed',
    label: '7. Payout Processed',
    category: 'Colab',
    priority: 'normal',
    sampleData: {
      contributorName: 'Sandeep Rao',
      amount: '9,960',
      bankName: 'UPI / HDFC Bank',
      utrNumber: 'SMX48291038',
      processedDate: '14 May 2026',
      totalEarned: '24,900',
      totalWithdrawn: '24,900',
      availableBalance: '0',
    },
    subject: (d) =>
      `💰 ₹${String(d.amount || '0')} Payout Processed — SunMedX Colab`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      return wrapEmailLayout({
        bodyHtml: `
          <p>Hi ${escapeHtml(d.contributorName || d.userName || 'Specialist')},</p>
          <div class="success-banner">Your payout has been processed!</div>
          <div style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;padding:18px;margin:16px 0;">
            <div style="font-size:12px;text-transform:uppercase;color:#64748B;font-weight:700;">Payout Amount</div>
            <div style="font-size:28px;font-weight:800;color:#059669;margin:4px 0 12px;">₹${escapeHtml(d.amount || '0')}</div>
            <table style="width:100%;border-collapse:collapse;font-size:13px;color:#334155;">
              <tr><td style="padding:5px 0;color:#64748B;">Bank / UPI:</td><td style="padding:5px 0;font-weight:600;text-align:right;">${escapeHtml(d.bankName || 'Registered Bank / UPI')}</td></tr>
              <tr><td style="padding:5px 0;color:#64748B;">UTR Reference:</td><td style="padding:5px 0;font-weight:600;text-align:right;font-family:monospace;">${escapeHtml(d.utrNumber || d.utr || 'Processed')}</td></tr>
              <tr><td style="padding:5px 0;color:#64748B;">Date:</td><td style="padding:5px 0;font-weight:600;text-align:right;">${escapeHtml(d.processedDate || formatDateIN(new Date()))}</td></tr>
              <tr><td style="padding:5px 0;color:#64748B;">Status:</td><td style="padding:5px 0;font-weight:700;color:#059669;text-align:right;">Processed ✅</td></tr>
            </table>
          </div>
          <p class="muted">Please allow 1–3 business days for the amount to reflect in your account depending on your bank.</p>
          <div style="background:#F1F5F9;border-radius:8px;padding:14px 16px;margin:14px 0;font-size:13px;color:#334155;">
            <strong>Wallet Summary</strong><br>
            Total earned: ₹${escapeHtml(d.totalEarned || d.amount || '0')} · Total withdrawn: ₹${escapeHtml(d.totalWithdrawn || d.amount || '0')} · Available balance: ₹${escapeHtml(d.availableBalance || '0')}
          </div>
          <a href="${platformUrl}/profile" class="btn btn-success">View Wallet →</a>
        `,
      });
    },
  },

  ai_solve_complete: {
    key: 'ai_solve_complete',
    label: '8. AI Analysis Ready',
    category: 'Colab',
    priority: 'normal',
    sampleData: {
      userName: 'Dr. Priya Nair',
      aiEngine: 'Gemini',
      aiEngineName: 'Gemini 4 Hydrogen',
      colabTitle: 'Ventilator PM Checklist Automation',
      colabId: 'colab_sample_8',
      outputType: 'Full Solution',
      depth: 'deep',
      timestamp: 'Today, 11:20 AM',
    },
    subject: (d) =>
      `✨ AI Analysis Ready — ${String(d.colabTitle || 'SunMedX Colab')}`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const colabId = encodeURIComponent(String(d.colabId || ''));
      const colabUrl = colabId ? `${platformUrl}/?colab=${colabId}` : platformUrl;

      return wrapEmailLayout({
        bodyHtml: `
          <p>Hi ${escapeHtml(d.userName || 'Specialist')},</p>
          <div class="ai-banner">✨ ${escapeHtml(d.aiEngineName || d.aiEngine || 'SunMedX AI')} has completed the analysis</div>
          <div class="colab-card" style="border-left-color:#7C3AED;">
            <div class="meta-row"><span class="meta-label">Engine:</span> ${escapeHtml(d.aiEngine || 'AI')} (${escapeHtml(d.aiEngineName || 'Clinical Model')})</div>
            <div class="meta-row"><span class="meta-label">Colab:</span> ${escapeHtml(d.colabTitle || 'Colab Workspace')}</div>
            <div class="meta-row"><span class="meta-label">Output type:</span> ${escapeHtml(d.outputType || 'Hypothesis')}</div>
            <div class="meta-row"><span class="meta-label">Depth:</span> ${escapeHtml(d.depth || 'Standard')}</div>
            <div class="meta-row"><span class="meta-label">Generated:</span> ${escapeHtml(d.timestamp || 'Just now')}</div>
          </div>
          <p>Your AI-generated ${escapeHtml(d.outputType || 'analysis')} is now posted in the Colab workspace under Hypotheses. Review it, build on it, or use it as a starting point for your solution.</p>
          <div class="urgent-banner" style="font-weight:500;font-size:13px;text-align:left;">
            ⚠️ AI-generated content should be verified against clinical standards before use in a healthcare setting.
          </div>
          <a href="${colabUrl}" class="btn btn-violet">View AI Analysis →</a>
        `,
      });
    },
  },

  academy_enrolled: {
    key: 'academy_enrolled',
    label: '9. Academy Enrolled',
    category: 'Academy',
    priority: 'normal',
    sampleData: {
      studentName: 'Dr. Priya Nair',
      courseName: 'Ventilator Preventive Maintenance Mastery',
      courseId: 'course_sample_9',
      instructorName: 'Dr. Rajeshwar Rao, M.Tech BME',
      moduleCount: 6,
      duration: '4.5 hours',
      difficulty: 'Intermediate',
      fromColab: 'Ventilator PM Checklist Automation',
      firstModuleTitle: 'Pneumatic Circuit Safety & Leak Check',
      firstModuleDuration: '14 mins',
    },
    subject: (d) =>
      `🎓 Enrolled! Welcome to ${String(d.courseName || 'SunMedX Academy')}`,
    html: (d) => {
      const academyUrl = BREVO_PUBLIC_CONFIG.academyUrl;
      const fromColabHtml = d.fromColab
        ? `<div style="margin-top:8px;"><span style="display:inline-block;background:#FEF3C7;color:#92400E;border:1px solid #F4A724;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;">⊕ From Colab: ${escapeHtml(d.fromColab)}</span></div>`
        : '';

      return wrapEmailLayout({
        headerTheme: 'academy',
        bodyHtml: `
          <h2>Hi ${escapeHtml(d.studentName || d.userName || 'Student')}, welcome aboard! 🎓</h2>
          <div class="colab-card" style="border-left-color:#7C3AED;">
            <h2 style="margin-bottom:6px;">${escapeHtml(d.courseName || 'SunMedX Academy Course')}</h2>
            <div class="meta-row"><span class="meta-label">Instructor:</span> ${escapeHtml(d.instructorName || 'Senior BME Faculty')}</div>
            <div class="meta-row"><span class="meta-label">Curriculum:</span> ${escapeHtml(d.moduleCount || 3)} modules · Duration: ${escapeHtml(d.duration || 'Self-paced')}</div>
            <div style="margin-top:6px;">
              <span style="display:inline-block;background:#EDE9FE;color:#5B21B6;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;">${escapeHtml(d.difficulty || 'Intermediate')}</span>
            </div>
            ${fromColabHtml}
          </div>
          <div style="background:#F5F3FF;border:1px solid #DDD6FE;border-radius:8px;padding:14px 16px;margin:16px 0;">
            <div style="font-weight:700;color:#4C1D95;font-size:14px;">📚 Module 1: ${escapeHtml(d.firstModuleTitle || 'Getting Started')}</div>
            <div style="font-size:13px;color:#6D28D9;margin-top:4px;">Duration: ${escapeHtml(d.firstModuleDuration || '12 mins')} · Ready to start →</div>
          </div>
          <div style="font-size:13px;color:#334155;line-height:1.8;margin:14px 0;">
            ✓ Lifetime access to all modules<br>
            ✓ Downloadable PDF notes<br>
            ✓ Certificate on completion<br>
            ✓ Email progress reminders
          </div>
          <a href="${academyUrl}" class="btn btn-violet">Start Learning Now →</a>
          <p class="muted" style="margin-top:16px;">Already a SunMedX Colab member? Your login works on Academy too.</p>
        `,
      });
    },
  },

  certificate_ready: {
    key: 'certificate_ready',
    label: '10. Certificate Ready',
    category: 'Academy',
    priority: 'normal',
    sampleData: {
      studentName: 'Dr. Priya Nair',
      courseName: 'Ventilator Preventive Maintenance Mastery',
      completionDate: '15 May 2026',
      certificateId: 'SMX-CERT-2026-8412',
    },
    subject: (d) =>
      `🏆 Your Certificate is Ready — ${String(d.courseName || 'SunMedX Academy')}`,
    html: (d) => {
      const academyUrl = BREVO_PUBLIC_CONFIG.academyUrl;
      const courseName = String(d.courseName || 'SunMedX Academy Course');
      const shareText = `Excited to share that I've completed '${courseName}' on SunMedX Academy — India's biomedical knowledge platform. 🎓🔬 #BiomedicalEngineering #SunMedX`;
      const linkedInUrl = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(shareText)}`;

      return wrapEmailLayout({
        headerOverrideHtml: `
          <div style="background:linear-gradient(135deg, #4C1D95 0%, #0F172A 100%);padding:28px 32px;text-align:center;">
            <div style="color:#DDD6FE;font-size:12px;font-weight:800;letter-spacing:2.5px;text-transform:uppercase;">CERTIFICATE OF COMPLETION</div>
            <div style="color:#ffffff;font-size:20px;font-weight:700;margin-top:6px;">🎓 SunMedX Academy</div>
          </div>
        `,
        bodyHtml: `
          <div style="border:2px double #7C3AED;background:#FAFAFF;border-radius:10px;padding:24px 20px;text-align:center;margin:8px 0 20px;">
            <div style="font-size:12px;color:#64748B;text-transform:uppercase;letter-spacing:1.2px;">This certifies that</div>
            <div style="font-size:24px;font-weight:800;color:#0F172A;margin:10px 0;">${escapeHtml(d.studentName || d.userName || 'Graduate')}</div>
            <div style="font-size:13px;color:#475569;">has successfully completed</div>
            <div style="font-size:17px;font-weight:700;color:#5B21B6;margin:8px 0;">${escapeHtml(courseName)}</div>
            <div style="font-size:12px;color:#64748B;margin-top:10px;">SunMedX Academy · ${escapeHtml(d.completionDate || formatDateIN(new Date()))}</div>
            <div style="font-size:11px;font-family:monospace;color:#6D28D9;margin-top:6px;">Certificate ID: ${escapeHtml(d.certificateId || 'SMX-CERT')}</div>
          </div>
          <p>Congratulations on completing <strong>${escapeHtml(courseName)}</strong>! Your certificate is ready to download and share.</p>
          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px 16px;margin:14px 0;font-size:13px;">
            <strong style="color:#0F172A;">Share your achievement:</strong><br>
            <span style="color:#475569;font-style:italic;">"${escapeHtml(shareText)}"</span>
          </div>
          <div>
            <a href="${academyUrl}" class="btn btn-violet" style="margin-right:10px;">Download Certificate</a>
            <a href="${linkedInUrl}" class="btn" style="background:#0A66C2;color:#ffffff !important;">Share on LinkedIn →</a>
          </div>
        `,
      });
    },
  },

  superadmin_digest: {
    key: 'superadmin_digest',
    label: '11. Super Admin Daily Digest',
    category: 'Admin',
    priority: 'normal',
    sampleData: {
      date: '16 May 2026',
      newUsers: 14,
      newColabs: 4,
      awarded: 2,
      totalRecognition: '₹27,000',
      enrollments: 19,
      emailsSent: 68,
      revenue: '₹3,240',
      pendingPayouts: 1,
      disputes: 0,
      failedEmails: 0,
    },
    subject: (d) =>
      `🛡️ SunMedX Daily Digest — ${String(d.date || formatDateIN(new Date()))}`,
    html: (d) => {
      const platformUrl = resolvePlatformOrigin();
      const pendingPayouts = Number(d.pendingPayouts ?? 0);
      const disputes = Number(d.disputes ?? 0);
      const failedEmails = Number(d.failedEmails ?? 0);
      const hasAlerts = pendingPayouts > 0 || disputes > 0 || failedEmails > 0;
      const highlightHtml = d.colabTitle
        ? `<div class="success-banner" style="text-align:left;">
             <strong>${escapeHtml(d.alertType || '⊕ Colab Awarded')}</strong>: ${escapeHtml(d.colabTitle)} · Winner: ${escapeHtml(d.winner || 'Contributor')} · Amount: ${escapeHtml(d.amount || '—')}
           </div>`
        : '';

      return wrapEmailLayout({
        bodyHtml: `
          <h2>Good morning, Super Duper Admin! ☀️</h2>
          <p class="muted">Platform operations summary for ${escapeHtml(d.date || formatDateIN(new Date()))}</p>
          ${highlightHtml}
          <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;border:1px solid #E2E8F0;border-radius:8px;">
            <tr style="background:#F8FAFC;"><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#475569;">New users</td><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:700;text-align:right;color:#0F172A;">${escapeHtml(d.newUsers ?? 0)}</td></tr>
            <tr><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#475569;">New Colabs</td><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:700;text-align:right;color:#0F172A;">${escapeHtml(d.newColabs ?? 0)}</td></tr>
            <tr style="background:#F8FAFC;"><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#475569;">⊕ Colabs awarded</td><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:700;text-align:right;color:#059669;">${escapeHtml(d.awarded ?? 0)}</td></tr>
            <tr><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#475569;">Recognition awarded</td><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:700;text-align:right;color:#B45309;">${escapeHtml(d.totalRecognition ?? '₹0')}</td></tr>
            <tr style="background:#F8FAFC;"><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#475569;">Academy enrollments</td><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:700;text-align:right;color:#6D28D9;">${escapeHtml(d.enrollments ?? 0)}</td></tr>
            <tr><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#475569;">Emails sent</td><td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:700;text-align:right;color:#0284C7;">${escapeHtml(d.emailsSent ?? 0)}</td></tr>
            <tr style="background:#F8FAFC;"><td style="padding:10px 14px;color:#475569;">Platform revenue</td><td style="padding:10px 14px;font-weight:700;text-align:right;color:#059669;">${escapeHtml(d.revenue ?? '₹0')}</td></tr>
          </table>
          ${
            hasAlerts
              ? `<div class="urgent-banner" style="text-align:left;font-weight:500;">
                   <strong>Operational Attention Needed:</strong><br>
                   Pending payouts: <strong>${escapeHtml(pendingPayouts)}</strong> · Disputed Colabs: <strong>${escapeHtml(disputes)}</strong> · Failed emails: <strong>${escapeHtml(failedEmails)}</strong>
                 </div>`
              : `<div class="success-banner" style="font-size:13px;">✅ Zero pending disputes or failed deliveries. All systems healthy.</div>`
          }
          <p class="muted" style="margin-top:16px;">
            <a href="${platformUrl}" style="color:#0284C7;text-decoration:none;">Admin Console</a> ·
            <a href="${platformUrl}" style="color:#0284C7;text-decoration:none;">User Management</a> ·
            <a href="${platformUrl}" style="color:#0284C7;text-decoration:none;">Payments</a> ·
            <a href="${platformUrl}" style="color:#0284C7;text-decoration:none;">WhatsApp</a>
          </p>
          <a href="${platformUrl}" class="btn btn-slate">Open Admin Console →</a>
        `,
      });
    },
  },
};

export function buildBroadcastEmailHtml(params: {
  subject: string;
  message: string;
  senderName?: string;
}): string {
  const platformUrl = resolvePlatformOrigin();
  const paragraphs = String(params.message || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

  return wrapEmailLayout({
    bodyHtml: `
      <h2>${escapeHtml(params.subject)}</h2>
      ${paragraphs || `<p>${escapeHtml(params.message)}</p>`}
      <hr class="divider">
      <p class="muted">Sent by ${escapeHtml(params.senderName || 'SunMedX Super Admin')} via SunMedX Colab Broadcast.</p>
      <a href="${platformUrl}" class="btn btn-primary">Open SunMedX Colab →</a>
    `,
  });
}

export async function fetchEmailServerStatus(): Promise<EmailServerStatus> {
  try {
    const res = await fetch('/api/email/status');
    if (!res.ok) {
      return {
        configured: false,
        hasApiKey: false,
        senderEmail: BREVO_PUBLIC_CONFIG.senderEmail,
        senderName: BREVO_PUBLIC_CONFIG.senderName,
        replyTo: BREVO_PUBLIC_CONFIG.replyTo,
        provider: 'brevo',
      };
    }
    return (await res.json()) as EmailServerStatus;
  } catch {
    return {
      configured: false,
      hasApiKey: false,
      senderEmail: BREVO_PUBLIC_CONFIG.senderEmail,
      senderName: BREVO_PUBLIC_CONFIG.senderName,
      replyTo: BREVO_PUBLIC_CONFIG.replyTo,
      provider: 'brevo',
    };
  }
}

export async function sendEmailViaProxy(params: {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  priority?: 'high' | 'normal';
}): Promise<{
  ok: boolean;
  messageId?: string;
  missingSecret?: boolean;
  error?: string;
}> {
  const token = await auth?.currentUser?.getIdToken().catch(() => '');
  if (!token) {
    return { ok: false, error: 'Authentication required to dispatch email.' };
  }
  try {
    const res = await fetch('/api/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      messageId?: string;
      missingSecret?: boolean;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        missingSecret: Boolean(data.missingSecret),
        error: data.error || 'Failed to send transactional email.',
      };
    }
    return { ok: true, messageId: data.messageId || 'sent' };
  } catch {
    return { ok: false, error: 'Network error reaching email server endpoint.' };
  }
}

export async function sendEmailBroadcastViaProxy(params: {
  subject: string;
  htmlContent: string;
  recipients: Array<{ email: string; name?: string }>;
}): Promise<{
  ok: boolean;
  sentCount?: number;
  failedCount?: number;
  total?: number;
  missingSecret?: boolean;
  error?: string;
}> {
  const token = await auth?.currentUser?.getIdToken().catch(() => '');
  if (!token) {
    return { ok: false, error: 'Authentication required for email broadcast.' };
  }
  try {
    const res = await fetch('/api/email/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      sentCount?: number;
      failedCount?: number;
      total?: number;
      missingSecret?: boolean;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        missingSecret: Boolean(data.missingSecret),
        error: data.error || 'Email broadcast failed.',
      };
    }
    return {
      ok: true,
      sentCount: data.sentCount ?? 0,
      failedCount: data.failedCount ?? 0,
      total: data.total ?? 0,
    };
  } catch {
    return { ok: false, error: 'Network error reaching email broadcast endpoint.' };
  }
}
