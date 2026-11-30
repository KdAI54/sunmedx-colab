import { auth } from './firebase';
import type { WhatsAppTemplateKey } from '../types/colab';

export interface WhatsAppTemplateDef {
  key: WhatsAppTemplateKey;
  label: string;
  category: 'Colab' | 'Academy' | 'Admin';
  templateName: string;
  sampleData: Record<string, string | number>;
  preview: (data: Record<string, string | number>) => string;
}

export function formatPhone(phone: string): string {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 10 || digits.length > 15) return '';
  return `+${digits}`;
}

export function isValidWhatsAppPhone(phone: string): boolean {
  return formatPhone(phone).length >= 11;
}

export const WA_TEMPLATES: Record<WhatsAppTemplateKey, WhatsAppTemplateDef> = {
  colab_created: {
    key: 'colab_created',
    label: 'Colab Published',
    category: 'Colab',
    templateName: 'sunmedx_colab_created',
    sampleData: {
      userName: 'Dr. Priya',
      colabTitle: 'Ventilator PM Checklist Automation',
      domain: 'Biomedical Maintenance',
      recognitionAmount: '15,000',
      deadline: '25 May',
    },
    preview: (d) =>
      `🔬 *SunMedX Colab*\nHi ${d.userName || 'Specialist'}! Your Colab *"${d.colabTitle || 'Colab Challenge'}"* is now live.\nDomain: ${d.domain || 'Biomedical'}\n⊕ Recognition: ₹${d.recognitionAmount || '5,000'}\nDeadline: ${d.deadline || 'TBD'}\n\nView your Colab 👉 sunmedxcolab.com`,
  },
  hypothesis_added: {
    key: 'hypothesis_added',
    label: 'New Hypothesis',
    category: 'Colab',
    templateName: 'sunmedx_hypothesis_added',
    sampleData: {
      ownerName: 'Dr. Neha',
      contributorName: 'Sandeep Rao',
      contributorRole: 'Respiratory Lead',
      colabTitle: 'ECG Calibration Drift RCA',
      hypothesisPreview: 'Check galvanic O2 reference impedance and firmware EEPROM gain tables',
    },
    preview: (d) =>
      `💡 *New Hypothesis on your Colab*\nHi ${d.ownerName || 'Owner'}!\n${d.contributorName || 'Contributor'} (${d.contributorRole || 'BME'}) posted a hypothesis on *"${d.colabTitle || 'Colab'}"*:\n\n"${String(d.hypothesisPreview || '').slice(0, 90)}..."\n\nView workspace 👉 sunmedxcolab.com`,
  },
  contributor_joined: {
    key: 'contributor_joined',
    label: 'Contributor Joined',
    category: 'Colab',
    templateName: 'sunmedx_contributor_joined',
    sampleData: {
      ownerName: 'Dr. Neha',
      contributorName: 'Amit Kulkarni',
      contributorRole: 'Biomedical Engineer',
      colabTitle: 'OT Equipment Handover Workflow',
    },
    preview: (d) =>
      `👥 *New Contributor Joined*\nHi ${d.ownerName || 'Owner'}!\n${d.contributorName || 'Engineer'} (${d.contributorRole || 'Specialist'}) joined your Colab *"${d.colabTitle || 'Colab'}"*\n\nView Colab 👉 sunmedxcolab.com`,
  },
  deliverable_submitted: {
    key: 'deliverable_submitted',
    label: 'Deliverable Submitted',
    category: 'Colab',
    templateName: 'sunmedx_deliverable_submitted',
    sampleData: {
      ownerName: 'Dr. Neha',
      contributorName: 'Sandeep Rao',
      colabTitle: 'ECG Calibration Drift RCA',
      fileType: 'PDF Audit Protocol',
      recognitionAmount: '12,000',
    },
    preview: (d) =>
      `📄 *Deliverable Submitted!*\nHi ${d.ownerName || 'Owner'}!\n${d.contributorName || 'Contributor'} submitted a deliverable for *"${d.colabTitle || 'Colab'}"*\nFile type: ${d.fileType || 'Document'}\n⊕ Recognition at stake: ₹${d.recognitionAmount || '5,000'}\n\nReview & award 👉 sunmedxcolab.com`,
  },
  colab_awarded: {
    key: 'colab_awarded',
    label: '⊕ Colab Awarded',
    category: 'Colab',
    templateName: 'sunmedx_colab_awarded',
    sampleData: {
      contributorName: 'Sandeep Rao',
      colabTitle: 'ECG Calibration Drift RCA',
      recognitionAmount: '12,000',
      ownerName: 'Dr. Neha Kulkarni',
    },
    preview: (d) =>
      `🏆 *⊕ Colab Awarded!*\nCongratulations ${d.contributorName || 'Contributor'}!\nYour solution for *"${d.colabTitle || 'Colab'}"* has been accepted by ${d.ownerName || 'Owner'}.\n\n💰 ⊕ Recognition: ₹${d.recognitionAmount || '5,000'}\n\nCheck your wallet 👉 sunmedxcolab.com/profile`,
  },
  payout_processed: {
    key: 'payout_processed',
    label: 'Recognition Payout Processed',
    category: 'Colab',
    templateName: 'sunmedx_payout_processed',
    sampleData: {
      userName: 'Sandeep Rao',
      amount: '9,960',
      bankName: 'UPI / NEFT',
      utr: 'SMX48291038',
    },
    preview: (d) =>
      `💰 *Recognition Payout Processed*\nHi ${d.userName || 'Specialist'}!\n₹${d.amount || '0'} has been transferred to your ${d.bankName || 'registered'} account.\nRef: ${d.utr || 'Processed'}\n\nView wallet 👉 sunmedxcolab.com/profile`,
  },
  ai_solve_complete: {
    key: 'ai_solve_complete',
    label: 'AI Analysis Ready',
    category: 'Colab',
    templateName: 'sunmedx_ai_solve_complete',
    sampleData: {
      userName: 'Dr. Priya',
      aiEngine: 'Gemini 4 Hydrogen',
      colabTitle: 'Ventilator Flow Sensor Drift',
      outputType: 'Diagnostic Protocol',
    },
    preview: (d) =>
      `✨ *AI Analysis Ready*\nHi ${d.userName || 'Specialist'}!\n${d.aiEngine || 'SunMedX AI'} has generated a ${d.outputType || 'solution'} for *"${d.colabTitle || 'Colab'}"*\n\nView AI analysis 👉 sunmedxcolab.com`,
  },
  academy_enrolled: {
    key: 'academy_enrolled',
    label: 'Academy Enrollment',
    category: 'Academy',
    templateName: 'sunmedx_academy_enrolled',
    sampleData: {
      userName: 'Dr. Priya',
      courseName: 'Ventilator Preventive Maintenance Mastery',
      moduleCount: '4',
      duration: '52 mins',
      instructorName: 'Dr. Priya Krishnan',
    },
    preview: (d) =>
      `🎓 *Enrolled in SunMedX Academy!*\nHi ${d.userName || 'Learner'}!\nYou are enrolled in *"${d.courseName || 'Course'}"*\n📚 ${d.moduleCount || 4} modules · ⏱ ${d.duration || '45 mins'}\n👨‍🏫 Instructor: ${d.instructorName || 'SunMedX Faculty'}\n\nStart learning 👉 sunmedxcolab.com/?view=academy`,
  },
  course_module_reminder: {
    key: 'course_module_reminder',
    label: 'Module Progress Reminder',
    category: 'Academy',
    templateName: 'sunmedx_module_reminder',
    sampleData: {
      userName: 'Dr. Priya',
      courseName: 'NABH Biomedical Audit Preparation',
      completedModules: '3',
      totalModules: '8',
      nextModuleTitle: 'Breakdown Escalation & MTTR',
    },
    preview: (d) =>
      `📚 *Continue Learning*\nHi ${d.userName || 'Learner'}!\nYou have completed ${d.completedModules || 1}/${d.totalModules || 4} modules in *"${d.courseName || 'Course'}"*\n\nNext up: *${d.nextModuleTitle || 'Next Module'}*\n\nContinue 👉 sunmedxcolab.com/?view=academy`,
  },
  certificate_ready: {
    key: 'certificate_ready',
    label: 'Certificate Issued',
    category: 'Academy',
    templateName: 'sunmedx_certificate_ready',
    sampleData: {
      userName: 'Dr. Priya',
      courseName: 'Ventilator Preventive Maintenance Mastery',
      certificateId: 'SMXA-2026-8419',
    },
    preview: (d) =>
      `🏆 *Certificate Ready!*\nCongratulations ${d.userName || 'Learner'}!\nYou have completed *"${d.courseName || 'Course'}"*\nYour certificate is ready to download.\nCertificate ID: ${d.certificateId || 'SMXA-CERT'}\n\nDownload & share 👉 sunmedxcolab.com/?view=academy`,
  },
  new_course_alert: {
    key: 'new_course_alert',
    label: 'New Course Alert',
    category: 'Academy',
    templateName: 'sunmedx_new_course',
    sampleData: {
      userName: 'Dr. Priya',
      courseName: 'AI-Based Fault Prediction for Medical Devices',
      domain: 'AI in Health',
      price: 799,
      instructorName: 'Devansh Raj',
    },
    preview: (d) =>
      `🆕 *New Course on SunMedX Academy*\nHi ${d.userName || 'Learner'}!\nNew course in *${d.domain || 'Biomedical'}*:\n\n📖 *"${d.courseName || 'Course'}"*\n👨‍🏫 ${d.instructorName || 'SunMedX Faculty'}\n💰 ${Number(d.price) === 0 ? 'FREE' : `₹${d.price || 499}`}\n\nEnroll now 👉 sunmedxcolab.com/?view=academy`,
  },
  superadmin_alert: {
    key: 'superadmin_alert',
    label: 'System / Admin Alert',
    category: 'Admin',
    templateName: 'sunmedx_admin_alert',
    sampleData: {
      alertType: '⊕ Colab Awarded',
      details: '₹15,000 awarded for Ventilator PM Automation',
      timestamp: 'Today, 10:45 AM',
    },
    preview: (d) =>
      `🛡️ *SunMedX Alert*\nType: ${d.alertType || 'Update'}\nDetails: ${d.details || ''}\nTime: ${d.timestamp || 'Just now'}\n\nOpen SunMedX 👉 sunmedxcolab.com`,
  },
};

