import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Lock,
  Microscope,
  Play,
  Printer,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  AcademyCertificate,
  AcademyCourse,
  AcademyEnrollment,
  Colab,
  LearningPath,
  UserProfile,
} from '../types/colab';
import {
  ACADEMY_DOMAINS,
  isSafeEmbedUrl,
  LEARNING_PATHS,
} from '../data/academyData';
import { formatINR, getInitials } from '../data/seedData';
import { isRazorpayConfigured, openRazorpayCheckout } from '../lib/payments';
import { WhatsAppOptInCard } from './WhatsAppOptInCard';

type AcademyView = 'catalog' | 'paths' | 'my-learning' | 'about' | 'course';

interface AcademyScreenProps {
  profile: UserProfile;
  isAuthenticated: boolean;
  courses: AcademyCourse[];
  enrollments: AcademyEnrollment[];
  certificates: AcademyCertificate[];
  colabs: Colab[];
  onRequireAuth: () => void;
  onGoogleSignIn?: () => Promise<void>;
  onEmailSignIn?: (email: string, password: string) => Promise<void>;
  onEnrollCourse: (
    course: AcademyCourse,
    method: AcademyEnrollment['paymentMethod'],
    pricePaid: number,
    paymentRef?: string
  ) => Promise<AcademyEnrollment | null>;
  onEnrollPath: (path: LearningPath, matchedCourses: AcademyCourse[]) => Promise<void>;
  onToggleModuleComplete: (
    course: AcademyCourse,
    enrollment: AcademyEnrollment,
    moduleId: string,
    completed: boolean
  ) => Promise<void>;
  onOpenColab: (colabId: string) => void;
  onSubmitColabToPipeline: (colabId: string) => Promise<void>;
  onUpdateProfilePrefs?: (updates: Partial<UserProfile>) => void;
  onToast: (msg: string) => void;
}

