import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AcademyCourse,
  AcademyEnrollment,
  AcademyModule,
  Colab,
  UserProfile,
  WhatsAppBroadcast,
  WhatsAppLog,
  WhatsAppTemplateKey,
} from '../types/colab';
import { ACADEMY_DOMAINS, isSafeEmbedUrl } from '../data/academyData';
import { formatINR } from '../data/seedData';
import {
  fetchWhatsAppStatus,
  sendBroadcastViaProxy,
  WA_TEMPLATES,
  type WhatsAppServerStatus,
} from '../lib/whatsapp';
import { fetchOptedInPhonesForAdmin, logWhatsAppBroadcast } from '../lib/db';

interface AdminAcademyPanelProps {
  mode: 'academy' | 'whatsapp';
  currentUser: UserProfile;
  users: UserProfile[];
  colabs: Colab[];
  courses: AcademyCourse[];
  enrollments: AcademyEnrollment[];
  whatsappLogs: WhatsAppLog[];
  whatsappBroadcasts: WhatsAppBroadcast[];
  onSaveCourse: (
    course: Omit<AcademyCourse, 'id' | 'createdAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onUpdateColabPipeline: (
    colabId: string,
    status: NonNullable<Colab['academyPipelineStatus']>
  ) => Promise<void>;
  onToast: (msg: string) => void;
}

type AcademySubTab = 'courses' | 'pipeline' | 'students';

interface CourseFormDraft {
  id?: string;
  title: string;
  domain: string;
  description: string;
  price: number;
  isFree: boolean;
  duration: string;
  difficulty: AcademyCourse['difficulty'];
  instructorName: string;
  instructorCredential: string;
  instructorLinkedin: string;
  graphyEmbedUrl: string;
  originColabId: string;
  originColabTitle: string;
  badge: AcademyCourse['badge'];
  published: boolean;
  featured: boolean;
  enrolledCount: number;
  rating: number;
  modules: AcademyModule[];
}

function makeDefaultModules(title: string): AcademyModule[] {
  return [
    {
      id: `m_${Date.now()}_1`,
      title: `Introduction & Clinical Scope: ${title.slice(0, 40)}`,
      duration: '12 mins',
      previewAvailable: true,
      notesSummary: 'Problem framing, hospital safety context, and learning outcomes.',
      quizQuestion: 'What clinical standard governs electrical safety verification in hospital wards?',
    },
    {
      id: `m_${Date.now()}_2`,
      title: 'Root Cause Methodology & Field SOP',
      duration: '16 mins',
      previewAvailable: false,
      notesSummary: 'Step-by-step diagnostic checklist derived from verified peer colabs.',
      quizQuestion: 'Which calibration metric must be logged before signing off preventive maintenance?',
    },
    {
      id: `m_${Date.now()}_3`,
      title: 'Verification Assessment & Certification Quiz',
      duration: '10 mins',
      previewAvailable: false,
      notesSummary: 'Scenario-based validation check to unlock your SunMedX Academy Certificate.',
      quizQuestion: 'What is the primary goal before returning biomedical equipment to clinical service?',
    },
  ];
}