export interface WhatsAppServerStatus {
  configured: boolean;
  hasApiKey: boolean;
  hasSender: boolean;
  provider: 'brevo';
}

export async function fetchWhatsAppStatus(): Promise<WhatsAppServerStatus> {
  try {
    const res = await fetch('/api/whatsapp/status', { cache: 'no-store' });
    if (!res.ok) {
      return {
        configured: false,
        hasApiKey: false,
        hasSender: false,
        provider: 'brevo',
      };
    }
    return (await res.json()) as WhatsAppServerStatus;
  } catch {
    return {
      configured: false,
      hasApiKey: false,
      hasSender: false,
      provider: 'brevo',
    };
  }
}

async function getAuthBearer(): Promise<string | null> {
  try {
    const token = await auth?.currentUser?.getIdToken();
    return token ? `Bearer ${token}` : null;
  } catch {
    return null;
  }
}

export async function sendWhatsAppViaProxy(params: {
  phoneNumber: string;
  text: string;
}): Promise<{
  ok: boolean;
  missingSecret?: boolean;
  error?: string;
}> {
  const formatted = formatPhone(params.phoneNumber);
  if (!formatted) {
    return { ok: false, error: 'Invalid phone number format.' };
  }
  const bearer = await getAuthBearer();
  if (!bearer) {
    return { ok: false, error: 'Authentication token unavailable.' };
  }
  try {
    const res = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: bearer,
      },
      body: JSON.stringify({
        phoneNumber: formatted,
        text: params.text,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      missingSecret?: boolean;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        missingSecret: data.missingSecret,
        error: data.error || 'WhatsApp delivery failed.',
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error sending WhatsApp.',
    };
  }
}