export function AcademyScreen({
  profile,
  isAuthenticated,
  courses,
  enrollments,
  certificates,
  colabs,
  onRequireAuth,
  onGoogleSignIn,
  onEmailSignIn,
  onEnrollCourse,
  onEnrollPath,
  onToggleModuleComplete,
  onOpenColab,
  onSubmitColabToPipeline,
  onUpdateProfilePrefs,
  onToast,
}: AcademyScreenProps) {
  const [view, setView] = useState<AcademyView>('catalog');
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [activeModuleIndex, setActiveModuleIndex] = useState<number>(0);
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [busyEnroll, setBusyEnroll] = useState(false);
  const [activeCertModal, setActiveCertModal] =
    useState<AcademyCertificate | null>(null);
  const [showPipelineModal, setShowPipelineModal] = useState(false);

  // Inline quick auth state for guest view
  const [quickEmail, setQuickEmail] = useState('');
  const [quickPassword, setQuickPassword] = useState('');
  const [quickBusy, setQuickBusy] = useState(false);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) ?? null,
    [courses, selectedCourseId]
  );

  const enrollmentByCourseId = useMemo(() => {
    const map = new Map<string, AcademyEnrollment>();
    for (const e of enrollments) {
      if (e.userId === profile.uid) {
        map.set(e.courseId, e);
      }
    }
    return map;
  }, [enrollments, profile.uid]);

  const certificateByCourseId = useMemo(() => {
    const map = new Map<string, AcademyCertificate>();
    for (const cert of certificates) {
      if (cert.userId === profile.uid) {
        map.set(cert.courseId, cert);
      }
    }
    return map;
  }, [certificates, profile.uid]);

  const myEnrollments = useMemo(
    () => enrollments.filter((e) => e.userId === profile.uid),
    [enrollments, profile.uid]
  );

  const myInProgress = useMemo(
    () => myEnrollments.filter((e) => e.status !== 'completed'),
    [myEnrollments]
  );

  const myCompleted = useMemo(
    () => myEnrollments.filter((e) => e.status === 'completed'),
    [myEnrollments]
  );

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (!c.published && profile.role !== 'superadmin') return false;
      if (activeFilter === 'Free' && !c.isFree) return false;
      if (
        activeFilter !== 'All' &&
        activeFilter !== 'Free' &&
        c.domain.toLowerCase() !== activeFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q)
      );
    });
  }, [courses, activeFilter, searchQuery, profile.role]);

  const recommendedCourses = useMemo(() => {
    const enrolledIds = new Set(myEnrollments.map((e) => e.courseId));
    const specs = new Set(
      profile.specializations.map((s) => s.toLowerCase())
    );
    return courses
      .filter((c) => c.published && !enrolledIds.has(c.id))
      .sort((a, b) => {
        const aMatch = specs.has(a.domain.toLowerCase()) ? 1 : 0;
        const bMatch = specs.has(b.domain.toLowerCase()) ? 1 : 0;
        return bMatch - aMatch || b.enrolledCount - a.enrolledCount;
      })
      .slice(0, 3);
  }, [courses, myEnrollments, profile.specializations]);

  const currentCourseEnrollment = selectedCourse
    ? enrollmentByCourseId.get(selectedCourse.id)
    : undefined;
  const currentCourseCert = selectedCourse
    ? certificateByCourseId.get(selectedCourse.id)
    : undefined;

  const activeModule =
    selectedCourse?.modules[activeModuleIndex] ?? selectedCourse?.modules[0];

  // Silent Graphy postMessage completion listener
  useEffect(() => {
    if (view !== 'course' || !selectedCourse || !currentCourseEnrollment) return;

    const handlePostMessage = (event: MessageEvent) => {
      const payload = event.data as
        | { type?: string; event?: string; moduleId?: string }
        | string
        | null;
      if (!payload) return;
      const eventName =
        typeof payload === 'string'
          ? payload
          : payload.type || payload.event || '';
      if (
        eventName === 'graphy_module_complete' ||
        eventName === 'module_completed' ||
        eventName === 'lesson_completed'
      ) {
        const modId =
          (typeof payload === 'object' && payload.moduleId) || activeModule?.id;
        if (
          modId &&
          !currentCourseEnrollment.completedModules.includes(modId)
        ) {
          void onToggleModuleComplete(
            selectedCourse,
            currentCourseEnrollment,
            modId,
            true
          );
        }
      }
    };

    window.addEventListener('message', handlePostMessage);
    return () => window.removeEventListener('message', handlePostMessage);
  }, [
    view,
    selectedCourse,
    currentCourseEnrollment,
    activeModule?.id,
    onToggleModuleComplete,
  ]);

  const openCourseDetail = (courseId: string) => {
    const c = courses.find((x) => x.id === courseId);
    setSelectedCourseId(courseId);
    setActiveModuleIndex(0);
    setExpandedModuleId(c?.modules[0]?.id ?? null);
    setQuizAnswer('');
    setQuizFeedback(null);
    setView('course');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnrollAction = async (
    course: AcademyCourse,
    useColabWallet = false
  ) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (course.isFree || course.price === 0) {
      setBusyEnroll(true);
      try {
        await onEnrollCourse(course, 'free', 0);
      } finally {
        setBusyEnroll(false);
      }
      return;
    }

    if (useColabWallet && profile.availableBalance >= course.price) {
      setBusyEnroll(true);
      try {
        await onEnrollCourse(
          course,
          'colab_unlock',
          course.price,
          `WALLET-${Date.now()}`
        );
      } finally {
        setBusyEnroll(false);
      }
      return;
    }

    setBusyEnroll(true);
    try {
      if (isRazorpayConfigured()) {
        const payment = await openRazorpayCheckout({
          amountInr: course.price,
          title: course.title,
          description: `SunMedX Academy · ${course.moduleCount} modules`,
          userName: profile.name,
          userEmail: profile.email,
        });
        if (!payment.success) {
          onToast(payment.error || 'Checkout cancelled.');
          return;
        }
        await onEnrollCourse(
          course,
          'razorpay',
          course.price,
          payment.paymentId
        );
      } else {
        await onEnrollCourse(
          course,
          'razorpay',
          course.price,
          `SMXA_MVP_${Date.now()}`
        );
      }
    } finally {
      setBusyEnroll(false);
    }
  };

  const handleQuickEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onEmailSignIn) {
      onRequireAuth();
      return;
    }
    if (!quickEmail.trim() || quickPassword.length < 6) {
      onToast('Enter a valid email and 6+ character password.');
      return;
    }
    setQuickBusy(true);
    try {
      await onEmailSignIn(quickEmail.trim(), quickPassword);
    } finally {
      setQuickBusy(false);
    }
  };

  const solvedOwnerColabs = useMemo(
    () =>
      colabs.filter(
        (c) =>
          c.status === 'Closed' &&
          (c.ownerId === profile.uid || profile.role === 'superadmin')
      ),
    [colabs, profile.uid, profile.role]
  );

  const greetingTime = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const linkedInShareUrl = (courseTitle: string, certId: string) =>
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
      window.location.origin + '/?view=academy'
    )}&summary=${encodeURIComponent(
      `Earned my SunMedX Academy Certificate for "${courseTitle}" (ID: ${certId}) — practical biomedical engineering modules built from solved clinical Colabs.`
    )}`;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Academy Sub-Navbar */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#7C3AED] dark:text-[#A78BFA]">
                SunMedX Academy
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              by SunMedX Colab · Clinical Engineering Modules
            </p>
          </div>
        </div>

        <nav
          aria-label="Academy sections"
          className="flex flex-wrap items-center gap-1.5 text-xs font-semibold"
        >
          {(
            [
              { id: 'catalog', label: 'Courses' },
              { id: 'paths', label: 'Learning Paths' },
              { id: 'my-learning', label: `My Learning${myEnrollments.length ? ` (${myEnrollments.length})` : ''}` },
              { id: 'about', label: 'About' },
            ] as const
          ).map((item) => {
            const active =
              view === item.id || (view === 'course' && item.id === 'catalog');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#EDE9FE] dark:hover:bg-violet-950/50 hover:text-[#7C3AED] dark:hover:text-violet-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (view !== 'catalog') setView('catalog');
              }}
              placeholder="Search modules..."
              aria-label="Search Academy courses"
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
            />
          </div>
          {!isAuthenticated ? (
            <button
              type="button"
              onClick={onRequireAuth}
              className="h-9 px-3.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Enroll Free →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setView('my-learning')}
              className="h-9 px-3.5 rounded-lg bg-[#EDE9FE] dark:bg-violet-950/70 text-[#7C3AED] dark:text-violet-300 hover:bg-violet-200/70 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              My Learning
            </button>
          )}
        </div>
      </div>

      {/* COURSE DETAIL & SILENT GRAPHY PLAYER VIEW */}
      {view === 'course' && selectedCourse && (
        <div className="space-y-6 animate-fade-in">
          <button
            type="button"
            onClick={() => setView('catalog')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#7C3AED] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Academy Courses</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left 2 cols: Header, Player, Syllabus, Certificate */}
            <div className="lg:col-span-2 space-y-6">
              <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="px-2.5 py-1 rounded-md bg-[#EDE9FE] dark:bg-violet-950/80 text-[#7C3AED] dark:text-violet-300">
                    {selectedCourse.domain}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {selectedCourse.difficulty}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-[#F4A724] font-mono-tabular">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{selectedCourse.rating.toFixed(1)}</span>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {selectedCourse.enrolledCount} learners
                  </span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                  {selectedCourse.title}
                </h1>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedCourse.description}
                </p>

                {/* Instructor strip */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#7C3AED]/15 text-[#7C3AED] dark:text-violet-300 font-display font-bold text-xs flex items-center justify-center">
                      {getInitials(selectedCourse.instructorName)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedCourse.instructorName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {selectedCourse.instructorCredential}
                      </p>
                    </div>
                  </div>
                  {selectedCourse.instructorLinkedin && (
                    <a
                      href={selectedCourse.instructorLinkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#0891B2] dark:text-[#06B6D4] inline-flex items-center gap-1 hover:underline"
                    >
                      <span>Instructor Profile</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </section>

              {/* Silent White-Labeled Video / Module Workspace */}
              {activeModule && (
                <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
                  <div className="bg-[#0F172A] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-white">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#A78BFA]">
                        Module {activeModuleIndex + 1} of{' '}
                        {selectedCourse.modules.length}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="font-medium truncate max-w-md">
                        {activeModule.title}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-slate-300">
                      {activeModule.duration}
                    </span>
                  </div>

                  {currentCourseEnrollment || activeModule.previewAvailable ? (
                    <div className="space-y-4">
                      {isSafeEmbedUrl(
                        activeModule.embedUrl || selectedCourse.graphyEmbedUrl
                      ) ? (
                        <div className="aspect-video bg-slate-950 relative">
                          <iframe
                            src={
                              activeModule.embedUrl ||
                              selectedCourse.graphyEmbedUrl
                            }
                            title={`SunMedX Academy — ${activeModule.title}`}
                            className="w-full h-full border-0"
                            allow="autoplay; fullscreen; picture-in-picture"
                            sandbox="allow-scripts allow-same-origin allow-presentation"
                          />
                        </div>
                      ) : (
                        <div
                          className="p-6 sm:p-8 text-white space-y-4"
                          style={{
                            background:
                              'linear-gradient(135deg, #0F172A 0%, #1E1B4B 60%, #2D1B69 100%)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
                              SunMedX Academy · Interactive Clinical Module
                            </span>
                            {!currentCourseEnrollment && (
                              <span className="text-[11px] font-semibold text-emerald-400">
                                Free Preview Unlocked
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-bold">
                            {activeModule.title}
                          </h3>
                          <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
                            {activeModule.notesSummary}
                          </p>
                          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#06B6D4]" />
                              <span>{activeModule.duration} walkthrough</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-[#A78BFA]" />
                              <span>NABH &amp; IEC field notes included</span>
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Below Video Controls: Notes · Quiz · Mark Complete · Next */}
                      <div className="px-6 pb-6 space-y-4">
                        {currentCourseEnrollment && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span className="text-slate-600 dark:text-slate-300">
                                Course Progress:{' '}
                                <span className="font-mono-tabular text-[#7C3AED] dark:text-[#A78BFA]">
                                  {currentCourseEnrollment.completedModules.length} of{' '}
                                  {selectedCourse.modules.length} modules complete
                                </span>
                              </span>
                              <span className="font-mono-tabular text-slate-900 dark:text-white">
                                {currentCourseEnrollment.progressPercent}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-[#7C3AED] transition-all duration-300"
                                style={{
                                  width: `${currentCourseEnrollment.progressPercent}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                            <HelpCircle className="w-4 h-4 text-[#7C3AED]" />
                            <span>Module Knowledge Check</span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300">
                            {activeModule.quizQuestion}
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={quizAnswer}
                              onChange={(e) => setQuizAnswer(e.target.value)}
                              placeholder="Record your clinical verification note..."
                              className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setQuizFeedback(
                                  quizAnswer.trim().length >= 4
                                    ? 'Verified & logged with your module notes.'
                                    : 'Enter a brief answer above to verify your understanding.'
                                )
                              }
                              className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                            >
                              Check Note
                            </button>
                          </div>
                          {quizFeedback && (
                            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                              {quizFeedback}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          {currentCourseEnrollment ? (
                            (() => {
                              const isDone =
                                currentCourseEnrollment.completedModules.includes(
                                  activeModule.id
                                );
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onToggleModuleComplete(
                                      selectedCourse,
                                      currentCourseEnrollment,
                                      activeModule.id,
                                      !isDone
                                    )
                                  }
                                  className={`h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                                    isDone
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                                      : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>
                                    {isDone
                                      ? 'Completed ✓ (Undo)'
                                      : 'Mark Module Complete'}
                                  </span>
                                </button>
                              );
                            })()
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleEnrollAction(selectedCourse)}
                              className="h-10 px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
                            >
                              {selectedCourse.isFree
                                ? 'Enroll Free to Unlock All Modules'
                                : `Enroll for ${formatINR(selectedCourse.price)} to Unlock`}
                            </button>
                          )}

                          {activeModuleIndex < selectedCourse.modules.length - 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextIdx = activeModuleIndex + 1;
                                setActiveModuleIndex(nextIdx);
                                setExpandedModuleId(
                                  selectedCourse.modules[nextIdx]?.id ?? null
                                );
                                setQuizAnswer('');
                                setQuizFeedback(null);
                              }}
                              className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>Next Module</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center space-y-3">
                      <Lock className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Enroll in this course to unlock Module {activeModuleIndex + 1}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Module 1 is free to preview. Enroll to access all{' '}
                        {selectedCourse.moduleCount} video modules, NABH checklists, and your verified completion certificate.
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleEnrollAction(selectedCourse)}
                        className="h-10 px-5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
                      >
                        {selectedCourse.isFree
                          ? 'Enroll Free →'
                          : `Enroll ${formatINR(selectedCourse.price)} →`}
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* Course Content Syllabus Accordion */}
              <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Course Content
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {selectedCourse.modules.length} modules ·{' '}
                    {selectedCourse.duration}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedCourse.modules.map((mod, idx) => {
                    const unlocked =
                      Boolean(currentCourseEnrollment) || mod.previewAvailable;
                    const completed =
                      currentCourseEnrollment?.completedModules.includes(mod.id) ??
                      false;
                    const isOpen = expandedModuleId === mod.id;
                    return (
                      <div key={mod.id} className="px-5 py-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedModuleId(isOpen ? null : mod.id)
                            }
                            className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <span
                              className={`w-6 h-6 rounded-full text-[11px] font-mono-tabular font-bold flex items-center justify-center shrink-0 ${
                                completed
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                  : unlocked
                                  ? 'bg-[#EDE9FE] dark:bg-violet-950 text-[#7C3AED] dark:text-violet-300'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                              }`}
                            >
                              {completed ? '✓' : idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {mod.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {mod.duration} ·{' '}
                                {currentCourseEnrollment
                                  ? completed
                                    ? 'Completed'
                                    : 'Unlocked'
                                  : mod.previewAvailable
                                  ? 'Free Preview'
                                  : 'Locked'}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setActiveModuleIndex(idx)}
                              className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#7C3AED] dark:text-violet-300 hover:bg-[#EDE9FE]/50 dark:hover:bg-violet-950/40 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {unlocked ? (
                                <Play className="w-3 h-3" />
                              ) : (
                                <Lock className="w-3 h-3" />
                              )}
                              <span>{unlocked ? 'Open' : 'Locked'}</span>
                            </button>
                            <button
                              type="button"
                              aria-label="Toggle module details"
                              onClick={() =>
                                setExpandedModuleId(isOpen ? null : mod.id)
                              }
                              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isOpen && (
                          <p className="pl-9 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {mod.notesSummary}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Certificate Section */}
              <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Trophy className="w-5 h-5 text-[#F4A724]" />
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {currentCourseCert
                          ? 'Certificate Earned!'
                          : 'Verified Completion Certificate'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {currentCourseCert
                          ? `Certificate ID: ${currentCourseCert.id}`
                          : 'Complete all modules to earn your verified SunMedX Academy credential.'}
                      </p>
                    </div>
                  </div>
                  {currentCourseCert && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveCertModal(currentCourseCert)}
                        className="h-9 px-3.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>View / Print Certificate</span>
                      </button>
                      <a
                        href={linkedInShareUrl(
                          selectedCourse.title,
                          currentCourseCert.id
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share to LinkedIn</span>
                      </a>
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-violet-200 dark:border-violet-900/60 bg-gradient-to-br from-[#F5F3FF] via-white to-[#ECFEFF] dark:from-[#1E1B4B]/50 dark:via-[#111827] dark:to-[#083344]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED] dark:text-[#A78BFA]">
                      SunMedX Academy Certificate of Mastery
                    </p>
                    <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {profile.name}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {selectedCourse.title} · Instructed by{' '}
                      {selectedCourse.instructorName}
                    </p>
                  </div>
                  <div className="w-14 h-14 rounded-full border-2 border-[#7C3AED]/40 bg-white dark:bg-slate-900 flex items-center justify-center shrink-0">
                    <Award className="w-7 h-7 text-[#F4A724]" />
                  </div>
                </div>
              </section>
            </div>

            {/* Right sticky sidebar */}
            <aside className="space-y-4 lg:sticky lg:top-20">
              <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
                <div className="flex items-baseline justify-between">
                  <p className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
                    {selectedCourse.isFree ? (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        FREE
                      </span>
                    ) : (
                      <span className="text-[#D97706] dark:text-[#F4A724]">
                        {formatINR(selectedCourse.price)}
                      </span>
                    )}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Lifetime access
                  </span>
                </div>

                {currentCourseEnrollment ? (
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = selectedCourse.modules.findIndex(
                        (m) =>
                          !currentCourseEnrollment.completedModules.includes(m.id)
                      );
                      setActiveModuleIndex(nextIdx >= 0 ? nextIdx : 0);
                    }}
                    className="w-full h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {currentCourseEnrollment.status === 'completed'
                        ? 'Review Course Modules'
                        : `Continue (${currentCourseEnrollment.progressPercent}%)`}
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={busyEnroll}
                      onClick={() => void handleEnrollAction(selectedCourse)}
                      className="w-full h-11 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                    >
                      {busyEnroll
                        ? 'Enrolling...'
                        : selectedCourse.isFree
                        ? 'Enroll Free Now'
                        : `Enroll Now · ${formatINR(selectedCourse.price)}`}
                    </button>

                    {!selectedCourse.isFree &&
                      isAuthenticated &&
                      profile.availableBalance >= selectedCourse.price && (
                        <button
                          type="button"
                          disabled={busyEnroll}
                          onClick={() =>
                            void handleEnrollAction(selectedCourse, true)
                          }
                          className="w-full h-10 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold cursor-pointer"
                        >
                          ⊕ Unlock with Colab Balance (
                          {formatINR(profile.availableBalance)})
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() => setActiveModuleIndex(0)}
                      className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Try Free Preview (Module 1)
                    </button>
                  </div>
                )}

                <ul className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{selectedCourse.moduleCount} biomedical video modules</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Downloadable SOP notes &amp; checklists</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>NABH-ready calibration documentation</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Verified SunMedX completion certificate</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>WhatsApp progress &amp; certificate alerts</span>
                  </li>
                </ul>
              </div>

              {selectedCourse.originColabTitle && (
                <div className="rounded-xl bg-cyan-50/80 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-900/60 p-4 space-y-2">
                  <p className="text-xs font-bold text-[#0891B2] dark:text-[#06B6D4]">
                    ⊕ Built from a real solved Colab
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Origin challenge: “{selectedCourse.originColabTitle}”
                  </p>
                  {selectedCourse.originColabId &&
                    colabs.some((c) => c.id === selectedCourse.originColabId) && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenColab(selectedCourse.originColabId!)
                        }
                        className="text-xs font-semibold text-[#0891B2] dark:text-[#06B6D4] inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <span>Open Original Colab Workspace</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* MY LEARNING DASHBOARD VIEW */}
      {view === 'my-learning' && (
        <div className="space-y-6 animate-fade-in">
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {greetingTime}, {profile.name.split(' ')[0]}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Continue where you left off across clinical modules and certifications.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono-tabular">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Enrolled</p>
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  {myEnrollments.length}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Completed</p>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {myCompleted.length}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Certificates</p>
                <p className="text-lg font-bold text-[#7C3AED] dark:text-[#A78BFA]">
                  {certificates.filter((c) => c.userId === profile.uid).length}
                </p>
              </div>
            </div>
          </div>

          {!isAuthenticated ? (
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
              <GraduationCap className="w-9 h-9 text-[#7C3AED] mx-auto" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Sign in to access My Learning
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Your single SunMedX Colab account syncs course progress, ⊕ Colab unlocks, and verified certificates.
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="h-10 px-5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
              >
                Sign In to SunMedX
              </button>
            </div>
          ) : (
            <>
              {/* In Progress */}
              <section className="space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  In Progress Courses
                </h3>
                {myInProgress.length === 0 ? (
                  <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No courses in progress yet. Start with a free biomedical protocol module.
                    </p>
                    <button
                      type="button"
                      onClick={() => setView('catalog')}
                      className="h-9 px-4 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold cursor-pointer"
                    >
                      Browse Courses
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {myInProgress.map((enr) => (
                      <div
                        key={enr.id}
                        className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#A78BFA]">
                              {enr.domain}
                            </span>
                            <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                              {enr.courseTitle}
                            </h4>
                          </div>
                          <span className="font-mono-tabular text-xs font-bold text-slate-700 dark:text-slate-300">
                            {enr.progressPercent}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-[#7C3AED]"
                            style={{ width: `${enr.progressPercent}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => openCourseDetail(enr.courseId)}
                          className="h-9 px-3.5 rounded-lg bg-[#EDE9FE] dark:bg-violet-950/70 text-[#7C3AED] dark:text-violet-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Continue →</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Completed & Certificates */}
              {myCompleted.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Completed Courses &amp; Certificates
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {myCompleted.map((enr) => {
                      const cert = certificateByCourseId.get(enr.courseId);
                      return (
                        <div
                          key={enr.id}
                          className="rounded-xl bg-white dark:bg-[#111827] border border-emerald-200 dark:border-emerald-900/50 p-5 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Completed 100%
                            </p>
                            <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                              {enr.courseTitle}
                            </h4>
                          </div>
                          {cert ? (
                            <button
                              type="button"
                              onClick={() => setActiveCertModal(cert)}
                              className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                            >
                              Download Certificate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openCourseDetail(enr.courseId)}
                              className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold shrink-0 cursor-pointer"
                            >
                              Open Course
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Colab Unlocks */}
              <section className="rounded-xl bg-cyan-50/70 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/60 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      <span className="text-[#10B981]">⊕</span> Colab Unlocks &amp; Wallet Credit
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Available recognition balance:{' '}
                      <span className="font-mono-tabular font-bold text-[#0891B2] dark:text-[#06B6D4]">
                        {formatINR(profile.availableBalance)}
                      </span>
                    </p>
                  </div>
                </div>
                {myEnrollments.some((e) => e.paymentMethod === 'colab_unlock') ? (
                  <div className="flex flex-wrap gap-2">
                    {myEnrollments
                      .filter((e) => e.paymentMethod === 'colab_unlock')
                      .map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => openCourseDetail(e.courseId)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-cyan-200 dark:border-cyan-800 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          ⊕ {e.courseTitle}
                        </button>
                      ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Any paid Academy course can be unlocked directly using your earned ⊕ Colab recognition balance.
                  </p>
                )}
              </section>

              {/* Recommended */}
              {recommendedCourses.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Recommended for Your Biomedical Profile
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {recommendedCourses.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                      >
                        <span className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#A78BFA]">
                          {c.domain}
                        </span>
                        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                          {c.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                          {c.moduleCount} modules · {c.duration} ·{' '}
                          {c.isFree ? 'FREE' : formatINR(c.price)}
                        </p>
                        <button
                          type="button"
                          onClick={() => openCourseDetail(c.id)}
                          className="text-xs font-semibold text-[#7C3AED] dark:text-[#A78BFA] hover:underline cursor-pointer"
                        >
                          Explore Course →
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* WhatsApp Domain Alerts */}
              <WhatsAppOptInCard
                profile={profile}
                compact
                onUpdated={onUpdateProfilePrefs}
                onToast={onToast}
              />
            </>
          )}
        </div>
      )}

      {/* ABOUT VIEW */}
      {view === 'about' && (
        <div className="space-y-6 animate-fade-in">
          <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED] dark:text-[#A78BFA]">
              About SunMedX Academy
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white max-w-2xl">
              The best biomedical education comes from solving real hospital problems — not textbook theory.
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              Every course on SunMedX Academy starts as a live clinical or equipment engineering challenge on SunMedX Colab. When engineers submit verified solutions and earn ⊕ Colab recognition, our curriculum team distills their field methodology into focused 10–20 minute modules ready for hospital biomedical teams across India.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setView('catalog')}
                className="h-10 px-5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
              >
                Explore All Courses
              </button>
              <button
                type="button"
                onClick={() => setShowPipelineModal(true)}
                className="h-10 px-5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Submit a Solved Colab →
              </button>
            </div>
          </section>
        </div>
      )}

      {/* CATALOG / PATHS MAIN LANDING VIEW */}
      {(view === 'catalog' || view === 'paths') && (
        <>
          {/* HERO SECTION — 55/45 split */}
          {view === 'catalog' && (
            <section className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 lg:grid-cols-12">
              {/* Left 55% (~7 cols) */}
              <div
                className="lg:col-span-7 p-6 sm:p-8 lg:p-10 text-white relative overflow-hidden flex flex-col justify-between gap-8"
                style={{
                  background:
                    'linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #2D1B69 100%)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#7C3AED]/25 blur-3xl pointer-events-none"
                />

                <div className="relative space-y-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#C4B5FD]">
                    SUNMEDX ACADEMY · BIOMEDICAL EXCELLENCE
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                    Learn from Real Clinical Problems. Earn Recognition.
                  </h1>
                  <p className="text-sm sm:text-base text-slate-200/85 max-w-xl leading-relaxed">
                    Precise short modules built from solved Colabs. NABH · IEC 62353 · Clinical Engineering · AI in Health.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-violet-200 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Microscope className="w-3.5 h-3.5 text-[#06B6D4]" />
                      <span>Expert-led</span>
                    </span>
                    <span className="text-white/30">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#A78BFA]" />
                      <span>10–20 min modules</span>
                    </span>
                    <span className="text-white/30">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                      <span>Certified</span>
                    </span>
                  </div>
                </div>

                {/* Floating Preview Strip */}
                <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      title: 'Ventilator PM Mastery',
                      meta: '4 modules · ⊕ Free',
                      color: 'text-emerald-300',
                    },
                    {
                      title: 'ECG Calibration RCA',
                      meta: '6 modules · ₹499',
                      color: 'text-amber-300',
                    },
                    {
                      title: 'NABH Biomedical Audit',
                      meta: '8 modules · ₹999',
                      color: 'text-violet-300',
                    },
                  ].map((item, idx) => (
                    <div
                      key={item.title}
                      className="rounded-lg bg-white/10 border border-white/15 backdrop-blur-xs p-3 space-y-1 animate-float-slow"
                      style={{ animationDelay: `${idx * 240}ms` }}
                    >
                      <p className="text-xs font-bold text-white truncate">
                        {item.title}
                      </p>
                      <p className={`text-[11px] font-mono-tabular font-semibold ${item.color}`}>
                        {item.meta}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Stats Row */}
                <div className="relative pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-200 font-mono-tabular">
                  <span>
                    <strong className="text-white">2,400+</strong> Learners
                  </span>
                  <span>
                    <strong className="text-white">{Math.max(48, courses.length)}</strong> Courses
                  </span>
                  <span>
                    <strong className="text-white">12</strong> Domains
                  </span>
                  <span>
                    <strong className="text-emerald-300">94%</strong> Completion
                  </span>
                </div>
              </div>

              {/* Right 45% (~5 cols): Enrollment / Learner Panel */}
              <div className="lg:col-span-5 bg-white dark:bg-[#111827] p-6 sm:p-8 flex flex-col justify-center space-y-5">
                {!isAuthenticated ? (
                  <>
                    <div className="space-y-1">
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        Start Learning Today
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Join India’s biomedical knowledge network.
                      </p>
                    </div>

                    {onGoogleSignIn && (
                      <button
                        type="button"
                        onClick={() => void onGoogleSignIn()}
                        className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Continue with Google</span>
                      </button>
                    )}

                    <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-400">
                      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                      <span>OR WITH EMAIL</span>
                      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    </div>

                    <form
                      onSubmit={(e) => void handleQuickEmailSubmit(e)}
                      className="space-y-2.5"
                    >
                      <input
                        type="email"
                        value={quickEmail}
                        onChange={(e) => setQuickEmail(e.target.value)}
                        placeholder="you@hospital.org"
                        aria-label="Email address"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="password"
                        value={quickPassword}
                        onChange={(e) => setQuickPassword(e.target.value)}
                        placeholder="Password"
                        aria-label="Password"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={quickBusy}
                        className="w-full h-10 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                      >
                        {quickBusy ? 'Signing in...' : 'Enroll Free'}
                      </button>
                    </form>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <p>Secure · Mobile ready · Certified · WhatsApp alerts</p>
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        className="font-semibold text-[#0891B2] dark:text-[#06B6D4] hover:underline cursor-pointer"
                      >
                        Already a SunMedX Colab member? Your login works here.
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED] dark:text-[#A78BFA]">
                        Single SunMedX Session Active
                      </span>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        Welcome, {profile.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Your Colab credentials and ⊕ recognition balance work seamlessly across all Academy modules.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Enrolled Courses
                        </p>
                        <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                          {myEnrollments.length}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          ⊕ Unlock Credit
                        </p>
                        <p className="mt-1 font-mono-tabular text-lg font-bold text-emerald-600 dark:text-emerald-400">
                          {formatINR(profile.availableBalance)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={() => setView('my-learning')}
                        className="flex-1 h-10 px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
                      >
                        Go to My Learning →
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveFilter('Free')}
                        className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Start Free Course
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SECTION 1 — FEATURED COURSES GRID */}
          {view === 'catalog' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    Courses Built from Real Colabs
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Every module comes from a solved clinical or biomedical equipment challenge.
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  Showing {filteredCourses.length} courses
                </span>
              </div>

              {/* Filter Chips */}
              <div
                role="tablist"
                aria-label="Filter Academy courses by domain"
                className="flex flex-wrap items-center gap-1.5"
              >
                {ACADEMY_DOMAINS.map((domain) => {
                  const active = activeFilter === domain;
                  return (
                    <button
                      key={domain}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveFilter(domain)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#7C3AED] text-white'
                          : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#7C3AED]/50'
                      }`}
                    >
                      {domain}
                    </button>
                  );
                })}
              </div>

              {filteredCourses.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    No courses match "{searchQuery || activeFilter}"
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('All');
                      setSearchQuery('');
                    }}
                    className="h-9 px-4 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredCourses.map((course) => {
                    const enrollment = enrollmentByCourseId.get(course.id);
                    const diffDot =
                      course.difficulty === 'Beginner'
                        ? 'bg-emerald-500'
                        : course.difficulty === 'Intermediate'
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                    return (
                      <article
                        key={course.id}
                        className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs hover:border-[#7C3AED]/50 transition-colors flex flex-col justify-between"
                      >
                        <div>
                          {/* Clean SVG/Gradient Header Strip */}
                          <div
                            className="px-5 py-4 flex items-center justify-between gap-2 text-white"
                            style={{
                              background:
                                'linear-gradient(120deg, #1E1B4B 0%, #312E81 55%, #0F172A 100%)',
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                                <GraduationCap className="w-4 h-4 text-[#C4B5FD]" />
                              </div>
                              <span className="text-xs font-semibold text-violet-200 truncate">
                                {course.domain}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {course.badge && (
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wide ${
                                    course.badge === 'NEW'
                                      ? 'bg-emerald-500 text-slate-950'
                                      : 'bg-[#F4A724] text-slate-950'
                                  }`}
                                >
                                  {course.badge}
                                </span>
                              )}
                              <span className="font-mono-tabular text-xs font-bold">
                                {course.isFree ? (
                                  <span className="text-emerald-300">FREE</span>
                                ) : (
                                  <span className="text-[#F4A724]">
                                    {formatINR(course.price)}
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="p-5 space-y-3">
                            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                              {course.title}
                            </h3>

                            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {course.description}
                            </p>

                            {course.originColabTitle && (
                              <p className="text-[11px] font-semibold text-[#0891B2] dark:text-[#06B6D4]">
                                ⊕ Built from Colab: “{course.originColabTitle}”
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                                <span className={`w-2 h-2 rounded-full ${diffDot}`} />
                                <span>{course.difficulty}</span>
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular">
                                {course.moduleCount} modules
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular">
                                {course.duration}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 font-mono-tabular text-amber-600 dark:text-[#F4A724]">
                                <Star className="w-3 h-3 fill-current" />
                                <span>{course.rating.toFixed(1)}</span>
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 font-mono-tabular">
                                <Users className="w-3 h-3" />
                                <span>{course.enrolledCount}</span>
                              </span>
                            </div>

                            {enrollment && (
                              <div className="space-y-1 pt-1">
                                <div className="flex items-center justify-between text-[11px] font-semibold">
                                  <span className="text-[#7C3AED] dark:text-[#A78BFA]">
                                    Enrolled
                                  </span>
                                  <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                                    {enrollment.progressPercent}%
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className="h-full bg-[#7C3AED]"
                                    style={{
                                      width: `${enrollment.progressPercent}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-[#EDE9FE] dark:bg-violet-950 text-[#7C3AED] dark:text-violet-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                              {getInitials(course.instructorName)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {course.instructorName}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {course.instructorCredential}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => openCourseDetail(course.id)}
                            className={`h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                              enrollment || course.isFree
                                ? 'border border-[#7C3AED] text-[#7C3AED] dark:text-[#A78BFA] hover:bg-[#EDE9FE]/50 dark:hover:bg-violet-950/50'
                                : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white'
                            }`}
                          >
                            {enrollment
                              ? 'Continue →'
                              : course.isFree
                              ? 'Start Learning →'
                              : `Enroll ${formatINR(course.price)}`}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2 — STRUCTURED LEARNING PATHS */}
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Structured Learning Paths
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Go from clinical equipment foundation to hospital biomedical leadership.
              </p>
            </div>

            <div className="space-y-3">
              {LEARNING_PATHS.map((lp) => {
                const matchedCourses = courses.filter((c) =>
                  lp.courseIds.includes(c.id)
                );
                const iconWrap =
                  lp.accent === 'violet'
                    ? 'bg-[#EDE9FE] dark:bg-violet-950/80 text-[#7C3AED] dark:text-violet-300'
                    : lp.accent === 'cyan'
                    ? 'bg-cyan-50 dark:bg-cyan-950/70 text-[#0891B2] dark:text-[#06B6D4]'
                    : 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-[#F4A724]';

                return (
                  <div
                    key={lp.id}
                    className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconWrap}`}
                      >
                        {lp.accent === 'violet' ? (
                          <Microscope className="w-5 h-5" />
                        ) : lp.accent === 'cyan' ? (
                          <Sparkles className="w-5 h-5" />
                        ) : (
                          <Trophy className="w-5 h-5" />
                        )}
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            {lp.title}
                          </h3>
                          {lp.badge && (
                            <span className="px-2 py-0.5 rounded bg-[#7C3AED] text-white text-[10px] font-bold">
                              {lp.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                          {lp.levelLabel} · {lp.coursesCount} courses ·{' '}
                          {lp.duration} · Save {lp.savePercent}%
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Includes: {lp.includes.join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                      <p className="font-mono-tabular text-lg font-bold text-[#D97706] dark:text-[#F4A724]">
                        {formatINR(lp.price)}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isAuthenticated) {
                            onRequireAuth();
                            return;
                          }
                          void onEnrollPath(lp, matchedCourses);
                        }}
                        className="h-10 px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Start Path →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* SECTION 3 — COLAB -> ACADEMY PIPELINE */}
          <section className="rounded-2xl bg-[#0F172A] text-white border border-slate-800 p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                Real Problems. Real Solutions. Real Courses.
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                How SunMedX Academy turns solved hospital Colabs into standardized clinical modules.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: 'Hospital posts Colab',
                  desc: 'A real clinical or equipment challenge posted with ⊕ recognition',
                  accent: 'text-[#06B6D4]',
                },
                {
                  step: '02',
                  title: 'Community solves it',
                  desc: 'Biomedical engineers hypothesize, test, and deliver field SOPs',
                  accent: 'text-amber-400',
                },
                {
                  step: '03',
                  title: 'Best solution awarded ⊕',
                  desc: 'Owner awards ⊕ Colab recognition and verifies deliverables',
                  accent: 'text-emerald-400',
                },
                {
                  step: '04',
                  title: 'Becomes an Academy course',
                  desc: 'SunMedX Academy distills the solution into a certified module',
                  accent: 'text-[#C4B5FD]',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-2"
                >
                  <span
                    className={`font-mono-tabular text-xs font-bold ${item.accent}`}
                  >
                    STEP {item.step}
                  </span>
                  <h3 className="font-display text-sm font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowPipelineModal(true)}
                className="text-xs font-semibold text-[#06B6D4] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Have a solved Colab? Submit it for Academy →</span>
              </button>
            </div>
          </section>
        </>
      )}

      {/* Printable Certificate Modal */}
      {activeCertModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-2xl w-full rounded-2xl bg-white dark:bg-[#111827] border-2 border-[#7C3AED]/40 shadow-2xl p-6 sm:p-8 space-y-6 animate-fade-in">
            <div className="border-2 border-dashed border-violet-300 dark:border-violet-800 rounded-xl p-6 sm:p-8 text-center space-y-4 bg-gradient-to-br from-[#F5F3FF] via-white to-[#ECFEFF] dark:from-[#1E1B4B]/40 dark:via-[#111827] dark:to-[#083344]/30">
              <div className="w-12 h-12 rounded-full bg-[#7C3AED] text-white flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#7C3AED] dark:text-[#A78BFA]">
                SunMedX Academy · Certificate of Biomedical Mastery
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This certifies that
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {activeCertModal.userName}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                has successfully completed all clinical modules and knowledge verification for
              </p>
              <h4 className="font-display text-lg font-bold text-[#7C3AED] dark:text-[#A78BFA]">
                {activeCertModal.courseTitle}
              </h4>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                <span>Domain: {activeCertModal.domain}</span>
                <span>Instructor: {activeCertModal.instructorName}</span>
                <span>ID: {activeCertModal.id}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveCertModal(null)}
                className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
              <a
                href={linkedInShareUrl(
                  activeCertModal.courseTitle,
                  activeCertModal.id
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share to LinkedIn</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Submit Solved Colab to Academy Pipeline Modal */}
      {showPipelineModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Submit Solved Colab for Academy Conversion
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select one of your Closed Colabs below to nominate it for the SunMedX Academy curriculum pipeline.
            </p>
            {solvedOwnerColabs.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-300 p-4 rounded-lg bg-slate-50 dark:bg-slate-900">
                No eligible Closed Colabs owned by you yet. Once a Colab solution is awarded ⊕ recognition, it appears here.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {solvedOwnerColabs.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {c.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {c.domain} · Status: {c.academyPipelineStatus || 'None'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={
                        c.academyPipelineStatus &&
                        c.academyPipelineStatus !== 'None'
                      }
                      onClick={async () => {
                        await onSubmitColabToPipeline(c.id);
                        setShowPipelineModal(false);
                      }}
                      className="h-8 px-3 rounded-lg bg-[#7C3AED] disabled:opacity-50 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {c.academyPipelineStatus &&
                      c.academyPipelineStatus !== 'None'
                        ? c.academyPipelineStatus
                        : 'Nominate'}
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowPipelineModal(false)}
                className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
