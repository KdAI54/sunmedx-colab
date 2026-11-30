import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe2,
  Lightbulb,
  Lock,
  Mail,
  Menu,
  Microscope,
  Moon,
  ShieldCheck,
  Sun,
  User,
  Briefcase,
  X,
  Building2,
  Cpu,
  Stethoscope,
  Activity,
  Sparkles,
  GraduationCap,
} from 'lucide-react';
import type { Colab } from '../types/colab';
import { formatINR } from '../data/seedData';
import {
  detectUserRegion,
  FALLBACK_INR_TO_USD,
  fetchInrToUsdRate,
  formatUsdEquivalent,
  type PaymentRegion,
} from '../lib/payments';
import { BrandMark } from './BrandPrimitives';
import { StripeComingSoonModal } from './StripeComingSoonModal';

interface LandingPageProps {
  colabs: Colab[];
  isDark: boolean;
  onToggleDark: () => void;
  isFirebaseConfigured: boolean;
  authBusy: boolean;
  authError: string | null;
  authInfo: string | null;
  onClearAuthFeedback: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (
    name: string,
    email: string,
    password: string,
    title?: string
  ) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onExploreColabs: () => void;
  onOpenColab: (colabId: string) => void;
  onOpenAcademy?: () => void;
  onToast?: (msg: string) => void;
}

type LegalTopic = 'privacy' | 'terms' | 'refund' | 'about' | null;

function useCountUp(target: number, active: boolean, durationMs = 1100): number {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, active, durationMs]);

  return value;
}

const LEGAL_COPY: Record<
  Exclude<LegalTopic, null>,
  { title: string; body: string[] }
> = {
  privacy: {
    title: 'Privacy Policy',
    body: [
      'SunMedX Colab isolates personal identifiers (email addresses, recognition UPI/bank details, and wallet balances) in owner-scoped Firestore subcollections inaccessible to other network members.',
      'Clinical challenges and reference attachments must exclude patient-identifying information (PII/PHI) in compliance with hospital confidentiality and NDA terms.',
      'Waitlist emails submitted for international Stripe USD availability are used solely to notify you upon launch and are never sold or shared with third-party marketers.',
    ],
  },
  terms: {
    title: 'Terms of Collaboration',
    body: [
      'Challenge Owners escrow the full ⊕ Colab Recognition pool prior to publishing. Escrowed funds remain locked until a submitted deliverable is reviewed and accepted.',
      'Upon acceptance, 83% of the recognition pool is allocated to the winning contributor, 5% to peer validation, and 12% to SunMedX Colab infrastructure.',
      'Contributors retain attribution for verified diagnostic hypotheses and engineering deliverables while granting the sponsoring institution operational usage rights per Colab NDA flags.',
    ],
  },
  refund: {
    title: 'Escrow & Refund Policy',
    body: [
      'If a published Colab receives zero valid deliverables before its deadline, the Challenge Owner may request an administrative escrow refund or deadline extension via krishnadigitalai@gmail.com.',
      'Once a deliverable is formally accepted and ⊕ Colab Award is triggered, disbursements are final and logged in the immutable payment ledger.',
    ],
  },
  about: {
    title: 'About SunMedX Colab',
    body: [
      'SunMedX Colab is built by Krishna Digital AI in Mumbai, India as the open biomedical collaboration layer of the SunMedX ecosystem.',
      'Our mission is to connect clinical biomedical engineers, equipment metrology specialists, and healthcare AI researchers in a transparent, dignified peer-recognition network.',
    ],
  },
};