export function AdminAcademyPanel({
  mode,
  currentUser,
  users,
  colabs,
  courses,
  enrollments,
  whatsappLogs,
  whatsappBroadcasts,
  onSaveCourse,
  onDeleteCourse,
  onUpdateColabPipeline,
  onToast,
}: AdminAcademyPanelProps) {
  const [subTab, setSubTab] = useState<AcademySubTab>('courses');
  const [showGraphyGuide, setShowGraphyGuide] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [draft, setDraft] = useState<CourseFormDraft | null>(null);

  // Student filters
  const [studentSearch, setStudentSearch] = useState('');
  const [studentDomain, setStudentDomain] = useState('All');

  // WhatsApp states
  const [waServerStatus, setWaServerStatus] = useState<WhatsAppServerStatus>({
    configured: false,
    hasApiKey: false,
    hasSender: false,
    provider: 'brevo',
  });
  const [targetGroup, setTargetGroup] = useState<string>('all');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const [selectedTemplate, setSelectedTemplate] =
    useState<WhatsAppTemplateKey>('colab_created');

  useEffect(() => {
    let active = true;
    void fetchWhatsAppStatus().then((s) => {
      if (active) setWaServerStatus(s);
    });
    return () => {
      active = false;
    };
  }, []);

  // KPI metrics
  const academyStats = useMemo(() => {
    const totalStudents =
      enrollments.length +
      courses.reduce((s, c) => s + Number(c.enrolledCount || 0), 0);
    const totalRevenue =
      enrollments.reduce((s, e) => s + Number(e.pricePaid || 0), 0) ||
      courses.reduce(
        (s, c) => s + (c.isFree ? 0 : c.price * Math.max(0, c.enrolledCount)),
        0
      );
    const activeCourses = courses.filter((c) => c.published).length;
    const waSentCount = whatsappLogs.filter((l) => l.status === 'sent').length;
    return { totalStudents, totalRevenue, activeCourses, waSentCount };
  }, [courses, enrollments, whatsappLogs]);

  // Course-wise revenue for bar chart
  const courseRevenueBreakdown = useMemo(() => {
    const revByCourse = new Map<string, number>();
    for (const e of enrollments) {
      revByCourse.set(
        e.courseId,
        (revByCourse.get(e.courseId) ?? 0) + Number(e.pricePaid || 0)
      );
    }
    const items = courses.map((c) => {
      const actual = revByCourse.get(c.id) ?? 0;
      const estimated = c.isFree ? 0 : c.price * Math.max(0, c.enrolledCount);
      return {
        id: c.id,
        title: c.title,
        revenue: actual > 0 ? actual : estimated,
        enrolled: c.enrolledCount,
      };
    });
    items.sort((a, b) => b.revenue - a.revenue);
    return items.slice(0, 6);
  }, [courses, enrollments]);

  const maxCourseRev = useMemo(
    () => Math.max(1, ...courseRevenueBreakdown.map((x) => x.revenue)),
    [courseRevenueBreakdown]
  );

  const pipelineColabs = useMemo(() => {
    return colabs.filter(
      (c) =>
        c.status === 'Closed' ||
        c.bountyStatus === 'released' ||
        Boolean(c.academyPipelineStatus)
    );
  }, [colabs]);

  const filteredEnrollments = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return enrollments.filter((e) => {
      if (studentDomain !== 'All' && e.domain !== studentDomain) return false;
      if (!q) return true;
      return (
        e.userName.toLowerCase().includes(q) ||
        e.courseTitle.toLowerCase().includes(q) ||
        e.domain.toLowerCase().includes(q)
      );
    });
  }, [enrollments, studentSearch, studentDomain]);

  const openCreateCourse = (fromColab?: Colab) => {
    setFormError(null);
    const baseTitle = fromColab
      ? `${fromColab.title} — Field Mastery`
      : '';
    setDraft({
      title: baseTitle,
      domain: fromColab?.domain || ACADEMY_DOMAINS[0],
      description: fromColab
        ? `Practical biomedical training synthesized from the solved Colab "${fromColab.title}". ${fromColab.description.slice(0, 240)}`
        : '',
      price: 499,
      isFree: false,
      duration: '45 mins',
      difficulty: 'Intermediate',
      instructorName: fromColab?.ownerName || currentUser.name,
      instructorCredential: fromColab?.ownerRole || 'Clinical Biomedical Lead',
      instructorLinkedin: '',
      graphyEmbedUrl: '',
      originColabId: fromColab?.id || '',
      originColabTitle: fromColab?.title || '',
      badge: fromColab ? 'FEATURED' : 'NEW',
      published: true,
      featured: false,
      enrolledCount: 0,
      rating: 4.9,
      modules: makeDefaultModules(baseTitle || 'Biomedical Protocol'),
    });
    setCourseModalOpen(true);
  };

  const openEditCourse = (c: AcademyCourse) => {
    setFormError(null);
    setDraft({
      id: c.id,
      title: c.title,
      domain: c.domain,
      description: c.description,
      price: c.price,
      isFree: c.isFree,
      duration: c.duration,
      difficulty: c.difficulty,
      instructorName: c.instructorName,
      instructorCredential: c.instructorCredential,
      instructorLinkedin: c.instructorLinkedin || '',
      graphyEmbedUrl: c.graphyEmbedUrl || '',
      originColabId: c.originColabId || '',
      originColabTitle: c.originColabTitle || '',
      badge: c.badge || '',
      published: c.published,
      featured: Boolean(c.featured),
      enrolledCount: c.enrolledCount,
      rating: c.rating,
      modules:
        c.modules.length > 0 ? c.modules : makeDefaultModules(c.title),
    });
    setCourseModalOpen(true);
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.title.trim().length < 4) {
      setFormError('Course title must be at least 4 characters.');
      return;
    }
    if (draft.graphyEmbedUrl.trim() && !isSafeEmbedUrl(draft.graphyEmbedUrl.trim())) {
      setFormError('Graphy embed URL must be a valid https:// link.');
      return;
    }
    setSavingCourse(true);
    setFormError(null);
    try {
      await onSaveCourse({
        id: draft.id,
        title: draft.title.trim(),
        domain: draft.domain,
        description: draft.description.trim(),
        price: draft.isFree ? 0 : Math.max(0, Number(draft.price) || 0),
        isFree: draft.isFree || Number(draft.price) === 0,
        moduleCount: Math.max(1, draft.modules.length),
        duration: draft.duration.trim() || '45 mins',
        difficulty: draft.difficulty,
        instructorName: draft.instructorName.trim() || currentUser.name,
        instructorCredential:
          draft.instructorCredential.trim() || 'Biomedical Specialist',
        instructorLinkedin: draft.instructorLinkedin.trim() || undefined,
        graphyEmbedUrl: draft.graphyEmbedUrl.trim() || undefined,
        originColabId: draft.originColabId || undefined,
        originColabTitle: draft.originColabTitle || undefined,
        badge: draft.badge || '',
        enrolledCount: draft.enrolledCount,
        rating: draft.rating,
        published: draft.published,
        featured: draft.featured,
        modules: draft.modules,
      });
      setCourseModalOpen(false);
      setDraft(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not save Academy course.'
      );
    } finally {
      setSavingCourse(false);
    }
  };

  const exportAcademyStudentsCsv = () => {
    const header =
      'Enrollment ID,Student Name,Course,Domain,Amount Paid (INR),Method,Progress %,Status,Enrolled\n';
    const rows = filteredEnrollments
      .map(
        (e) =>
          `"${e.id}","${e.userName}","${e.courseTitle}","${e.domain}",${e.pricePaid},"${e.paymentMethod}",${e.progressPercent},"${e.status}","${e.enrolledAt}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sunmedx_academy_students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Resolve target recipients for WhatsApp broadcast
  const optedInUsers = useMemo(
    () => users.filter((u) => u.whatsappOptIn),
    [users]
  );

  const resolvedTargetUids = useMemo(() => {
    if (targetGroup === 'all') return optedInUsers.map((u) => u.uid);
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
      const studentSet = new Set(enrollments.map((e) => e.userId));
      return optedInUsers
        .filter((u) => studentSet.has(u.uid))
        .map((u) => u.uid);
    }
    if (targetGroup.startsWith('domain:')) {
      const dom = targetGroup.replace('domain:', '').toLowerCase();
      return optedInUsers
        .filter(
          (u) =>
            u.specializations.some((s) => s.toLowerCase().includes(dom)) ||
            u.title.toLowerCase().includes(dom)
        )
        .map((u) => u.uid);
    }
    return optedInUsers.map((u) => u.uid);
  }, [optedInUsers, enrollments, targetGroup]);

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMsg = broadcastMsg.trim();
    if (!cleanMsg) {
      onToast('Enter a WhatsApp broadcast message first.');
      return;
    }
    setBroadcastBusy(true);
    try {
      const phones = await fetchOptedInPhonesForAdmin(resolvedTargetUids);
      if (phones.length === 0) {
        await logWhatsAppBroadcast({
          message: cleanMsg,
          targetGroup,
          recipientCount: 0,
          sentCount: 0,
          failedCount: 0,
          senderId: currentUser.uid,
          senderName: currentUser.name,
        });
        onToast(
          'No opted-in phone numbers matched this target group. Broadcast logged.'
        );
        return;
      }

      const result = await sendBroadcastViaProxy({
        message: cleanMsg,
        recipients: phones,
      });

      await logWhatsAppBroadcast({
        message: cleanMsg,
        targetGroup,
        recipientCount: phones.length,
        sentCount: result.sentCount,
        failedCount: result.failedCount,
        senderId: currentUser.uid,
        senderName: currentUser.name,
      });

      if (result.missingSecret) {
        onToast(
          'Broadcast logged. Configure BREVO_API_KEY & BREVO_WHATSAPP_SENDER server secrets to dispatch live.'
        );
      } else if (result.ok) {
        onToast(
          `WhatsApp broadcast sent to ${result.sentCount}/${result.total} opted-in members.`
        );
        setBroadcastMsg('');
      } else {
        onToast(result.error || 'Broadcast could not be delivered.');
      }
    } finally {
      setBroadcastBusy(false);
    }
  };

  if (mode === 'whatsapp') {
    const tplDef = WA_TEMPLATES[selectedTemplate];
    return (
      <div className="space-y-6 animate-fade-in">
        {/* Brevo Server Integration Banner */}
        <div
          className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            waServerStatus.configured
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
          }`}
        >
          <div className="flex items-center gap-3">
            <MessageSquare
              className={`w-5 h-5 ${
                waServerStatus.configured
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-[#F4A724]'
              }`}
            />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Brevo WhatsApp Cloud Relay ·{' '}
                {waServerStatus.configured ? 'Connected & Ready' : 'Server Secrets Required'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {waServerStatus.configured
                  ? 'BREVO_API_KEY and BREVO_WHATSAPP_SENDER are active in the server runtime.'
                  : 'Set BREVO_API_KEY and BREVO_WHATSAPP_SENDER in Cloudflare Worker Secrets (never in frontend code).'}
              </p>
            </div>
          </div>
          <span className="text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
            {optedInUsers.length} opted-in users
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Broadcast Composer */}
          <form
            onSubmit={(e) => void handleSendBroadcast(e)}
            className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                WhatsApp Broadcast Composer
              </h3>
              <span className="text-xs font-mono-tabular text-slate-500">
                {resolvedTargetUids.length} recipients
              </span>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="wa-target-group"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Target Audience
              </label>
              <select
                id="wa-target-group"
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
              <div className="flex items-center justify-between">
                <label
                  htmlFor="wa-broadcast-msg"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Broadcast Message
                </label>
                <span
                  className={`text-[11px] font-mono-tabular font-semibold ${
                    broadcastMsg.length > 160
                      ? 'text-amber-600 dark:text-[#F4A724]'
                      : 'text-slate-500'
                  }`}
                >
                  {broadcastMsg.length} / 160 chars
                </span>
              </div>
              <textarea
                id="wa-broadcast-msg"
                rows={4}
                maxLength={500}
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="🔬 SunMedX Update: New Ventilator PM Certification course is now live on Academy. Enroll free with your Colab profile!"
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Respects explicit WhatsApp opt-in &amp; E.164 formatting.
              </p>
              <button
                type="submit"
                disabled={broadcastBusy}
                className="h-10 px-4 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {broadcastBusy ? 'Dispatching...' : 'Send WhatsApp Broadcast'}
                </span>
              </button>
            </div>
          </form>

          {/* Template Live Previewer */}
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                WhatsApp Template Previewer (12)
              </h3>
              <select
                value={selectedTemplate}
                onChange={(e) =>
                  setSelectedTemplate(e.target.value as WhatsAppTemplateKey)
                }
                aria-label="Select WhatsApp template"
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
              >
                {Object.values(WA_TEMPLATES).map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    [{tpl.category}] {tpl.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-[#E7F8EE] dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-emerald-800 dark:text-emerald-300 font-mono">
                <span>{tplDef.templateName}</span>
                <span>{tplDef.category}</span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                {tplDef.preview(tplDef.sampleData)}
              </pre>
            </div>
          </div>
        </div>

        {/* Broadcast History */}
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Broadcast History ({whatsappBroadcasts.length})
            </h3>
          </div>
          {whatsappBroadcasts.length === 0 ? (
            <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
              No WhatsApp broadcasts sent yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                    <th className="py-2.5 px-4 font-semibold">Message</th>
                    <th className="py-2.5 px-4 font-semibold">Audience</th>
                    <th className="py-2.5 px-4 font-semibold">Delivered</th>
                    <th className="py-2.5 px-4 font-semibold">Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {whatsappBroadcasts.slice(0, 10).map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 px-4 max-w-md truncate text-slate-800 dark:text-slate-200">
                        {b.message}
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

        {/* Event Alert Logs */}
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Automated Event Alert Logs ({whatsappLogs.length})
            </h3>
          </div>
          {whatsappLogs.length === 0 ? (
            <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
              WhatsApp activity alerts will appear here as Colabs &amp; Academy enrollments occur.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                    <th className="py-2.5 px-4 font-semibold">Template</th>
                    <th className="py-2.5 px-4 font-semibold">Recipient / Actor</th>
                    <th className="py-2.5 px-4 font-semibold">Preview</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                    <th className="py-2.5 px-4 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {whatsappLogs.slice(0, 20).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#7C3AED] dark:text-[#C4B5FD]">
                        {log.template}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                        {log.userName || log.userId || log.actorId}
                      </td>
                      <td className="py-2.5 px-4 max-w-sm truncate text-xs text-slate-600 dark:text-slate-400">
                        {log.preview}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            log.status === 'sent'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : log.status === 'failed'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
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

  // ==================== ACADEMY CONTROL CENTER ====================
  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Students Enrolled
          </p>
          <p className="mt-1 text-2xl font-mono-tabular font-bold text-[#7C3AED] dark:text-[#C4B5FD]">
            {academyStats.totalStudents}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Academy Revenue
          </p>
          <p className="mt-1 text-2xl font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
            {formatINR(academyStats.totalRevenue)}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Published Courses
          </p>
          <p className="mt-1 text-2xl font-mono-tabular font-bold text-slate-900 dark:text-white">
            {academyStats.activeCourses}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            WhatsApp Alerts Sent
          </p>
          <p className="mt-1 text-2xl font-mono-tabular font-bold text-[#0891B2] dark:text-[#06B6D4]">
            {academyStats.waSentCount}
          </p>
        </div>
      </div>

      {/* Sub-tabs & Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {(
            [
              { id: 'courses', label: 'Course Management' },
              { id: 'pipeline', label: `Colab → Academy Pipeline (${pipelineColabs.length})` },
              { id: 'students', label: 'Students & Revenue' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                subTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-[#7C3AED] dark:text-[#C4B5FD] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGraphyGuide((s) => !s)}
            className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#7C3AED]" />
            <span>Graphy Guide</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateCourse()}
            className="h-9 px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Course</span>
          </button>
        </div>
      </div>

      {/* Collapsible Graphy Integration Guide */}
      {showGraphyGuide && (
        <div className="rounded-xl bg-[#EDE9FE]/50 dark:bg-[#7C3AED]/15 border border-[#7C3AED]/30 p-5 space-y-2 text-xs text-slate-700 dark:text-slate-200">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-bold text-[#7C3AED] dark:text-[#C4B5FD]">
              Silent White-Labeled Graphy Embed Guide (5 Steps)
            </h4>
            <button
              type="button"
              onClick={() => setShowGraphyGuide(false)}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ol className="list-decimal list-inside space-y-1">
            <li>Create your course &amp; video modules inside your Graphy dashboard.</li>
            <li>Set Graphy course enrollment visibility to Unlisted / Embed-Ready.</li>
            <li>Copy the HTTPS Course Embed / Player URL from Graphy.</li>
            <li>Paste the URL into the Course Form above (stored in <code>graphyEmbedUrl</code>).</li>
            <li>Learners stream lessons seamlessly inside SunMedX Academy with zero external branding.</li>
          </ol>
        </div>
      )}

      {/* SUBTAB: COURSE MANAGEMENT */}
      {subTab === 'courses' && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Domain</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-4 font-semibold">Enrolled</th>
                  <th className="py-3 px-4 font-semibold">Graphy</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {courses.map((course) => (
                  <tr
                    key={course.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {course.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {course.instructorName} · {course.moduleCount} modules
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {course.domain}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {course.isFree || course.price === 0
                        ? 'FREE'
                        : formatINR(course.price)}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs">
                      {course.enrolledCount}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {course.graphyEmbedUrl ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          Linked ✓
                        </span>
                      ) : (
                        <span className="text-slate-400">Native</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          void onSaveCourse({
                            ...course,
                            published: !course.published,
                          })
                        }
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-md cursor-pointer ${
                          course.published
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {course.published ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          void onSaveCourse({
                            ...course,
                            featured: !course.featured,
                          })
                        }
                        title="Toggle Featured"
                        className={`p-1.5 rounded-md border cursor-pointer ${
                          course.featured
                            ? 'border-amber-400 text-[#F4A724]'
                            : 'border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCourse(course)}
                        title="Edit Course"
                        className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (courses.length <= 1) {
                            onToast('Keep at least one active course in Academy.');
                            return;
                          }
                          void onDeleteCourse(course.id);
                        }}
                        title="Delete Course"
                        className="p-1.5 rounded-md border border-rose-300 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB: COLAB -> ACADEMY PIPELINE */}
      {subTab === 'pipeline' && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                ⊕ Colab → SunMedX Academy Pipeline
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Convert solved biomedical Colabs into structured Academy courses with attribution.
              </p>
            </div>
          </div>

          {pipelineColabs.length === 0 ? (
            <p className="p-6 text-xs text-slate-500">
              No Closed/Solved Colabs in the pipeline yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                    <th className="py-3 px-4 font-semibold">Colab Title</th>
                    <th className="py-3 px-4 font-semibold">Domain</th>
                    <th className="py-3 px-4 font-semibold">Owner</th>
                    <th className="py-3 px-4 font-semibold">⊕ Recognition</th>
                    <th className="py-3 px-4 font-semibold">Pipeline Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pipelineColabs.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white max-w-xs truncate">
                        {c.title}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {c.domain}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {c.ownerName}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular font-semibold text-[#F4A724]">
                        {formatINR(c.bounty)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.academyPipelineStatus || 'Under Review'}
                          onChange={(e) =>
                            void onUpdateColabPipeline(
                              c.id,
                              e.target.value as NonNullable<
                                Colab['academyPipelineStatus']
                              >
                            )
                          }
                          aria-label={`Pipeline status for ${c.title}`}
                          className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        >
                          <option value="Under Review">Under Review</option>
                          <option value="Approved">Approved</option>
                          <option value="In Production">In Production</option>
                          <option value="Published">Published</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openCreateCourse(c)}
                          className="h-8 px-3 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>Convert to Course</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB: STUDENTS & REVENUE */}
      {subTab === 'students' && (
        <div className="space-y-6">
          {/* Course Revenue Breakdown */}
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Course-Wise Revenue Breakdown
            </h3>
            <div className="space-y-3">
              {courseRevenueBreakdown.map((item) => {
                const pct = Math.max(
                  4,
                  Math.round((item.revenue / maxCourseRev) * 100)
                );
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-3">
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                        {item.title}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white shrink-0">
                        {formatINR(item.revenue)} · {item.enrolled} learners
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#7C3AED]"
                        style={{ width: `${item.revenue === 0 ? 4 : pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Enrolled Students Table */}
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search students or courses..."
                    className="h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <select
                  value={studentDomain}
                  onChange={(e) => setStudentDomain(e.target.value)}
                  aria-label="Filter enrollments by domain"
                  className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                >
                  <option value="All">All Domains</option>
                  {ACADEMY_DOMAINS.map((dom) => (
                    <option key={dom} value={dom}>
                      {dom}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={exportAcademyStudentsCsv}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {filteredEnrollments.length === 0 ? (
              <p className="p-6 text-xs text-slate-500">
                No student enrollments recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                      <th className="py-3 px-4 font-semibold">Student</th>
                      <th className="py-3 px-4 font-semibold">Course</th>
                      <th className="py-3 px-4 font-semibold">Method</th>
                      <th className="py-3 px-4 font-semibold">Paid</th>
                      <th className="py-3 px-4 font-semibold">Progress</th>
                      <th className="py-3 px-4 font-semibold">Enrolled</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEnrollments.map((e) => (
                      <tr key={e.id}>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {e.userName}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {e.courseTitle}
                        </td>
                        <td className="py-3 px-4 text-xs uppercase text-slate-500">
                          {e.paymentMethod}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                          {e.pricePaid === 0 ? 'FREE' : formatINR(e.pricePaid)}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs">
                          {e.progressPercent}%
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {e.enrolledAt}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE / EDIT COURSE MODAL */}
      {courseModalOpen && draft && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={(e) => void handleSaveDraft(e)}
            className="max-w-2xl w-full rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {draft.id ? 'Edit Academy Course' : 'Create SunMedX Academy Course'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCourseModalOpen(false);
                  setDraft(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Course Title
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Ventilator Preventive Maintenance Mastery"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Biomedical Domain
                </label>
                <select
                  value={draft.domain}
                  onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {ACADEMY_DOMAINS.map((dom) => (
                    <option key={dom} value={dom}>
                      {dom}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Difficulty
                </label>
                <select
                  value={draft.difficulty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      difficulty: e.target.value as AcademyCourse['difficulty'],
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Price (₹ INR)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    disabled={draft.isFree}
                    value={draft.isFree ? 0 : draft.price}
                    onChange={(e) =>
                      setDraft({ ...draft, price: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-tabular text-sm disabled:opacity-50"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isFree}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          isFree: e.target.checked,
                          price: e.target.checked ? 0 : draft.price || 499,
                        })
                      }
                    />
                    <span>Free</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Total Duration
                </label>
                <input
                  type="text"
                  value={draft.duration}
                  onChange={(e) =>
                    setDraft({ ...draft, duration: e.target.value })
                  }
                  placeholder="e.g. 52 mins"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Instructor Name
                </label>
                <input
                  type="text"
                  value={draft.instructorName}
                  onChange={(e) =>
                    setDraft({ ...draft, instructorName: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Instructor Credential
                </label>
                <input
                  type="text"
                  value={draft.instructorCredential}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      instructorCredential: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Graphy White-Labeled Embed URL (Optional HTTPS)
                </label>
                <input
                  type="url"
                  value={draft.graphyEmbedUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, graphyEmbedUrl: e.target.value })
                  }
                  placeholder="https://learn.sunmedx.com/courses/embed/..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Linked Origin Colab (Attribution)
                </label>
                <select
                  value={draft.originColabId}
                  onChange={(e) => {
                    const col = colabs.find((c) => c.id === e.target.value);
                    setDraft({
                      ...draft,
                      originColabId: col?.id || '',
                      originColabTitle: col?.title || '',
                    });
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="">None (Original Curriculum)</option>
                  {colabs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.domain})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Course Description
                </label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft({ ...draft, description: e.target.value })
                  }
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.published}
                    onChange={(e) =>
                      setDraft({ ...draft, published: e.target.checked })
                    }
                  />
                  <span>Publish immediately</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) =>
                      setDraft({ ...draft, featured: e.target.checked })
                    }
                  />
                  <span>Feature on Academy Catalog</span>
                </label>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-rose-600">{formError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setCourseModalOpen(false);
                  setDraft(null);
                }}
                className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCourse}
                className="h-9 px-5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingCourse ? 'Saving...' : 'Save Course'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
