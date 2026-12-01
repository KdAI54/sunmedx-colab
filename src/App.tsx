import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import type {
  AcademyCertificate,
  AcademyCourse,
  AcademyEnrollment,
  AIDepth,
  AIEngineId,
  AIOutputType,
  Colab,
  ColabDraft,
  ColabStatus,
  Deliverable,
  EmailBroadcast,
  EmailLog,
  EmailTemplateKey,
  Hypothesis,
  Insight,
  InsightType,
  LearningPath,
  LinkedResource,
  NotificationItem,
  Organization,
  PaymentRecord,
  PlatformConfig,
  ScreenRoute,
  UserProfile,
  UserRole,
  WhatsAppBroadcast,
  WhatsAppLog,
  WhatsAppTemplateKey,
  WorkspaceTab,
} from './types/colab';
import {
  DEFAULT_PLATFORM_CONFIG,
  DEFAULT_PROFILE,
  formatINR,
  getInitials,
  INITIAL_COLABS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORGANIZATIONS,
} from './data/seedData';
import { INITIAL_ACADEMY_COURSES } from './data/academyData';
import { auth, db, googleProvider, isFirebaseConfigured } from './lib/firebase';
import {
  acceptDeliverableAndReleaseBounty,
  addAIHypothesis,
  addColabHypothesis,
  addColabInsight,
  adminDeleteColab,
  adminMarkPayoutCompleted,
  adminUpdateColab,
  adminUpdatePlatformConfig,
  createColabWithEscrow,
  deleteAcademyCourse,
  deleteColabHypothesis,
  enrollInAcademyCourse,
  ensureUserProfile,
  fetchOptedInPhonesForAdmin,
  fetchUserEmailOptStatusForAdmin,
  listenToAcademyCourses,
  listenToAllUsersForAdmin,
  listenToColabs,
  listenToColabWorkspace,
  listenToEmailBroadcasts,
  listenToEmailLogs,
  listenToOrganizations,
  listenToPayments,
  listenToPlatformConfig,
  listenToUserCertificates,
  listenToUserEnrollments,
  listenToUserNotifications,
  listenToWhatsAppBroadcasts,
  listenToWhatsAppLogs,
  logEmailAlert,
  logWhatsAppBroadcast,
  logWhatsAppEvent,
  markNotificationRead,
  rejectColabDeliverable,
  saveAcademyCourse,
  saveOrganizationAndResources,
  seedAcademyCoursesIfEmpty,
  seedInitialFirestoreData,
  setPendingSignupMeta,
  submitColabDeliverable,
  toggleHypothesisUpvote,
  updateEnrollmentProgress,
  updateUserProfileInDb,
} from './lib/db';
import { handleFirestoreError, OperationType } from './lib/firestoreErrors';
import { AI_ENGINES, solveColabWithAIRequest } from './lib/aiSolve';
import { sendWhatsAppViaProxy, WA_TEMPLATES } from './lib/whatsapp';
import {
  BREVO_PUBLIC_CONFIG,
  calculateDaysLeft,
  EMAIL_TEMPLATES,
  formatCurrencyINR,
  formatDateIN,
  formatNumericINR,
  formatTimestampIN,
  sendEmailViaProxy,
} from './lib/emailAlerts';
import { AppShell } from './components/AppShell';
import { HomeFeed } from './components/HomeFeed';
import { CreateColab, type NewColabPayload } from './components/CreateColab';
import { ColabWorkspace } from './components/ColabWorkspace';
import { AcademyScreen } from './components/AcademyScreen';
import { AlertsScreen } from './components/AlertsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { SetupWizard } from './components/SetupWizard';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';

const STORAGE_KEYS = {
  darkMode: 'sunmedx_dark_mode',
  draft: 'sunmedx_colab_draft_v1',
  joined: 'sunmedx_joined_colabs_v1',
};