export function LandingPage({
  colabs,
  isDark,
  onToggleDark,
  isFirebaseConfigured,
  authBusy,
  authError,
  authInfo,
  onClearAuthFeedback,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
  onExploreColabs,
  onOpenColab,
  onOpenAcademy,
  onToast,
}: LandingPageProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [profTitle, setProfTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [usdRate, setUsdRate] = useState<number>(FALLBACK_INR_TO_USD);
  const [userRegion, setUserRegion] = useState<PaymentRegion>('india');
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [legalTopic, setLegalTopic] = useState<LegalTopic>(null);

  const [statsVisible, setStatsVisible] = useState(false);
  const statsRef = useRef<HTMLDivElement | null>(null);
  const authPanelRef = useRef<HTMLDivElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchInrToUsdRate().then((rate) => {
      if (active) setUsdRate(rate);
    });
    void detectUserRegion().then((region) => {
      if (active) setUserRegion(region);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = statsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const engineerCount = useCountUp(500, statsVisible);
  const awardedLakhs = useCountUp(24, statsVisible);
  const domainCount = useCountUp(12, statsVisible);

  const focusAuthMode = (mode: 'signin' | 'signup') => {
    setAuthMode(mode);
    setLocalError(null);
    onClearAuthFeedback();
    setMobileMenuOpen(false);
    authPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      emailInputRef.current?.focus();
    }, 350);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearAuthFeedback();

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (authMode === 'signup') {
      if (fullName.trim().length < 2) {
        setLocalError('Please enter your full name (at least 2 characters).');
        return;
      }
      await onEmailSignUp(
        fullName.trim(),
        cleanEmail,
        password,
        profTitle.trim() || undefined
      );
    } else {
      await onEmailSignIn(cleanEmail, password);
    }
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    onClearAuthFeedback();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Enter your email address above first to reset your password.');
      return;
    }
    await onResetPassword(cleanEmail);
  };

  const displayError = localError || authError;

  const previewColabs = colabs.slice(0, 3);

  const ecosystemItems = [
    {
      name: 'SunMedX Biomedical Services',
      desc: 'Calibration, electrical safety & NABH equipment testing',
      icon: Microscope,
      current: false,
    },
    {
      name: 'SunMedX BME Portal',
      desc: 'Enterprise CMMS & hospital fleet lifecycle operations',
      icon: Building2,
      current: false,
    },
    {
      name: 'SunMedX Funnel Autopilot',
      desc: 'Automated clinical service & healthcare growth workflows',
      icon: Sparkles,
      current: false,
    },
    {
      name: 'SunMedX Agentic Biomed',
      desc: 'Autonomous AI preventive maintenance & triage ops',
      icon: Cpu,
      current: false,
    },
    {
      name: 'SunMedX AI Clinic',
      desc: 'Intelligent outpatient diagnostics & clinic management',
      icon: Stethoscope,
      current: false,
    },
    {
      name: 'SunMedX Colab',
      desc: 'Community biomedical challenges & ⊕ Colab recognition',
      icon: Activity,
      current: true,
      isAcademy: false,
    },
    {
      name: 'SunMedX Academy',
      desc: 'Biomedical certification courses & solved-Colab field training',
      icon: GraduationCap,
      current: false,
      isAcademy: true,
    },
  ];

  const testimonials = [
    {
      quote:
        'The ⊕ Colab system respects our expertise. I solved a ventilator calibration challenge and received recognition the same week.',
      author: 'Dr. Priya K.',
      role: 'Clinical Equipment Specialist · Bengaluru',
    },
    {
      quote:
        'Finally a platform built for biomedical engineers, not generic freelancers. The domain knowledge here is real.',
      author: 'Sandeep R.',
      role: 'Respiratory Care Lead · Mumbai',
    },
    {
      quote:
        'Posted a challenge about ECG drift and had 3 expert hypotheses within 24 hours. This is what we needed.',
      author: 'Neha K.',
      role: 'Hospital Ops Manager · Pune',
    },
  ];

  return (
    <div
      id="top"
      className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 transition-colors duration-200"
    >
      {/* Sticky Top Navbar (Clean 3-Zone Layout) */}
      <header
        className={`fixed top-0 inset-x-0 z-40 h-16 transition-all duration-200 ${
          scrolled
            ? 'bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md shadow-sm border-b border-slate-200 dark:border-slate-800'
            : 'bg-[#0F172A]/90 lg:bg-transparent border-b border-white/10 lg:border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Mark + Clean Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded-lg"
          >
            <BrandMark className="w-8 h-8 shrink-0" />
            <span
              className={`font-display font-bold text-base tracking-tight whitespace-nowrap ${
                scrolled
                  ? 'text-[#0F172A] dark:text-white'
                  : 'text-white lg:text-white'
              }`}
            >
              SunMedX Colab
            </span>
          </a>

          {/* Zone 2: Center Navigation (Desktop) */}
          <nav
            aria-label="Landing navigation"
            className={`hidden md:flex items-center gap-6 text-sm font-medium ${
              scrolled
                ? 'text-slate-600 dark:text-slate-300'
                : 'text-slate-200 lg:text-slate-700 lg:dark:text-slate-300 lg:bg-white/90 lg:dark:bg-slate-900/90 lg:px-5 lg:py-1.5 lg:rounded-full lg:border lg:border-slate-200/80 lg:dark:border-slate-700/70 lg:backdrop-blur-md'
            }`}
          >
            <a
              href="#top"
              className="hover:text-[#06B6D4] transition-colors whitespace-nowrap"
            >
              Home
            </a>
            <button
              type="button"
              onClick={onExploreColabs}
              className="hover:text-[#06B6D4] transition-colors whitespace-nowrap cursor-pointer"
            >
              Explore Colabs
            </button>
            {onOpenAcademy && (
              <button
                type="button"
                onClick={onOpenAcademy}
                className="inline-flex items-center gap-1 hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors whitespace-nowrap cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>Academy</span>
              </button>
            )}
            <a
              href="#how-it-works"
              className="hover:text-[#06B6D4] transition-colors whitespace-nowrap"
            >
              How It Works
            </a>
            <a
              href="#recognition"
              className="hover:text-[#06B6D4] transition-colors whitespace-nowrap"
            >
              Pricing
            </a>
          </nav>

          {/* Zone 3: Primary Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                scrolled
                  ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  : 'border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:bg-white'
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => focusAuthMode('signin')}
              className={`h-9 px-3.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scrolled
                  ? 'border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 text-slate-900 dark:text-white hover:bg-white'
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => focusAuthMode('signup')}
              className="h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-all hover:scale-[1.02] whitespace-nowrap cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle theme"
              className="h-9 w-9 rounded-lg border border-white/20 bg-white/10 text-white flex items-center justify-center cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className={`h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer ${
                scrolled
                  ? 'border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                  : 'border-white/20 text-white bg-white/10'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed top-0 right-0 bottom-0 w-72 bg-white dark:bg-[#0F172A] border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between shadow-2xl animate-fade-in">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BrandMark className="w-7 h-7" />
                  <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    SunMedX Colab
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex flex-col gap-2 text-sm font-semibold">
                <a
                  href="#top"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  Home
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExploreColabs();
                  }}
                  className="px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  Explore Colabs
                </button>
                {onOpenAcademy && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAcademy();
                    }}
                    className="px-3 py-2.5 rounded-lg hover:bg-[#EDE9FE]/50 dark:hover:bg-[#7C3AED]/15 text-left text-[#7C3AED] dark:text-[#C4B5FD] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>SunMedX Academy</span>
                  </button>
                )}
                <a
                  href="#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  How It Works
                </a>
                <a
                  href="#recognition"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  Pricing
                </a>
              </nav>
            </div>

            <div className="space-y-2.5 pt-6 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => focusAuthMode('signin')}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => focusAuthMode('signup')}
                className="w-full h-10 rounded-lg bg-[#06B6D4] text-slate-950 text-sm font-bold cursor-pointer"
              >
                Get Started →
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* SPLIT SCREEN HERO */}
      <section className="relative min-h-screen flex flex-col lg:flex-row">
        {/* LEFT HALF (55%) — Immersive Visual Showcase */}
        <div
          className="relative w-full lg:w-[55%] min-h-[42vh] lg:min-h-screen pt-24 pb-10 lg:py-24 px-6 sm:px-10 lg:px-14 flex flex-col justify-between overflow-hidden text-white"
          style={{
            background:
              'linear-gradient(135deg, #0F172A 0%, #0C4A6E 50%, #164E63 100%)',
          }}
        >
          {/* Subtle medical telemetry monitor grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #38BDF8 1px, transparent 1px), linear-gradient(to bottom, #38BDF8 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />

          {/* Glowing cyan pulse circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#06B6D4] blur-3xl animate-pulse-glow"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 -left-16 w-72 h-72 rounded-full bg-[#10B981] blur-3xl animate-pulse-glow"
            style={{ animationDelay: '1.8s' }}
          />

          <div className="relative z-10 max-w-xl space-y-6 my-auto">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#06B6D4]">
              SunMedX Biomedical Network
            </p>

            <h1
              className="font-display font-bold text-3xl sm:text-4xl lg:text-[48px] leading-[1.18] tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Where Biomedical Expertise Meets Recognition.
            </h1>

            <p className="text-sm sm:text-base text-white/75 leading-[1.7] max-w-lg">
              Post clinical challenges. Collaborate with peers. Earn{' '}
              <span className="font-semibold text-[#10B981]">⊕ Colab</span>{' '}
              recognition for your expertise.
            </p>

            {/* Unboxed feature highlight row (zero-pill discipline) */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm font-medium text-cyan-200 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Microscope className="w-4 h-4 text-[#06B6D4]" aria-hidden="true" />
                Biomedical Colabs
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-[#F4A724]" aria-hidden="true" />
                Peer Hypotheses
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="font-bold text-[#10B981]">⊕</span>
                Earn Recognition
              </span>
            </div>

            {/* 3 Floating Stat Cards (Desktop / Tablet) */}
            <div className="hidden sm:grid grid-cols-1 md:grid-cols-3 gap-3 pt-4">
              <div
                className="rounded-xl bg-slate-950/55 backdrop-blur-md border border-[#10B981]/45 px-4 py-3 shadow-lg animate-float-slow"
                style={{ animationDelay: '0s' }}
              >
                <p className="text-[11px] font-semibold text-emerald-300">
                  ⊕ Colab · Active Pool
                </p>
                <p className="mt-1 font-mono-tabular text-base font-bold text-white">
                  ₹19,000
                </p>
                <p className="text-[11px] font-mono-tabular text-slate-300">
                  ~{formatUsdEquivalent(19000, usdRate)}
                </p>
              </div>

              <div
                className="rounded-xl bg-slate-950/55 backdrop-blur-md border border-cyan-400/35 px-4 py-3 shadow-lg animate-float-slow"
                style={{ animationDelay: '0.6s' }}
              >
                <p className="text-[11px] font-semibold text-cyan-300">
                  Biomedical Network
                </p>
                <p className="mt-1 font-mono-tabular text-base font-bold text-white">
                  14 Open Colabs
                </p>
                <p className="text-[11px] text-slate-300">Live peer review</p>
              </div>

              <div
                className="rounded-xl bg-slate-950/55 backdrop-blur-md border border-amber-400/35 px-4 py-3 shadow-lg animate-float-slow"
                style={{ animationDelay: '1.2s' }}
              >
                <p className="text-[11px] font-semibold text-amber-300">
                  ⊕ Colab Awarded
                </p>
                <p className="mt-1 font-mono-tabular text-base font-bold text-white">
                  ₹5,000
                </p>
                <p className="text-[11px] text-slate-300">Dr. Priya K.</p>
              </div>
            </div>
          </div>

          {/* Bottom Social Proof Row */}
          <div
            ref={statsRef}
            className="relative z-10 mt-8 pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm font-mono-tabular text-slate-200"
          >
            <span>
              <strong className="text-white font-bold">{engineerCount}+</strong>{' '}
              Engineers
            </span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span>
              <strong className="text-[#F4A724] font-bold">
                ₹{(awardedLakhs / 10).toFixed(1)}L+
              </strong>{' '}
              Awarded
            </span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span>
              <strong className="text-[#06B6D4] font-bold">{domainCount}</strong>{' '}
              Domains
            </span>
          </div>
        </div>

        {/* RIGHT HALF (45%) — Join the Network Auth Panel */}
        <div
          ref={authPanelRef}
          className="w-full lg:w-[45%] bg-white dark:bg-[#111827] flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12 lg:pt-20 border-l border-slate-200 dark:border-slate-800"
        >
          <div className="w-full max-w-md space-y-5">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <BrandMark className="w-10 h-10" />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Join the Network
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Sign in to explore Colabs, post challenges, and earn recognition
                for your expertise.
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-semibold">Firebase API key not detected</p>
                <p>
                  Configure <code className="font-mono">FIREBASE_API_KEY</code>{' '}
                  in Cloudflare Worker Variables or{' '}
                  <code className="font-mono">VITE_FIREBASE_API_KEY</code> to
                  enable sign-in.
                </p>
              </div>
            )}

            {displayError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 p-3 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <p className="leading-relaxed">{displayError}</p>
              </div>
            )}

            {authInfo && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/30 p-3 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-200"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <p className="leading-relaxed">{authInfo}</p>
              </div>
            )}

            {/* Google Primary Auth */}
            <button
              type="button"
              disabled={authBusy}
              onClick={() => {
                setLocalError(null);
                void onGoogleSignIn();
              }}
              className="w-full h-11 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#06B6D4] hover:shadow-[0_0_0_3px_rgba(6,182,212,0.14)] text-slate-900 dark:text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              <span className="mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                or with email
              </span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            </div>

            {/* Sign In / Create Account Toggle */}
            <div
              role="tablist"
              className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signin'}
                onClick={() => {
                  setAuthMode('signin');
                  setLocalError(null);
                  onClearAuthFeedback();
                }}
                className={`h-9 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-[#06B6D4] text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signup'}
                onClick={() => {
                  setAuthMode('signup');
                  setLocalError(null);
                  onClearAuthFeedback();
                }}
                className={`h-9 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-[#06B6D4] text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="landing-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="landing-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Dr. Aarav Mehta"
                        autoComplete="name"
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="landing-title"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Professional Title
                    </label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="landing-title"
                        type="text"
                        value={profTitle}
                        onChange={(e) => setProfTitle(e.target.value)}
                        placeholder="Senior BME"
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="landing-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    ref={emailInputRef}
                    id="landing-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@hospital.org"
                    autoComplete="email"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="landing-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  {authMode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => void handleForgotPassword()}
                      className="text-xs font-semibold text-[#0891B2] dark:text-[#06B6D4] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="landing-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    autoComplete={
                      authMode === 'signup' ? 'new-password' : 'current-password'
                    }
                    className="w-full h-10 pl-9 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 font-bold text-sm transition-all hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
              >
                {authBusy
                  ? 'Authenticating...'
                  : authMode === 'signup'
                  ? 'Create Account'
                  : 'Sign In with Email'}
              </button>
            </form>

            {/* International Payment Note */}
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 text-amber-900 dark:text-amber-200">
                <Globe2 className="w-4 h-4 text-[#F4A724] shrink-0" />
                <span>
                  International professionals: USD payments coming soon via Stripe
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowStripeModal(true)}
                className="font-semibold text-[#0891B2] dark:text-[#06B6D4] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Notify me
              </button>
            </div>

            {/* Tiny Legal Links */}
            <div className="pt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => setLegalTopic('privacy')}
                className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalTopic('terms')}
                className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Terms
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalTopic('refund')}
                className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Refund Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalTopic('about')}
                className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                About
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1 — HOW IT WORKS */}
      <section
        id="how-it-works"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-[#0B1120] border-t border-slate-200 dark:border-slate-800"
      >
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#0891B2] dark:text-[#06B6D4]">
              Workflow
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              From clinical bottleneck to verified solution
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Three transparent steps built for biomedical teams and hospital engineers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-full bg-[#06B6D4]/15 text-[#0891B2] dark:text-[#06B6D4] flex items-center justify-center">
                  <Microscope className="w-5 h-5" />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-slate-400">
                  01 · Post a Colab
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Define Your Challenge
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Post a biomedical problem statement with clear acceptance criteria
                and set your <span className="font-semibold text-emerald-600 dark:text-emerald-400">⊕ Colab</span>{' '}
                recognition amount.
              </p>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-full bg-[#F4A724]/15 text-[#D97706] dark:text-[#F4A724] flex items-center justify-center">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-slate-400">
                  02 · Collaborate
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Gather Expert Insights
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                The community shares diagnostic hypotheses, clinical references, and
                engineering protocols. Peer upvotes surface the strongest approach.
              </p>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-full bg-[#10B981]/15 text-[#10B981] flex items-center justify-center font-display text-xl font-bold">
                  ⊕
                </div>
                <span className="font-mono-tabular text-xs font-bold text-slate-400">
                  03 · Award
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                ⊕ Colab Awarded
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Accept the best deliverable and release the escrowed recognition
                amount. Contributors earn, validators earn, everyone grows.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — LIVE OPEN COLABS */}
      <section
        id="open-colabs"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F0F4F8] dark:bg-[#070B14] border-t border-slate-200 dark:border-slate-800"
      >
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2
                className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Open Colabs · Join &amp; Contribute
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Real challenges from the biomedical community
              </p>
            </div>
            <button
              type="button"
              onClick={onExploreColabs}
              className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-[#06B6D4] text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 self-start sm:self-auto transition-colors cursor-pointer"
            >
              <span>Browse All Open Colabs</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {previewColabs.map((colab) => (
              <article
                key={colab.id}
                className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#06B6D4] hover:-translate-y-1 hover:shadow-lg transition-all duration-200 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0891B2] dark:text-[#06B6D4]">
                      {colab.domain}
                    </span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {colab.daysLeftLabel}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {colab.title}
                  </h3>

                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                    {colab.description}
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-base font-bold text-slate-900 dark:text-white">
                        <span className="text-[#10B981]">⊕</span>
                        <span>{formatINR(colab.bounty)}</span>
                      </span>
                      <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                        ~{formatUsdEquivalent(colab.bounty, usdRate)}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {colab.requireNda
                        ? 'NDA required'
                        : `${colab.contributorsCount} contributors`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenColab(colab.id)}
                    className="w-full h-10 rounded-lg border border-[#06B6D4]/50 hover:bg-[#06B6D4] text-[#0891B2] dark:text-[#06B6D4] hover:text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Open Colab</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3 — ⊕ COLAB RECOGNITION SYSTEM */}
      <section
        id="recognition"
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#0F172A] text-white border-t border-slate-800"
      >
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-white"
              style={{ textWrap: 'balance' }}
            >
              The <span className="text-[#10B981]">⊕</span> Colab Recognition System
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Transparent. Fair. Dignified.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-[#10B981]">
                ⊕ Contributor earns
              </p>
              <p className="font-mono-tabular text-3xl font-bold text-white">
                83%
              </p>
              <p className="text-xs text-slate-400">Direct solution award</p>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-[#06B6D4]">
                ✓ Validator earns
              </p>
              <p className="font-mono-tabular text-3xl font-bold text-white">
                5%
              </p>
              <p className="text-xs text-slate-400">Clinical QA verification</p>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-[#F4A724]">
                ◎ Platform fee
              </p>
              <p className="font-mono-tabular text-3xl font-bold text-white">
                12%
              </p>
              <p className="text-xs text-slate-400">Escrow &amp; infrastructure</p>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 space-y-1">
              <p className="text-xs font-semibold text-slate-300">
                🌍 Currencies
              </p>
              <p className="font-mono-tabular text-3xl font-bold text-white">
                ₹ · $
              </p>
              <p className="text-xs text-amber-300">INR live · USD soon</p>
            </div>
          </div>

          {/* Example Breakdown Card */}
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#06B6D4]">
                Escrow Breakdown Example
              </p>
              <h3 className="font-display text-2xl font-bold text-white">
                ⊕ Colab of ₹10,000{' '}
                <span className="text-sm font-mono-tabular font-normal text-slate-400">
                  (~{formatUsdEquivalent(10000, usdRate)})
                </span>
              </h3>
              <p className="text-sm text-slate-400">
                Funds remain safely escrowed until the Challenge Owner accepts
                the final engineering deliverable.
              </p>
            </div>

            <div className="space-y-2.5 text-sm font-mono-tabular">
              <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-emerald-950/40 border border-emerald-800/40">
                <span className="font-sans text-emerald-200">
                  Contributor receives (83%)
                </span>
                <span className="font-bold text-emerald-400">₹8,300</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-800/70 border border-slate-700/60">
                <span className="font-sans text-slate-200">
                  Validator receives (5%)
                </span>
                <span className="font-bold text-[#06B6D4]">₹500</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-800/40 border border-slate-800">
                <span className="font-sans text-slate-300">
                  Platform fee (12%)
                </span>
                <span className="font-bold text-slate-200">₹1,200</span>
              </div>
            </div>
          </div>

          {/* Payment Gateways Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  🇮🇳 Razorpay — India
                </p>
                <p className="text-xs text-slate-300">
                  UPI · Cards · Net Banking · Wallets in ₹ INR
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-400 whitespace-nowrap">
                ● Active
              </span>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-amber-500/30 p-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  🌍 Stripe — International
                </p>
                <p className="text-xs text-slate-300">
                  Cards · Apple Pay · Google Pay in $ USD
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStripeModal(true)}
                className="text-xs font-semibold text-[#F4A724] hover:underline whitespace-nowrap cursor-pointer"
              >
                Coming Soon · Notify me →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — PART OF THE SUNMEDX ECOSYSTEM */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F8FAFC] dark:bg-[#0B1120] border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Part of the SunMedX Ecosystem
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Connected tools across biomedical maintenance, enterprise asset ops,
              and clinical intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ecosystemItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className={`rounded-xl p-5 border transition-colors ${
                    item.current
                      ? 'bg-white dark:bg-[#111827] border-[#06B6D4] ring-1 ring-[#06B6D4]/30'
                      : item.isAcademy
                      ? 'bg-white dark:bg-[#111827] border-[#7C3AED]/40 ring-1 ring-[#7C3AED]/20'
                      : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        item.current
                          ? 'bg-[#06B6D4]/15 text-[#0891B2] dark:text-[#06B6D4]'
                          : item.isAcademy
                          ? 'bg-[#EDE9FE] dark:bg-[#7C3AED]/20 text-[#7C3AED] dark:text-[#C4B5FD]'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    {item.current && (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#0891B2] dark:text-[#06B6D4]">
                        You are here
                      </span>
                    )}
                    {item.isAcademy && onOpenAcademy && (
                      <button
                        type="button"
                        onClick={onOpenAcademy}
                        className="text-[11px] font-bold text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                      >
                        Open Academy →
                      </button>
                    )}
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5 — TESTIMONIALS */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-[#070B14] border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Trusted by Biomedical &amp; Clinical Engineers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <blockquote
                key={t.author}
                className="rounded-xl bg-[#F8FAFC] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5"
              >
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="pt-3 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.author}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.role}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6 — CTA BANNER */}
      <section
        className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 text-white"
        style={{
          background:
            'linear-gradient(135deg, #0F172A 0%, #0C4A6E 50%, #164E63 100%)',
        }}
      >
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h2
            className="font-display text-2xl sm:text-4xl font-bold text-white"
            style={{ textWrap: 'balance' }}
          >
            Ready to contribute your expertise?
          </h2>
          <p className="text-sm sm:text-base text-white/80">
            Join 500+ biomedical professionals on SunMedX Colab
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => focusAuthMode('signup')}
              className="h-11 px-6 rounded-lg bg-[#F4A724] hover:bg-[#e59816] text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-transform hover:scale-[1.02] cursor-pointer"
            >
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExploreColabs}
              className="h-11 px-6 rounded-lg border border-white/40 hover:bg-white/10 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Explore Colabs
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <BrandMark className="w-8 h-8 shrink-0" />
                <span className="font-display font-bold text-base text-white">
                  SunMedX Colab
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Where biomedical expertise meets recognition.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-slate-400">
                Platform
              </p>
              <ul className="space-y-2">
                <li>
                  <a href="#top" className="hover:text-white transition-colors">
                    Home
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onExploreColabs}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Explore Colabs
                  </button>
                </li>
                {onOpenAcademy && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenAcademy}
                      className="hover:text-[#C4B5FD] transition-colors cursor-pointer"
                    >
                      SunMedX Academy
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() => focusAuthMode('signup')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Create Account
                  </button>
                </li>
                <li>
                  <a
                    href="#recognition"
                    className="hover:text-white transition-colors"
                  >
                    Pricing
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-slate-400">
                Legal
              </p>
              <ul className="space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('privacy')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('terms')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Terms
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('refund')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Refund Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('about')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-slate-400">
                Contact
              </p>
              <p className="text-white font-medium">krishnadigitalai@gmail.com</p>
              <p className="text-slate-400">Mumbai, India</p>
              <p className="text-slate-400">
                Part of the SunMedX ecosystem by Krishna Digital AI
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>© 2026 SunMedX Colab · Krishna Digital AI · All rights reserved</p>
            <p>
              🇮🇳 Payments: Razorpay (India) · 🌍 Stripe (International · Coming
              Soon)
            </p>
          </div>
        </div>
      </footer>

      {/* International Stripe Waitlist Modal */}
      <StripeComingSoonModal
        isOpen={showStripeModal}
        defaultEmail={email}
        region={userRegion}
        source="landing"
        onClose={() => setShowStripeModal(false)}
        onSuccessToast={onToast}
      />

      {/* Legal & About Modal */}
      {legalTopic && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in">
            <div className="bg-[#0F172A] px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#06B6D4]" />
                <h3
                  id="legal-modal-title"
                  className="font-display font-bold text-base text-white"
                >
                  {LEGAL_COPY[legalTopic].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalTopic(null)}
                aria-label="Close legal dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {LEGAL_COPY[legalTopic].body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setLegalTopic(null)}
                  className="h-9 px-4 rounded-lg bg-[#06B6D4] text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