export async function sendBroadcastViaProxy(params: {
  message: string;
  recipients: string[];
}): Promise<{
  ok: boolean;
  sentCount: number;
  failedCount: number;
  total: number;
  missingSecret?: boolean;
  error?: string;
}> {
  const bearer = await getAuthBearer();
  if (!bearer) {
    return {
      ok: false,
      sentCount: 0,
      failedCount: params.recipients.length,
      total: params.recipients.length,
      error: 'Super Admin authentication token required.',
    };
  }
  try {
    const res = await fetch('/api/whatsapp/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: bearer,
      },
      body: JSON.stringify({
        message: params.message,
        recipients: params.recipients,
      }),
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
        sentCount: 0,
        failedCount: params.recipients.length,
        total: params.recipients.length,
        missingSecret: data.missingSecret,
        error: data.error || 'Broadcast failed.',
      };
    }
    return {
      ok: true,
      sentCount: Number(data.sentCount ?? 0),
      failedCount: Number(data.failedCount ?? 0),
      total: Number(data.total ?? params.recipients.length),
    };
  } catch (err) {
    return {
      ok: false,
      sentCount: 0,
      failedCount: params.recipients.length,
      total: params.recipients.length,
      error: err instanceof Error ? err.message : 'Network error sending broadcast.',
    };
  }
}