const GUEST_PREVIEW_PROFILE: UserProfile = {
  ...DEFAULT_PROFILE,
  uid: 'guest-preview',
  name: 'Guest Specialist',
  email: '',
  role: 'contributor',
  availableBalance: 0,
  pendingPayouts: 0,
  totalWithdrawn: 0,
  baseCreated: 0,
  baseSolved: 0,
  baseEarned: 0,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.darkMode) === 'true';
    } catch {
      return false;
    }
  });

  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserProfile>(GUEST_PREVIEW_PROFILE);

  const [colabs, setColabs] = useState<Colab[]>(INITIAL_COLABS);
  const [workspaceHypotheses, setWorkspaceHypotheses] = useState<Hypothesis[]>([]);
  const [workspaceInsights, setWorkspaceInsights] = useState<Insight[]>([]);
  const [workspaceDeliverables, setWorkspaceDeliverables] = useState<Deliverable[]>([]);

  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [organizations, setOrganizations] = useState<Organization[]>(
    INITIAL_ORGANIZATIONS
  );
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(
    DEFAULT_PLATFORM_CONFIG
  );

  const [academyCourses, setAcademyCourses] = useState<AcademyCourse[]>(
    INITIAL_ACADEMY_COURSES
  );
  const [academyEnrollments, setAcademyEnrollments] = useState<
    AcademyEnrollment[]
  >([]);
  const [academyCertificates, setAcademyCertificates] = useState<
    AcademyCertificate[]
  >([]);
  const [whatsappLogs, setWhatsappLogs] = useState<WhatsAppLog[]>([]);
  const [whatsappBroadcasts, setWhatsappBroadcasts] = useState<
    WhatsAppBroadcast[]
  >([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [emailBroadcasts, setEmailBroadcasts] = useState<EmailBroadcast[]>([]);

  const [draft, setDraft] = useState<ColabDraft | null>(() =>
    readStorage<ColabDraft | null>(STORAGE_KEYS.draft, null)
  );
  const [joinedColabIds, setJoinedColabIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.joined, [])
  );

  const initialDeepLinkAcademy =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).get('view') === 'academy' ||
      window.location.hash === '#academy');

  const [screen, setScreen] = useState<ScreenRoute>(
    initialDeepLinkAcademy ? 'academy' : 'home'
  );
  const [selectedColabId, setSelectedColabId] = useState<string>(
    INITIAL_COLABS[0].id
  );
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('problem');
  const [isFeedLoading, setIsFeedLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [showGuestExplorer, setShowGuestExplorer] = useState<boolean>(
    initialDeepLinkAcademy
  );
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  const showToast = useCallback((msg: string, durationMs = 3400) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, durationMs);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(STORAGE_KEYS.darkMode, String(isDark));
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  // Persist draft and joined IDs
  useEffect(() => {
    try {
      if (draft) {
        window.localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(draft));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.draft);
      }
    } catch {
      // ignore
    }
  }, [draft]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.joined,
        JSON.stringify(joinedColabIds)
      );
    } catch {
      // ignore
    }
  }, [joinedColabIds]);

  // Network online/offline detection
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setIsAuthenticated(false);
      setIsFeedLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setIsAuthenticated(false);
        setProfile(GUEST_PREVIEW_PROFILE);
        setColabs(INITIAL_COLABS);
        setNotifications(INITIAL_NOTIFICATIONS);
        setOrganizations(INITIAL_ORGANIZATIONS);
        setPayments([]);
        setAdminUsers([]);
        setAcademyCourses(INITIAL_ACADEMY_COURSES);
        setAcademyEnrollments([]);
        setAcademyCertificates([]);
        setWhatsappLogs([]);
        setWhatsappBroadcasts([]);
        setPlatformConfig(DEFAULT_PLATFORM_CONFIG);
        setIsFeedLoading(false);
        return;
      }

      try {
        const { profile: resolvedProfile, isNewUser } =
          await ensureUserProfile(fbUser);
        setProfile(resolvedProfile);
        setIsAuthenticated(true);

        if (resolvedProfile.status === 'suspended') {
          showToast(
            'Your account is currently suspended. Contact a SunMedX administrator.'
          );
        } else if (isNewUser) {
          setScreen('wizard');
        }

        if (resolvedProfile.role === 'superadmin') {
          await seedInitialFirestoreData(fbUser, resolvedProfile.role);
          await seedAcademyCoursesIfEmpty(resolvedProfile.role);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        showToast('Signed in, but failed to load full profile.');
      } finally {
        setIsFeedLoading(false);
      }
    });

    return () => unsubscribe();
  }, [showToast]);

  // Real-time Firestore listeners when authenticated
  useEffect(() => {
    if (!isAuthenticated || !profile.uid || profile.uid === 'guest-preview') {
      return;
    }

    setIsFeedLoading(true);
    const unsubs: Array<() => void> = [];

    unsubs.push(
      listenToColabs(profile.uid, profile.role, (nextColabs) => {
        setColabs(nextColabs);
        setIsFeedLoading(false);
      })
    );
    unsubs.push(
      listenToUserNotifications(profile.uid, (items) => {
        setNotifications(items);
      })
    );
    unsubs.push(
      listenToOrganizations((orgs) => {
        setOrganizations(orgs);
      })
    );
    unsubs.push(
      listenToPayments(profile.uid, profile.role, (pays) => {
        setPayments(pays);
      })
    );
    unsubs.push(
      listenToPlatformConfig((cfg) => {
        setPlatformConfig(cfg);
      })
    );
    unsubs.push(
      listenToAcademyCourses(profile.role, (courses) => {
        setAcademyCourses(courses);
      })
    );
    unsubs.push(
      listenToUserEnrollments(profile.uid, profile.role, (list) => {
        setAcademyEnrollments(list);
      })
    );
    unsubs.push(
      listenToUserCertificates(profile.uid, profile.role, (certs) => {
        setAcademyCertificates(certs);
      })
    );
    unsubs.push(
      listenToWhatsAppLogs(profile.uid, profile.role, (logs) => {
        setWhatsappLogs(logs);
      })
    );
    unsubs.push(
      listenToEmailLogs(profile.uid, profile.role, (logs) => {
        setEmailLogs(logs);
      })
    );

    if (profile.role === 'superadmin' || profile.role === 'orgadmin') {
      unsubs.push(
        listenToAllUsersForAdmin((list) => {
          setAdminUsers(list);
        })
      );
    } else {
      setAdminUsers([]);
    }

    if (profile.role === 'superadmin') {
      unsubs.push(
        listenToWhatsAppBroadcasts(profile.role, (items) => {
          setWhatsappBroadcasts(items);
        })
      );
      unsubs.push(
        listenToEmailBroadcasts(profile.role, (items) => {
          setEmailBroadcasts(items);
        })
      );
    } else {
      setWhatsappBroadcasts([]);
      setEmailBroadcasts([]);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isAuthenticated, profile.uid, profile.role]);

  // Real-time Workspace subcollection listeners for active Colab
  const baseSelectedColab = useMemo(
    () => colabs.find((c) => c.id === selectedColabId) ?? colabs[0] ?? null,
    [colabs, selectedColabId]
  );

  useEffect(() => {
    if (
      !isAuthenticated ||
      screen !== 'workspace' ||
      !baseSelectedColab?.id ||
      !profile.uid ||
      profile.uid === 'guest-preview'
    ) {
      setWorkspaceHypotheses([]);
      setWorkspaceInsights([]);
      setWorkspaceDeliverables([]);
      return;
    }

    const unsub = listenToColabWorkspace(
      baseSelectedColab.id,
      profile.uid,
      baseSelectedColab.ownerId,
      profile.role,
      {
        onHypotheses: setWorkspaceHypotheses,
        onInsights: setWorkspaceInsights,
        onDeliverables: setWorkspaceDeliverables,
      }
    );

    return () => unsub();
  }, [
    isAuthenticated,
    screen,
    baseSelectedColab?.id,
    baseSelectedColab?.ownerId,
    profile.uid,
    profile.role,
  ]);

  // Hydrate colabs with joined status and active workspace subcollections
  const enrichedColabs = useMemo(() => {
    return colabs.map((c) => {
      const joinedByMe = c.isOwner || joinedColabIds.includes(c.id);
      if (isAuthenticated && c.id === baseSelectedColab?.id && screen === 'workspace') {
        return {
          ...c,
          joinedByMe,
          hypotheses: workspaceHypotheses,
          insights: workspaceInsights,
          deliverables: workspaceDeliverables,
        };
      }
      return {
        ...c,
        joinedByMe,
      };
    });
  }, [
    colabs,
    joinedColabIds,
    isAuthenticated,
    baseSelectedColab?.id,
    screen,
    workspaceHypotheses,
    workspaceInsights,
    workspaceDeliverables,
  ]);

  const activeColab =
    enrichedColabs.find((c) => c.id === selectedColabId) ??
    enrichedColabs[0] ??
    null;

  const mapAuthError = (error: unknown): string | null => {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    const msg = error instanceof Error ? error.message : String(error);

    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      msg.includes('popup-closed-by-user')
    ) {
      return null;
    }

    if (code === 'auth/unauthorized-domain') {
      return `Domain "${window.location.hostname}" is not authorized. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (code === 'auth/popup-blocked') {
      return 'Sign-in popup was blocked by your browser. Please allow popups or sign in with Email & Password below.';
    }
    if (
      code === 'auth/invalid-api-key' ||
      code === 'auth/api-key-not-valid' ||
      msg.includes('api-key-not-valid')
    ) {
      return 'Firebase API key is invalid or blocked by referrer/API restrictions in Google Cloud Console.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'This sign-in provider is not enabled yet in Firebase Console → Authentication → Sign-in method.';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'Invalid email or password. Double-check your credentials or click Forgot password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Switch to the Sign In tab.';
    }
    if (code === 'auth/weak-password') {
      return 'Password is too weak. Use at least 6 characters.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    return `Authentication failed${code ? ` (${code})` : ''}: ${msg}`;
  };

  const handleOpenSignIn = () => {
    setAuthError(null);
    setAuthInfo(null);
    setIsAuthModalOpen(true);
  };

  const handleGoogleSignIn = async () => {
    if (!isFirebaseConfigured || !auth) {
      setAuthError(
        'Firebase API key is not configured. Set FIREBASE_API_KEY in Cloudflare Worker Variables or VITE_FIREBASE_API_KEY in build settings.'
      );
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsAuthModalOpen(false);
      showToast('Welcome to SunMedX Colab');
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      if (mapped) {
        console.error('Google sign-in error:', error);
        setAuthError(mapped);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      setAuthError(
        'Firebase API key is not configured. Set FIREBASE_API_KEY in Cloudflare Worker Variables or VITE_FIREBASE_API_KEY in build settings.'
      );
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setIsAuthModalOpen(false);
      showToast('Welcome back to SunMedX Colab');
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      if (mapped) {
        console.error('Email sign-in error:', error);
        setAuthError(mapped);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailSignUp = async (
    name: string,
    email: string,
    password: string,
    title?: string
  ) => {
    if (!isFirebaseConfigured || !auth) {
      setAuthError(
        'Firebase API key is not configured. Set FIREBASE_API_KEY in Cloudflare Worker Variables or VITE_FIREBASE_API_KEY in build settings.'
      );
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    setPendingSignupMeta({ name, title });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      try {
        await updateUserProfileInDb(
          cred.user.uid,
          { name, ...(title ? { title } : {}) },
          false
        );
        setProfile((prev) =>
          prev.uid === cred.user.uid
            ? { ...prev, name, ...(title ? { title } : {}) }
            : prev
        );
      } catch {
        // ensureUserProfile will persist pendingSignupMeta on initial doc creation
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // non-blocking
      }
      setIsAuthModalOpen(false);
      showToast('Account created! Verification email sent.', 5000);
    } catch (error: unknown) {
      setPendingSignupMeta(null);
      const mapped = mapAuthError(error);
      if (mapped) {
        console.error('Email sign-up error:', error);
        setAuthError(mapped);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetPassword = async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      setAuthError(
        'Firebase API key is not configured. Set FIREBASE_API_KEY in Cloudflare Worker Variables or VITE_FIREBASE_API_KEY in build settings.'
      );
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthInfo(`Password reset link sent to ${email}. Check your inbox.`);
    } catch (error: unknown) {
      const mapped = mapAuthError(error);
      if (mapped) setAuthError(mapped);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setShowGuestExplorer(false);
      setScreen('home');
      showToast('Signed out');
    } catch {
      showToast('Unable to sign out right now.');
    }
  };

  const requireAuth = (): boolean => {
    if (!isAuthenticated) {
      showToast('Please sign in to perform this action.');
      handleOpenSignIn();
      return false;
    }
    if (profile.status === 'suspended') {
      showToast('Suspended accounts have read-only access.');
      return false;
    }
    return true;
  };

  const handleNavigate = (next: ScreenRoute) => {
    if (next === 'admin' && profile.role !== 'superadmin' && profile.role !== 'orgadmin') {
      showToast('Administrator access required.');
      return;
    }
    if ((next === 'create' || next === 'wizard') && !isAuthenticated) {
      showToast('Sign in to create or configure your workspace.');
      handleOpenSignIn();
      return;
    }
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenColab = (colabId: string, tab: WorkspaceTab = 'problem') => {
    setSelectedColabId(colabId);
    setWorkspaceTab(tab);
    setScreen('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dispatchWhatsAppNotification = useCallback(
    async (params: {
      templateKey: WhatsAppTemplateKey;
      data: Record<string, string | number>;
      targetUid?: string;
      targetName?: string;
      colabId?: string;
      courseId?: string;
      prefFlag?: 'notifyNewColabs' | 'notifyHypotheses' | 'notifyAwards' | 'notifyAcademy';
    }) => {
      if (!isAuthenticated || !profile.uid || profile.uid === 'guest-preview') {
        return;
      }
      const preview = WA_TEMPLATES[params.templateKey].preview(params.data);
      const isSelfTarget = !params.targetUid || params.targetUid === profile.uid;

      if (isSelfTarget) {
        if (params.prefFlag && profile[params.prefFlag] === false) {
          return;
        }
        if (!profile.whatsappOptIn || !profile.phone) {
          await logWhatsAppEvent({
            template: params.templateKey,
            actorId: profile.uid,
            userId: profile.uid,
            userName: profile.name,
            status: 'queued',
            preview,
            colabId: params.colabId,
            courseId: params.courseId,
          });
          return;
        }
        const res = await sendWhatsAppViaProxy({
          phoneNumber: profile.phone,
          text: preview,
        });
        await logWhatsAppEvent({
          template: params.templateKey,
          actorId: profile.uid,
          userId: profile.uid,
          userName: profile.name,
          status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
          error: res.error,
          preview,
          colabId: params.colabId,
          courseId: params.courseId,
        });
        return;
      }

      if (profile.role === 'superadmin' && params.targetUid) {
        const phones = await fetchOptedInPhonesForAdmin([params.targetUid]);
        if (phones.length > 0) {
          const res = await sendWhatsAppViaProxy({
            phoneNumber: phones[0],
            text: preview,
          });
          await logWhatsAppEvent({
            template: params.templateKey,
            actorId: profile.uid,
            userId: params.targetUid,
            userName: params.targetName,
            status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
            error: res.error,
            preview,
            colabId: params.colabId,
            courseId: params.courseId,
          });
          return;
        }
      }

      await logWhatsAppEvent({
        template: params.templateKey,
        actorId: profile.uid,
        userId: params.targetUid,
        userName: params.targetName,
        status: 'queued',
        preview,
        colabId: params.colabId,
        courseId: params.courseId,
      });
    },
    [isAuthenticated, profile]
  );

  const dispatchEmailNotification = useCallback(
    async (params: {
      templateKey: EmailTemplateKey;
      data: Record<string, string | number>;
      targetUid?: string;
      targetName?: string;
      toEmailOverride?: string;
      colabId?: string;
      courseId?: string;
      prefFlag?: 'notifyNewColabs' | 'notifyHypotheses' | 'notifyAwards' | 'notifyAcademy';
    }) => {
      if (!isAuthenticated || !profile.uid || profile.uid === 'guest-preview') {
        return;
      }
      const tpl = EMAIL_TEMPLATES[params.templateKey];
      if (!tpl) return;

      const subject = tpl.subject(params.data);
      const htmlContent = tpl.html(params.data);

      // Direct admin / explicit email override
      if (params.toEmailOverride) {
        const res = await sendEmailViaProxy({
          toEmail: params.toEmailOverride,
          toName: params.targetName || 'Super Duper Admin',
          subject,
          htmlContent,
          priority: tpl.priority,
        });
        await logEmailAlert({
          template: params.templateKey,
          actorId: profile.uid,
          userId: params.targetUid || profile.uid,
          userName: params.targetName || 'Super Duper Admin',
          toEmail: params.toEmailOverride,
          subject,
          status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
          priority: tpl.priority,
          messageId: res.messageId,
          error: res.error,
          colabId: params.colabId,
          courseId: params.courseId,
          templateData: params.data,
        });
        return;
      }

      const isSelfTarget = !params.targetUid || params.targetUid === profile.uid;
      if (isSelfTarget) {
        if (profile.emailOptOut === true) return;
        if (params.prefFlag && profile[params.prefFlag] === false) return;
        if (!profile.email || !profile.email.includes('@')) return;

        const res = await sendEmailViaProxy({
          toEmail: profile.email,
          toName: profile.name,
          subject,
          htmlContent,
          priority: tpl.priority,
        });
        await logEmailAlert({
          template: params.templateKey,
          actorId: profile.uid,
          userId: profile.uid,
          userName: profile.name,
          toEmail: profile.email,
          subject,
          status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
          priority: tpl.priority,
          messageId: res.messageId,
          error: res.error,
          colabId: params.colabId,
          courseId: params.courseId,
          templateData: params.data,
        });
        return;
      }

      if (profile.role === 'superadmin' && params.targetUid) {
        const userOpt = await fetchUserEmailOptStatusForAdmin(params.targetUid);
        if (userOpt) {
          if (
            userOpt.emailOptOut ||
            (params.prefFlag && userOpt[params.prefFlag] === false)
          ) {
            await logEmailAlert({
              template: params.templateKey,
              actorId: profile.uid,
              userId: params.targetUid,
              userName: params.targetName,
              toEmail: userOpt.email,
              subject,
              status: 'skipped',
              priority: tpl.priority,
              error: 'User opted out of this email category.',
              colabId: params.colabId,
              courseId: params.courseId,
            });
            return;
          }
          const res = await sendEmailViaProxy({
            toEmail: userOpt.email,
            toName: params.targetName || userOpt.email.split('@')[0],
            subject,
            htmlContent,
            priority: tpl.priority,
          });
          await logEmailAlert({
            template: params.templateKey,
            actorId: profile.uid,
            userId: params.targetUid,
            userName: params.targetName,
            toEmail: userOpt.email,
            subject,
            status: res.ok ? 'sent' : res.missingSecret ? 'queued' : 'failed',
            priority: tpl.priority,
            messageId: res.messageId,
            error: res.error,
            colabId: params.colabId,
            courseId: params.courseId,
            templateData: params.data,
          });
          return;
        }
      }

      // Non-superadmin cross-user event: queue cleanly for Super Admin dispatch
      await logEmailAlert({
        template: params.templateKey,
        actorId: profile.uid,
        userId: params.targetUid,
        userName: params.targetName,
        subject,
        status: 'queued',
        priority: tpl.priority,
        colabId: params.colabId,
        courseId: params.courseId,
        templateData: params.data,
      });
    },
    [isAuthenticated, profile]
  );

  // Automated Daily 8 AM Super Admin Digest check
  useEffect(() => {
    if (!isAuthenticated || profile.role !== 'superadmin' || colabs.length === 0) {
      return;
    }
    const now = new Date();
    if (now.getHours() < 8) return;
    const todayKey = now.toISOString().slice(0, 10);
    try {
      if (window.localStorage.getItem('sunmedx_daily_digest_date') === todayKey) {
        return;
      }
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        if (window.localStorage.getItem('sunmedx_daily_digest_date') === todayKey) {
          return;
        }
        window.localStorage.setItem('sunmedx_daily_digest_date', todayKey);
      } catch {
        return;
      }

      const awardedCount = colabs.filter((c) => c.status === 'Closed').length;
      const totalRec = colabs
        .filter((c) => c.status === 'Closed')
        .reduce((s, c) => s + c.bounty, 0);
      const pendingPayouts = payments.filter(
        (p) => p.status === 'payout_pending'
      ).length;
      const disputes = colabs.filter((c) => Boolean(c.disputeNotes)).length;

      void dispatchEmailNotification({
        templateKey: 'superadmin_digest',
        toEmailOverride: BREVO_PUBLIC_CONFIG.adminEmail,
        targetName: 'Super Duper Admin',
        data: {
          date: formatDateIN(now),
          newUsers: Math.max(adminUsers.length, 1),
          newColabs: colabs.length,
          awarded: awardedCount,
          totalRecognition: formatCurrencyINR(totalRec),
          enrollments: academyEnrollments.length,
          emailsSent: emailLogs.filter((l) => l.status === 'sent').length,
          revenue: formatCurrencyINR(Math.round(totalRec * 0.12)),
          pendingPayouts,
          disputes,
          failedEmails: emailLogs.filter((l) => l.status === 'failed').length,
        },
      });
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [
    isAuthenticated,
    profile.role,
    colabs,
    payments,
    adminUsers.length,
    academyEnrollments.length,
    emailLogs,
    dispatchEmailNotification,
  ]);

  const handlePublishColab = async (payload: NewColabPayload) => {
    if (!requireAuth()) return;
    const colabId = `colab_${Date.now()}`;
    await createColabWithEscrow({
      colabId,
      profile,
      title: payload.title,
      domain: payload.domain,
      description: payload.description,
      deliverableCriteria: payload.deliverableCriteria,
      bounty: payload.bounty,
      deadlineDate: payload.deadlineDate,
      tags: payload.tags,
      allowTeamCollaboration: payload.allowTeamCollaboration,
      requireNda: payload.requireNda,
      attachmentName: payload.attachmentName,
      attachmentSize: payload.attachmentSize,
      razorpayPaymentId: payload.razorpayPaymentId,
      platformConfig,
    });
    void dispatchWhatsAppNotification({
      templateKey: 'colab_created',
      prefFlag: 'notifyNewColabs',
      colabId,
      data: {
        userName: profile.name,
        colabTitle: payload.title,
        domain: payload.domain,
        recognitionAmount: payload.bounty.toLocaleString('en-IN'),
        deadline: payload.deadlineDate || 'Flexible',
      },
    });
    void dispatchEmailNotification({
      templateKey: 'colab_created',
      prefFlag: 'notifyNewColabs',
      colabId,
      data: {
        ownerName: profile.name,
        colabTitle: payload.title,
        colabId,
        domain: payload.domain,
        recognitionAmount: formatNumericINR(payload.bounty),
        deadline: formatDateIN(payload.deadlineDate || 'Flexible'),
        tags: payload.tags.join(' · '),
      },
    });
    setDraft(null);
    setSelectedColabId(colabId);
    setWorkspaceTab('problem');
    setScreen('home');
    showToast(`Published "${payload.title}" (${formatINR(payload.bounty)})`);
  };

  const handleShareColab = async (colab: Colab) => {
    const shareUrl = `${window.location.origin}/?colab=${encodeURIComponent(colab.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Colab link copied to clipboard');
    } catch {
      showToast(`Share ID: ${colab.id}`);
    }
  };

  const handleToggleJoin = async (colabId: string) => {
    if (!requireAuth()) return;
    const target = colabs.find((c) => c.id === colabId);
    if (!target || target.status === 'Closed' || target.status === 'Suspended') {
      return;
    }

    const joining = !joinedColabIds.includes(colabId);
    const nextJoined = joining
      ? Array.from(new Set([...joinedColabIds, colabId]))
      : joinedColabIds.filter((id) => id !== colabId);
    setJoinedColabIds(nextJoined);

    const userInit = getInitials(profile.name);
    const nextInitials = joining
      ? Array.from(new Set([userInit, ...target.contributorInitials])).slice(0, 6)
      : target.contributorInitials;
    const nextCount = Math.max(1, target.contributorsCount + (joining ? 1 : -1));

    try {
      await updateDoc(doc(db, 'colabs', colabId), {
        contributorsCount: nextCount,
        contributorInitials: nextInitials,
        updatedAt: serverTimestamp(),
      });
      if (joining && target.ownerId && target.ownerId !== profile.uid) {
        void dispatchWhatsAppNotification({
          templateKey: 'contributor_joined',
          targetUid: target.ownerId,
          targetName: target.ownerName,
          colabId,
          data: {
            ownerName: target.ownerName,
            contributorName: profile.name,
            contributorRole: profile.title,
            colabTitle: target.title,
          },
        });
        void dispatchEmailNotification({
          templateKey: 'contributor_joined',
          targetUid: target.ownerId,
          targetName: target.ownerName,
          prefFlag: 'notifyNewColabs',
          colabId,
          data: {
            ownerName: target.ownerName,
            contributorName: profile.name,
            contributorRole: profile.title || 'Biomedical Professional',
            institution: profile.institution || '',
            colabTitle: target.title,
            colabId,
            contributorCount: nextCount,
          },
        });
      }
      showToast(joining ? 'Joined Colab team' : 'Left Colab team');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `colabs/${colabId}`);
    }
  };

  const handleAddHypothesis = async (colabId: string, content: string) => {
    if (!requireAuth()) return;
    await addColabHypothesis(colabId, profile, content);
    const target = enrichedColabs.find((c) => c.id === colabId);
    if (target && target.ownerId !== profile.uid) {
      void dispatchWhatsAppNotification({
        templateKey: 'hypothesis_added',
        targetUid: target.ownerId,
        targetName: target.ownerName,
        colabId,
        data: {
          ownerName: target.ownerName,
          contributorName: profile.name,
          contributorRole: profile.title,
          colabTitle: target.title,
          hypothesisPreview: content,
        },
      });
      void dispatchEmailNotification({
        templateKey: 'hypothesis_added',
        targetUid: target.ownerId,
        targetName: target.ownerName,
        prefFlag: 'notifyHypotheses',
        colabId,
        data: {
          ownerName: target.ownerName,
          contributorName: profile.name,
          contributorRole: profile.title || 'Contributor',
          colabTitle: target.title,
          colabId,
          hypothesisPreview: content.slice(0, 180),
          timestamp: formatTimestampIN(new Date()),
        },
      });
    }
    showToast('Hypothesis posted to workspace');
  };

  const handleSolveWithAI = async (
    colab: Colab,
    params: {
      engine: AIEngineId;
      model: string;
      autoFallback: boolean;
      outputType: AIOutputType;
      depth: AIDepth;
      extraContext: string;
    }
  ) => {
    if (!requireAuth()) return;
    const result = await solveColabWithAIRequest({
      colab,
      engine: params.engine,
      model: params.model,
      autoFallback: params.autoFallback,
      outputType: params.outputType,
      depth: params.depth,
      extraContext: params.extraContext,
    });
    await addAIHypothesis({
      colab,
      profile,
      aiEngine: params.engine,
      aiEngineName: result.modelLabel || AI_ENGINES[params.engine].name,
      outputType: params.outputType,
      depth: params.depth,
      content: result.content,
    });
    void dispatchWhatsAppNotification({
      templateKey: 'ai_solve_complete',
      prefFlag: 'notifyHypotheses',
      colabId: colab.id,
      data: {
        userName: profile.name,
        aiEngine: result.modelLabel || AI_ENGINES[params.engine].name,
        colabTitle: colab.title,
        outputType: params.outputType.replace('_', ' '),
      },
    });
    void dispatchEmailNotification({
      templateKey: 'ai_solve_complete',
      prefFlag: 'notifyHypotheses',
      colabId: colab.id,
      data: {
        userName: profile.name,
        aiEngine: AI_ENGINES[params.engine].name,
        aiEngineName: result.modelLabel || AI_ENGINES[params.engine].name,
        colabTitle: colab.title,
        colabId: colab.id,
        outputType: params.outputType.replace('_', ' '),
        depth: params.depth,
        timestamp: formatTimestampIN(new Date()),
      },
    });
    setWorkspaceTab('hypotheses');
    showToast(
      result.fallbackFrom
        ? `✨ ${result.modelLabel} posted analysis (auto-switched from busy model)`
        : `✨ ${result.modelLabel} analysis posted!`
    );
  };

  const handleToggleUpvote = async (colabId: string, hypothesisId: string) => {
    if (!requireAuth()) return;
    const target = workspaceHypotheses.find((h) => h.id === hypothesisId);
    if (!target) return;
    await toggleHypothesisUpvote(colabId, target, profile.uid);
  };

  const handleDeleteHypothesis = async (
    colabId: string,
    hypothesisId: string
  ) => {
    if (!requireAuth()) return;
    await deleteColabHypothesis(colabId, hypothesisId);
    showToast('Hypothesis removed');
  };

  const handleAddInsight = async (
    colabId: string,
    type: InsightType,
    summary: string,
    url?: string
  ) => {
    if (!requireAuth()) return;
    await addColabInsight(colabId, profile, type, summary, url);
    showToast('Insight added');
  };

  const handleSubmitDeliverable = async (
    colabId: string,
    fileName: string,
    fileSize: string,
    fileUrl: string,
    summary: string
  ) => {
    if (!requireAuth()) return;
    const colab = enrichedColabs.find((c) => c.id === colabId);
    if (!colab) return;
    await submitColabDeliverable({
      colab,
      profile,
      fileName,
      fileSize,
      fileUrl,
      summary,
    });
    if (colab.ownerId !== profile.uid) {
      void dispatchWhatsAppNotification({
        templateKey: 'deliverable_submitted',
        targetUid: colab.ownerId,
        targetName: colab.ownerName,
        colabId,
        data: {
          ownerName: colab.ownerName,
          contributorName: profile.name,
          colabTitle: colab.title,
          fileType: fileName,
          recognitionAmount: colab.bounty.toLocaleString('en-IN'),
        },
      });
      void dispatchEmailNotification({
        templateKey: 'deliverable_submitted',
        targetUid: colab.ownerId,
        targetName: colab.ownerName,
        prefFlag: 'notifyHypotheses',
        colabId,
        data: {
          ownerName: colab.ownerName,
          contributorName: profile.name,
          contributorRole: profile.title || 'Contributor',
          colabTitle: colab.title,
          colabId,
          fileName,
          fileType: fileSize || 'Deliverable',
          summary: summary.slice(0, 240),
          recognitionAmount: formatNumericINR(colab.bounty),
          acceptanceCriteria: colab.deliverableCriteria || 'As specified in workspace',
          daysLeft: calculateDaysLeft(colab.deadlineDate),
          timestamp: formatTimestampIN(new Date()),
        },
      });
    }
    showToast('Deliverable submitted for review');
  };

  const handleReleaseBounty = async (colabId: string, deliverableId: string) => {
    if (!requireAuth()) return;
    const colab = enrichedColabs.find((c) => c.id === colabId);
    const deliverable = workspaceDeliverables.find((d) => d.id === deliverableId);
    if (!colab || !deliverable) return;
    await acceptDeliverableAndReleaseBounty(colab, deliverable);
    void dispatchWhatsAppNotification({
      templateKey: 'colab_awarded',
      targetUid: deliverable.authorId,
      targetName: deliverable.authorName,
      colabId,
      data: {
        contributorName: deliverable.authorName,
        colabTitle: colab.title,
        recognitionAmount: colab.bounty.toLocaleString('en-IN'),
        ownerName: colab.ownerName,
      },
    });
    const netAward = Math.round(colab.bounty * 0.83);
    void dispatchEmailNotification({
      templateKey: 'colab_awarded',
      targetUid: deliverable.authorId,
      targetName: deliverable.authorName,
      prefFlag: 'notifyAwards',
      colabId,
      data: {
        contributorName: deliverable.authorName,
        colabTitle: colab.title,
        colabId,
        recognitionAmount: formatNumericINR(colab.bounty),
        payoutAmount: formatNumericINR(netAward),
        ownerName: colab.ownerName,
        ownerRole: colab.ownerRole || 'Problem Owner',
        awardDate: formatDateIN(new Date()),
        reputationScore: 'Top Solver (+150)',
      },
    });
    void dispatchEmailNotification({
      templateKey: 'superadmin_digest',
      toEmailOverride: BREVO_PUBLIC_CONFIG.adminEmail,
      targetName: 'Super Duper Admin',
      colabId,
      data: {
        date: formatDateIN(new Date()),
        alertType: '⊕ Colab Awarded',
        colabTitle: colab.title,
        amount: formatCurrencyINR(colab.bounty),
        winner: deliverable.authorName,
        newUsers: adminUsers.length || 1,
        newColabs: colabs.length,
        awarded: colabs.filter((c) => c.status === 'Closed').length + 1,
        totalRecognition: formatCurrencyINR(colab.bounty),
        enrollments: academyEnrollments.length,
        emailsSent: emailLogs.filter((l) => l.status === 'sent').length,
        revenue: formatCurrencyINR(Math.round(colab.bounty * 0.12)),
        pendingPayouts: payments.filter((p) => p.status === 'payout_pending').length + 1,
        disputes: colabs.filter((c) => Boolean(c.disputeNotes)).length,
        failedEmails: emailLogs.filter((l) => l.status === 'failed').length,
      },
    });

    // Notify non-winning contributors with encouragement + open Colabs in same domain
    const openSameDomain = enrichedColabs
      .filter((c) => c.id !== colab.id && c.status !== 'Closed' && c.domain === colab.domain)
      .slice(0, 3);
    const nonWinnerMap = new Map<string, string>();
    for (const h of workspaceHypotheses) {
      if (h.authorId !== deliverable.authorId && h.authorId !== colab.ownerId && !h.isAI) {
        nonWinnerMap.set(h.authorId, h.authorName);
      }
    }
    for (const dItem of workspaceDeliverables) {
      if (dItem.authorId !== deliverable.authorId && dItem.authorId !== colab.ownerId) {
        nonWinnerMap.set(dItem.authorId, dItem.authorName);
      }
    }
    for (const [nwUid, nwName] of nonWinnerMap.entries()) {
      void dispatchEmailNotification({
        templateKey: 'colab_not_won',
        targetUid: nwUid,
        targetName: nwName,
        prefFlag: 'notifyAwards',
        colabId,
        data: {
          contributorName: nwName,
          colabTitle: colab.title,
          colabId,
          domain: colab.domain,
          suggested1Title: openSameDomain[0]?.title || `Open ${colab.domain} Audit`,
          suggested2Title: openSameDomain[1]?.title || `Preventive Maintenance SOP (${colab.domain})`,
          suggested3Title: openSameDomain[2]?.title || `Calibration & Quality Challenge`,
        },
      });
    }
    showToast(`⊕ Colab of ${formatINR(colab.bounty)} awarded!`);
  };

  const handleRejectDeliverable = async (
    colabId: string,
    deliverableId: string,
    reason: string
  ) => {
    if (!requireAuth()) return;
    await rejectColabDeliverable(colabId, deliverableId, reason);
    showToast('Revision feedback sent to contributor');
  };

  const handleOpenNotification = async (
    notifId: string,
    colabId: string,
    targetTab: WorkspaceTab
  ) => {
    if (isAuthenticated && profile.uid !== 'guest-preview') {
      try {
        await markNotificationRead(profile.uid, notifId);
      } catch {
        // ignore if already read
      }
    } else {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
    }
    handleOpenColab(colabId, targetTab);
  };

  const handleMarkAllRead = async () => {
    if (isAuthenticated && profile.uid !== 'guest-preview') {
      const unread = notifications.filter((n) => !n.read);
      await Promise.all(
        unread.map((n) => markNotificationRead(profile.uid, n.id))
      );
    } else {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  };

  const handleSaveProfile = async (updated: UserProfile) => {
    if (!requireAuth()) return;
    await updateUserProfileInDb(profile.uid, updated, false);
    setProfile(updated);
    showToast('Profile updated');
  };

  const handleUpdateUserRole = async (uid: string, role: UserRole) => {
    if (!requireAuth()) return;
    await updateUserProfileInDb(uid, { role }, true);
    if (uid === profile.uid) {
      setProfile((prev) => ({ ...prev, role }));
    }
    showToast(`User role updated to ${role}`);
  };

  const handleToggleUserStatus = async (
    uid: string,
    status: 'active' | 'suspended'
  ) => {
    if (!requireAuth()) return;
    await updateUserProfileInDb(uid, { status }, true);
    showToast(`User status set to ${status}`);
  };

  const handleAdminUpdateColab = async (
    colabId: string,
    updates: Partial<{
      status: ColabStatus;
      featured: boolean;
      disputeNotes: string;
    }>
  ) => {
    if (!requireAuth()) return;
    await adminUpdateColab(colabId, updates);
    showToast('Colab updated');
  };

  const handleAdminDeleteColab = async (colabId: string) => {
    if (!requireAuth()) return;
    await adminDeleteColab(colabId);
    if (selectedColabId === colabId) {
      setScreen('home');
    }
    showToast('Colab permanently deleted');
  };

  const handleCreateOrg = async (params: {
    name: string;
    type: Organization['type'];
    adminEmail: string;
    teamSize: number;
  }) => {
    if (!requireAuth()) return;
    const orgId = await saveOrganizationAndResources({
      name: params.name,
      type: params.type,
      adminId: profile.uid,
      adminEmail: params.adminEmail,
      brandColor: '#06B6D4',
      teamSize: params.teamSize,
      linkedResources: [],
    });
    if (!profile.orgId) {
      await updateUserProfileInDb(profile.uid, { orgId }, false);
      setProfile((prev) => ({ ...prev, orgId }));
    }
    showToast(`Organization "${params.name}" created`);
  };

  const handleMarkPayoutCompleted = async (paymentId: string) => {
    if (!requireAuth()) return;
    await adminMarkPayoutCompleted(paymentId);
    const pay = payments.find((p) => p.id === paymentId);
    if (pay && pay.payeeId) {
      void dispatchWhatsAppNotification({
        templateKey: 'payout_processed',
        targetUid: pay.payeeId,
        targetName: pay.payeeName || 'Specialist',
        colabId: pay.colabId,
        data: {
          userName: pay.payeeName || 'Specialist',
          amount: pay.contributorPayout.toLocaleString('en-IN'),
          bankName: 'UPI / NEFT',
          utr: pay.razorpayPaymentId || paymentId,
        },
      });
      void dispatchEmailNotification({
        templateKey: 'payout_processed',
        targetUid: pay.payeeId,
        targetName: pay.payeeName || 'Specialist',
        prefFlag: 'notifyAwards',
        colabId: pay.colabId,
        data: {
          contributorName: pay.payeeName || 'Specialist',
          amount: formatNumericINR(pay.contributorPayout),
          bankName: 'UPI / NEFT',
          utrNumber: pay.razorpayPaymentId || paymentId,
          processedDate: formatDateIN(new Date()),
          totalEarned: formatNumericINR(pay.contributorPayout),
          totalWithdrawn: formatNumericINR(pay.contributorPayout),
          availableBalance: '0',
        },
      });
    }
    showToast('Recognition award marked as completed');
  };

  const handleSavePlatformConfig = async (next: PlatformConfig) => {
    if (!requireAuth()) return;
    await adminUpdatePlatformConfig(next);
    setPlatformConfig(next);
    showToast('Platform settings saved');
  };

  const handleEnrollAcademyCourse = async (
    course: AcademyCourse,
    method: AcademyEnrollment['paymentMethod'],
    pricePaid: number,
    paymentRef?: string
  ): Promise<AcademyEnrollment | null> => {
    if (!requireAuth()) return null;
    if (method === 'colab_unlock' && pricePaid > 0) {
      if (profile.availableBalance < pricePaid) {
        showToast('Insufficient ⊕ Colab Wallet balance for this enrollment.');
        return null;
      }
      try {
        await updateDoc(doc(db, 'users', profile.uid, 'private', 'info'), {
          availableBalance: profile.availableBalance - pricePaid,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => ({
          ...prev,
          availableBalance: Math.max(0, prev.availableBalance - pricePaid),
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/private/info`);
      }
    }

    const enrollment = await enrollInAcademyCourse({
      profile,
      course,
      paymentMethod: method,
      pricePaid,
      paymentRef,
    });

    void dispatchWhatsAppNotification({
      templateKey: 'academy_enrolled',
      prefFlag: 'notifyAcademy',
      courseId: course.id,
      data: {
        userName: profile.name,
        courseName: course.title,
        moduleCount: course.moduleCount,
        duration: course.duration,
        instructorName: course.instructorName,
      },
    });
    void dispatchEmailNotification({
      templateKey: 'academy_enrolled',
      prefFlag: 'notifyAcademy',
      courseId: course.id,
      data: {
        studentName: profile.name,
        courseName: course.title,
        courseId: course.id,
        instructorName: course.instructorName,
        moduleCount: course.moduleCount,
        duration: course.duration,
        difficulty: course.difficulty,
        fromColab: course.originColabTitle || '',
        firstModuleTitle: course.modules?.[0]?.title || 'Module 1',
        firstModuleDuration: course.modules?.[0]?.duration || '12 mins',
      },
    });
    showToast(`Enrolled in "${course.title}"!`);
    return enrollment;
  };

  const handleEnrollLearningPath = async (
    path: LearningPath,
    matchedCourses: AcademyCourse[]
  ) => {
    if (!requireAuth()) return;
    let count = 0;
    for (const c of matchedCourses) {
      const already = academyEnrollments.some(
        (e) => e.userId === profile.uid && e.courseId === c.id
      );
      if (!already && (c.isFree || c.price === 0)) {
        await handleEnrollAcademyCourse(c, 'free', 0);
        count++;
      }
    }
    showToast(
      count > 0
        ? `Enrolled in ${count} courses from "${path.title}"!`
        : `Path "${path.title}" ready — open any paid course to complete checkout.`
    );
  };

  const handleToggleAcademyModule = async (
    course: AcademyCourse,
    enrollment: AcademyEnrollment,
    moduleId: string,
    completed: boolean
  ) => {
    if (!requireAuth()) return;
    const { progressPercent, certificateIssued } = await updateEnrollmentProgress({
      profile,
      course,
      enrollment,
      moduleId,
      completed,
    });
    if (certificateIssued) {
      void dispatchWhatsAppNotification({
        templateKey: 'certificate_ready',
        prefFlag: 'notifyAcademy',
        courseId: course.id,
        data: {
          userName: profile.name,
          courseName: course.title,
          certificateId: certificateIssued.id,
        },
      });
      void dispatchEmailNotification({
        templateKey: 'certificate_ready',
        prefFlag: 'notifyAcademy',
        courseId: course.id,
        data: {
          studentName: profile.name,
          courseName: course.title,
          certificateId: certificateIssued.id,
          completionDate: formatDateIN(new Date()),
        },
      });
      showToast(`🏆 Certificate unlocked for "${course.title}"!`);
    } else {
      showToast(`Course progress updated (${progressPercent}%)`);
    }
  };

  const handleSubmitColabToPipeline = async (colabId: string) => {
    if (!requireAuth()) return;
    await adminUpdateColab(colabId, { academyPipelineStatus: 'Under Review' });
    showToast('Colab submitted to Academy curriculum pipeline');
  };

  const handleSaveAcademyCourse = async (
    course: Omit<AcademyCourse, 'id' | 'createdAt'> & { id?: string }
  ) => {
    if (!requireAuth()) return;
    const isNew = !course.id;
    const savedId = await saveAcademyCourse(course);
    if (isNew && course.published) {
      await logWhatsAppEvent({
        template: 'new_course_alert',
        actorId: profile.uid,
        userId: profile.uid,
        userName: profile.name,
        status: 'queued',
        courseId: savedId,
        preview: WA_TEMPLATES.new_course_alert.preview({
          userName: 'Specialist',
          courseName: course.title,
          domain: course.domain,
          price: course.isFree ? 0 : course.price,
          instructorName: course.instructorName,
        }),
      });
    }
    showToast(`Course "${course.title}" saved`);
  };

  const handleDeleteAcademyCourse = async (courseId: string) => {
    if (!requireAuth()) return;
    await deleteAcademyCourse(courseId);
    showToast('Academy course deleted');
  };

  const handleUpdateColabPipeline = async (
    colabId: string,
    status: NonNullable<Colab['academyPipelineStatus']>
  ) => {
    if (!requireAuth()) return;
    await adminUpdateColab(colabId, { academyPipelineStatus: status });
    showToast(`Pipeline status updated to ${status}`);
  };

  const handleWizardComplete = async (params: {
    profileUpdates: Partial<UserProfile>;
    orgPayload?: {
      orgId?: string;
      name: string;
      type: Organization['type'];
      adminEmail: string;
      brandColor: string;
      teamSize: number;
      linkedResources: LinkedResource[];
    };
  }) => {
    if (!requireAuth()) return;

    let resolvedOrgId = profile.orgId;
    if (params.orgPayload) {
      resolvedOrgId = await saveOrganizationAndResources({
        orgId: params.orgPayload.orgId,
        name: params.orgPayload.name,
        type: params.orgPayload.type,
        adminId: profile.uid,
        adminEmail: params.orgPayload.adminEmail,
        brandColor: params.orgPayload.brandColor,
        teamSize: params.orgPayload.teamSize,
        linkedResources: params.orgPayload.linkedResources,
      });
    }

    const nextRole =
      profile.role === 'superadmin'
        ? 'superadmin'
        : params.profileUpdates.role && params.profileUpdates.role !== 'superadmin'
        ? params.profileUpdates.role
        : profile.role;

    const mergedUpdates: Partial<UserProfile> = {
      ...params.profileUpdates,
      role: nextRole,
      ...(resolvedOrgId ? { orgId: resolvedOrgId } : {}),
      onboardingCompleted: true,
    };

    await updateUserProfileInDb(profile.uid, mergedUpdates, false);
    setProfile((prev) => ({
      ...prev,
      ...mergedUpdates,
      role: nextRole,
    }));
    showToast('Workspace & SunMedX Ecosystem saved');
  };

  const myOrg = useMemo(
    () =>
      organizations.find(
        (o) =>
          (o.id === profile.orgId && o.adminId === profile.uid) ||
          o.adminId === profile.uid
      ),
    [organizations, profile.orgId, profile.uid]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  const screenTitle =
    screen === 'home'
      ? 'Explore Colabs'
      : screen === 'create'
      ? 'Create New Colab'
      : screen === 'academy'
      ? 'SunMedX Academy'
      : screen === 'workspace'
      ? activeColab?.title ?? 'Colab Workspace'
      : screen === 'alerts'
      ? 'Alerts'
      : screen === 'profile'
      ? 'Profile & Wallet'
      : screen === 'admin'
      ? 'Admin Console'
      : 'SunMedX Setup Wizard';

  if (!isAuthenticated && !showGuestExplorer) {
    return (
      <>
        <LandingPage
          colabs={enrichedColabs}
          isDark={isDark}
          onToggleDark={() => setIsDark((d) => !d)}
          isFirebaseConfigured={isFirebaseConfigured}
          authBusy={authBusy}
          authError={authError}
          authInfo={authInfo}
          onClearAuthFeedback={() => {
            setAuthError(null);
            setAuthInfo(null);
          }}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onResetPassword={handleResetPassword}
          onExploreColabs={() => {
            setShowGuestExplorer(true);
            setScreen('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenAcademy={() => {
            setShowGuestExplorer(true);
            setScreen('academy');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenColab={(id) => {
            setShowGuestExplorer(true);
            handleOpenColab(id, 'problem');
          }}
          onToast={(msg) => showToast(msg)}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-sm font-semibold shadow-lg animate-fade-in"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  return (
    <AppShell
      activeScreen={screen}
      onNavigate={handleNavigate}
      unreadCount={unreadCount}
      isDark={isDark}
      onToggleDark={() => setIsDark((d) => !d)}
      profile={profile}
      isAuthenticated={isAuthenticated}
      onSignIn={handleOpenSignIn}
      onSignOut={handleSignOut}
      isOffline={isOffline}
      platformConfig={platformConfig}
      screenTitle={screenTitle}
      onBackToLanding={!isAuthenticated ? () => setShowGuestExplorer(false) : undefined}
    >
      {platformConfig.maintenanceMode && profile.role !== 'superadmin' ? (
        <div className="max-w-xl mx-auto my-12 rounded-xl bg-white dark:bg-[#111827] border border-amber-300 dark:border-amber-700/60 p-8 text-center space-y-3 shadow-sm">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Scheduled Maintenance in Progress
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            SunMedX Colab is undergoing clinical infrastructure upgrades. Active
            escrow ⊕ Recognition pools remain protected and workspaces will resume shortly.
          </p>
        </div>
      ) : (
        <>
          {screen === 'home' && (
            <HomeFeed
              colabs={enrichedColabs}
              isLoading={isFeedLoading}
              isAuthenticated={isAuthenticated}
              onSignIn={handleOpenSignIn}
              onOpenColab={(id) => handleOpenColab(id, 'problem')}
              onStartCreate={() => handleNavigate('create')}
            />
          )}

          {screen === 'create' && (
            <CreateColab
              savedDraft={draft}
              profile={profile}
              platformConfig={platformConfig}
              onSaveDraft={(nextDraft) => setDraft(nextDraft)}
              onDiscardDraft={() => setDraft(null)}
              onPublish={handlePublishColab}
              onCancel={() => handleNavigate('home')}
            />
          )}

          {screen === 'workspace' && activeColab && (
            <ColabWorkspace
              colab={activeColab}
              activeTab={workspaceTab}
              onChangeTab={setWorkspaceTab}
              profile={profile}
              isAuthenticated={isAuthenticated}
              onBack={() => handleNavigate('home')}
              onShare={handleShareColab}
              onToggleJoin={handleToggleJoin}
              onAddHypothesis={handleAddHypothesis}
              onSolveWithAI={handleSolveWithAI}
              onRequireAuth={handleOpenSignIn}
              onToggleUpvote={handleToggleUpvote}
              onDeleteHypothesis={handleDeleteHypothesis}
              onAddInsight={handleAddInsight}
              onSubmitDeliverable={handleSubmitDeliverable}
              onReleaseBounty={handleReleaseBounty}
              onRejectDeliverable={handleRejectDeliverable}
            />
          )}

          {screen === 'academy' && (
            <AcademyScreen
              profile={profile}
              isAuthenticated={isAuthenticated}
              courses={academyCourses}
              enrollments={academyEnrollments}
              certificates={academyCertificates}
              colabs={enrichedColabs}
              onRequireAuth={handleOpenSignIn}
              onGoogleSignIn={handleGoogleSignIn}
              onEmailSignIn={handleEmailSignIn}
              onEnrollCourse={handleEnrollAcademyCourse}
              onEnrollPath={handleEnrollLearningPath}
              onToggleModuleComplete={handleToggleAcademyModule}
              onOpenColab={(id) => handleOpenColab(id, 'problem')}
              onSubmitColabToPipeline={handleSubmitColabToPipeline}
              onUpdateProfilePrefs={(updates) =>
                setProfile((prev) => ({ ...prev, ...updates }))
              }
              onToast={(msg) => showToast(msg)}
            />
          )}

          {screen === 'alerts' && (
            <AlertsScreen
              notifications={notifications}
              onOpenNotification={handleOpenNotification}
              onMarkAllRead={handleMarkAllRead}
            />
          )}

          {screen === 'profile' && (
            <ProfileScreen
              profile={profile}
              colabs={enrichedColabs}
              payments={payments}
              organizations={organizations}
              onSaveProfile={handleSaveProfile}
              onUpdateProfilePrefs={(updates) =>
                setProfile((prev) => ({ ...prev, ...updates }))
              }
              onOpenColab={(id) => handleOpenColab(id, 'problem')}
              onOpenWizard={() => handleNavigate('wizard')}
              onToast={(msg) => showToast(msg)}
            />
          )}

          {screen === 'admin' &&
            (profile.role === 'superadmin' || profile.role === 'orgadmin') && (
              <AdminDashboard
                currentUser={profile}
                users={adminUsers.length > 0 ? adminUsers : [profile]}
                colabs={enrichedColabs}
                organizations={organizations}
                payments={payments}
                platformConfig={platformConfig}
                onUpdateUserRole={handleUpdateUserRole}
                onToggleUserStatus={handleToggleUserStatus}
                onUpdateColab={handleAdminUpdateColab}
                onDeleteColab={handleAdminDeleteColab}
                onOpenColab={(id) => handleOpenColab(id, 'problem')}
                onCreateOrg={handleCreateOrg}
                onOpenResourceWizard={() => handleNavigate('wizard')}
                onMarkPayoutCompleted={handleMarkPayoutCompleted}
                onSavePlatformConfig={handleSavePlatformConfig}
                academyCourses={academyCourses}
                academyEnrollments={academyEnrollments}
                emailLogs={emailLogs}
                emailBroadcasts={emailBroadcasts}
                whatsappLogs={whatsappLogs}
                whatsappBroadcasts={whatsappBroadcasts}
                onSaveAcademyCourse={handleSaveAcademyCourse}
                onDeleteAcademyCourse={handleDeleteAcademyCourse}
                onUpdateColabPipeline={handleUpdateColabPipeline}
                onToast={(msg) => showToast(msg)}
              />
            )}

          {screen === 'wizard' && (
            <SetupWizard
              key={`${profile.uid}-${myOrg?.id ?? 'new'}`}
              profile={profile}
              existingOrg={myOrg}
              onComplete={handleWizardComplete}
              onGoCreateColab={() => handleNavigate('create')}
              onGoExplore={() => handleNavigate('home')}
              onGoAdmin={() => handleNavigate('admin')}
            />
          )}
        </>
      )}

      {/* Auth Modal (Google + Email/Password) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        isFirebaseConfigured={isFirebaseConfigured}
        busy={authBusy}
        error={authError}
        info={authInfo}
        onClose={() => setIsAuthModalOpen(false)}
        onClearFeedback={() => {
          setAuthError(null);
          setAuthInfo(null);
        }}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onResetPassword={handleResetPassword}
      />

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 px-4 py-3 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-sm font-semibold shadow-lg animate-fade-in"
        >
          {toastMessage}
        </div>
      )}
    </AppShell>
  );
}
