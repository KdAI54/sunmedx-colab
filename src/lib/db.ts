import type { User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import type {
  AcademyCourse,
  AcademyEnrollment,
  AcademyCertificate,
  AcademyModule,
  AIDepth,
  AIEngineId,
  AIOutputType,
  Colab,
  ColabDomain,
  ColabStatus,
  Deliverable,
  EmailBroadcast,
  EmailLog,
  Hypothesis,
  Insight,
  InsightType,
  LinkedResource,
  NotificationItem,
  Organization,
  PaymentRecord,
  PlatformConfig,
  UserProfile,
  UserRole,
  WhatsAppBroadcast,
  WhatsAppLog,
} from '../types/colab';
import {
  computeDaysLeftLabel,
  DEFAULT_PLATFORM_CONFIG,
  INITIAL_COLABS,
  INITIAL_ORGANIZATIONS,
  SEED_USERS_DIRECTORY,
} from '../data/seedData';
import { INITIAL_ACADEMY_COURSES } from '../data/academyData';
import { formatPhone } from './whatsapp';
import { maskEmailAddress } from './emailAlerts';
import { calculateFees } from './payments';

const SUPERADMIN_EMAILS = ['gml87518@gmail.com', 'krishnadigitalai@gmail.com'];
const ORGADMIN_EMAILS: string[] = [];

let pendingSignupMeta: { name?: string; title?: string } | null = null;

export function setPendingSignupMeta(meta: { name?: string; title?: string } | null): void {
  pendingSignupMeta = meta;
}

function formatTimestamp(val: unknown): string {
  if (!val) return 'Just now';
  if (val instanceof Timestamp) {
    const diffSec = Math.max(0, Math.floor((Date.now() - val.toMillis()) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} mins ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
    return `${Math.floor(diffSec / 86400)} days ago`;
  }
  if (typeof val === 'string') return val;
  return 'Recently';
}

export async function ensureUserProfile(
  fbUser: FirebaseUser
): Promise<{ profile: UserProfile; isNewUser: boolean }> {
  const userRef = doc(db, 'users', fbUser.uid);
  const privateRef = doc(db, 'users', fbUser.uid, 'private', 'info');

  try {
    const snap = await getDoc(userRef);
    const privSnap = await getDoc(privateRef);
    const emailLower = fbUser.email?.toLowerCase() ?? '';
    const isBootstrappedAdmin =
      SUPERADMIN_EMAILS.includes(emailLower) && fbUser.emailVerified;
    const isBootstrappedOrgAdmin = ORGADMIN_EMAILS.includes(emailLower);

    if (!snap.exists()) {
      const assignedRole: UserRole = isBootstrappedAdmin
        ? 'superadmin'
        : isBootstrappedOrgAdmin
        ? 'orgadmin'
        : 'contributor';
      const signupMeta = pendingSignupMeta;
      pendingSignupMeta = null;
      const rawName =
        signupMeta?.name?.trim() ||
        fbUser.displayName?.trim() ||
        fbUser.email?.split('@')[0]?.trim() ||
        '';
      const displayName =
        rawName.length >= 2 ? rawName.slice(0, 100) : 'Biomedical Specialist';

      const publicDoc = {
        uid: fbUser.uid,
        name: displayName,
        title: isBootstrappedAdmin
          ? 'Platform Super Admin & Senior BME'
          : signupMeta?.title?.trim()
          ? signupMeta.title.trim().slice(0, 120)
          : 'Biomedical Professional',
        location: 'India',
        institution: 'SunMedX Clinical Network',
        role: assignedRole,
        status: 'active',
        reputation: isBootstrappedAdmin ? 'Top Solver' : 'Rising Star',
        reputationScore: isBootstrappedAdmin ? 940 : 120,
        specializations: ['Biomedical Maintenance'],
        yearsExperience: '3-5 years',
        bio: '',
        photoUrl: fbUser.photoURL ?? '',
        onboardingCompleted: isBootstrappedAdmin,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const privateDoc = {
        uid: fbUser.uid,
        email: fbUser.email ?? 'user@sunmedx.in',
        payoutUpiOrAccount: '',
        availableBalance: 0,
        pendingPayouts: 0,
        totalWithdrawn: 0,
        updatedAt: serverTimestamp(),
      };

      await setDoc(userRef, publicDoc);
      await setDoc(privateRef, privateDoc);

      return {
        isNewUser: !isBootstrappedAdmin,
        profile: {
          uid: fbUser.uid,
          name: publicDoc.name,
          email: privateDoc.email,
          title: publicDoc.title,
          location: publicDoc.location,
          institution: publicDoc.institution,
          role: assignedRole,
          status: 'active',
          reputation: publicDoc.reputation,
          reputationScore: publicDoc.reputationScore,
          specializations: publicDoc.specializations,
          yearsExperience: publicDoc.yearsExperience,
          bio: '',
          photoUrl: publicDoc.photoUrl,
          onboardingCompleted: publicDoc.onboardingCompleted,
          availableBalance: 0,
          pendingPayouts: 0,
          totalWithdrawn: 0,
          baseCreated: 0,
          baseSolved: 0,
          baseEarned: 0,
          emailOptOut: false,
          notifyNewColabs: true,
          notifyHypotheses: true,
          notifyAwards: true,
          notifyAcademy: true,
        },
      };
    }

    const d = snap.data();
    const pd = privSnap.exists() ? privSnap.data() : {};

    let resolvedRole: UserRole = (d.role as UserRole) ?? 'contributor';
    if (isBootstrappedAdmin && resolvedRole !== 'superadmin') {
      resolvedRole = 'superadmin';
      await updateDoc(userRef, {
        role: 'superadmin',
        updatedAt: serverTimestamp(),
      });
    } else if (isBootstrappedOrgAdmin && resolvedRole === 'contributor') {
      resolvedRole = 'orgadmin';
      await updateDoc(userRef, {
        role: 'orgadmin',
        updatedAt: serverTimestamp(),
      });
    }

    return {
      isNewUser: d.onboardingCompleted === false,
      profile: {
        uid: fbUser.uid,
        name: String(d.name ?? fbUser.displayName ?? 'User'),
        email: String(pd.email ?? fbUser.email ?? ''),
        title: String(d.title ?? 'Biomedical Engineer'),
        location: String(d.location ?? 'India'),
        institution: String(d.institution ?? 'SunMedX Network'),
        role: resolvedRole,
        status: (d.status as 'active' | 'suspended') ?? 'active',
        orgId: typeof d.orgId === 'string' ? d.orgId : undefined,
        reputation: String(d.reputation ?? 'Rising Star'),
        reputationScore: Number(d.reputationScore ?? 100),
        specializations: Array.isArray(d.specializations)
          ? (d.specializations as string[])
          : [],
        yearsExperience: String(d.yearsExperience ?? '3-5 years'),
        bio: String(d.bio ?? ''),
        photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : undefined,
        onboardingCompleted: Boolean(d.onboardingCompleted ?? true),
        availableBalance: Number(pd.availableBalance ?? 0),
        pendingPayouts: Number(pd.pendingPayouts ?? 0),
        totalWithdrawn: Number(pd.totalWithdrawn ?? 0),
        payoutUpiOrAccount:
          typeof pd.payoutUpiOrAccount === 'string'
            ? pd.payoutUpiOrAccount
            : undefined,
        baseCreated: 0,
        baseSolved: 0,
        baseEarned: Number(pd.availableBalance ?? 0),
        phone: typeof pd.phone === 'string' ? pd.phone : undefined,
        whatsappOptIn: Boolean(pd.whatsappOptIn ?? d.whatsappOptIn ?? false),
        emailOptOut: Boolean(pd.emailOptOut ?? d.emailOptOut ?? false),
        notifyNewColabs: pd.notifyNewColabs !== false,
        notifyHypotheses: pd.notifyHypotheses !== false,
        notifyAwards: pd.notifyAwards !== false,
        notifyAcademy: pd.notifyAcademy !== false,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
  }
}

export async function seedInitialFirestoreData(
  fbUser: FirebaseUser,
  userRole: UserRole
): Promise<void> {
  if (userRole !== 'superadmin') return;

  try {
    const existingColabs = await getDocs(collection(db, 'colabs'));
    if (!existingColabs.empty) return;

    const batch = writeBatch(db);

    // Seed Platform Config
    batch.set(doc(db, 'platform_config', 'settings'), {
      ...DEFAULT_PLATFORM_CONFIG,
      updatedAt: serverTimestamp(),
    });

    // Seed Sample Organizations
    for (const org of INITIAL_ORGANIZATIONS) {
      batch.set(doc(db, 'organizations', org.id), {
        name: org.name,
        type: org.type,
        adminId: fbUser.uid,
        adminEmail: org.adminEmail,
        brandColor: org.brandColor,
        teamSize: org.teamSize,
        status: org.status,
        linkedResources: org.linkedResources,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Seed Sample Directory Users (excluding current user)
    for (const u of SEED_USERS_DIRECTORY) {
      if (u.email === fbUser.email) continue;
      batch.set(doc(db, 'users', u.uid), {
        uid: u.uid,
        name: u.name,
        title: u.title,
        location: u.location,
        institution: u.institution,
        role: u.role,
        status: u.status,
        orgId: u.orgId,
        reputation: u.reputation,
        reputationScore: u.reputationScore,
        specializations: ['Biomedical Maintenance'],
        onboardingCompleted: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Seed 4 Sample Colabs
    for (const colab of INITIAL_COLABS) {
      const ownerId =
        colab.id === 'colab-ventilator-pm' ? fbUser.uid : colab.ownerId;
      const ownerName =
        colab.id === 'colab-ventilator-pm'
          ? fbUser.displayName || colab.ownerName
          : colab.ownerName;

      batch.set(doc(db, 'colabs', colab.id), {
        title: colab.title,
        domain: colab.domain,
        description: colab.description,
        deliverableCriteria: colab.deliverableCriteria,
        bounty: colab.bounty,
        bountyStatus: colab.bountyStatus,
        status: colab.status,
        deadlineDate: colab.deadlineDate,
        tags: colab.tags,
        allowTeamCollaboration: colab.allowTeamCollaboration,
        requireNda: colab.requireNda,
        featured: Boolean(colab.featured),
        ownerId,
        ownerName,
        ownerRole: colab.ownerRole,
        ownerInstitution: colab.ownerInstitution,
        orgId: colab.orgId ?? 'org-sunmedx-hq',
        contributorsCount: colab.contributorsCount,
        contributorInitials: colab.contributorInitials,
        attachmentName: colab.attachmentName ?? '',
        attachmentSize: colab.attachmentSize ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    // Seed subcollections after parent colabs exist (so Master Gate exists() passes)
    const subBatch = writeBatch(db);
    for (const colab of INITIAL_COLABS) {
      const resolvedOwnerId =
        colab.id === 'colab-ventilator-pm' ? fbUser.uid : colab.ownerId;

      for (const h of colab.hypotheses) {
        subBatch.set(doc(db, 'colabs', colab.id, 'hypotheses', h.id), {
          colabId: colab.id,
          authorId: h.authorId,
          authorName: h.authorName,
          authorRole: h.authorRole,
          content: h.content,
          upvotes: h.upvotes,
          upvoterIds: [],
          replyCount: h.replyCount ?? 0,
          createdAt: serverTimestamp(),
        });
      }

      for (const ins of colab.insights) {
        subBatch.set(doc(db, 'colabs', colab.id, 'insights', ins.id), {
          colabId: colab.id,
          authorId: ins.authorId,
          authorName: ins.authorName,
          type: ins.type,
          title: ins.title,
          summary: ins.summary,
          url: ins.url ?? '',
          sourceLabel: ins.sourceLabel,
          createdAt: serverTimestamp(),
        });
      }

      for (const del of colab.deliverables) {
        subBatch.set(doc(db, 'colabs', colab.id, 'deliverables', del.id), {
          colabId: colab.id,
          colabOwnerId: resolvedOwnerId,
          authorId: del.authorId,
          authorName: del.authorName,
          authorRole: del.authorRole,
          fileName: del.fileName,
          fileSize: del.fileSize,
          fileUrl: del.fileUrl ?? '',
          summary: del.summary,
          status: del.status,
          createdAt: serverTimestamp(),
        });
      }
    }

    // Seed initial notifications for superadmin
    subBatch.set(doc(db, 'notifications', fbUser.uid, 'items', 'notif-seed-1'), {
      userId: fbUser.uid,
      type: 'deliverable_submitted',
      title: 'Deliverable submitted for review',
      message:
        'Priya Krishnan uploaded "Ventilator_PM_Digital_SOP_Bundle.json" on "Ventilator PM checklist automation".',
      colabId: 'colab-ventilator-pm',
      targetTab: 'deliverables',
      read: false,
      createdAt: serverTimestamp(),
    });
    subBatch.set(doc(db, 'notifications', fbUser.uid, 'items', 'notif-seed-2'), {
      userId: fbUser.uid,
      type: 'hypothesis_added',
      title: 'New hypothesis on your Colab',
      message:
        'Priya Krishnan shared a QR asset-tag checklist hypothesis on "Ventilator PM checklist automation".',
      colabId: 'colab-ventilator-pm',
      targetTab: 'hypotheses',
      read: false,
      createdAt: serverTimestamp(),
    });

    await subBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'colabs');
  }
}

export function listenToColabs(
  currentUid: string,
  userRole: UserRole,
  callback: (colabs: Colab[]) => void
): Unsubscribe {
  const colabsRef = collection(db, 'colabs');
  const q =
    userRole === 'superadmin'
      ? query(colabsRef)
      : query(colabsRef, where('status', 'in', ['Open', 'In Progress', 'Closed']));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Colab[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const deadlineDate = String(d.deadlineDate ?? '');
        const ownerId = String(d.ownerId ?? '');
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          domain: d.domain as ColabDomain,
          description: String(d.description ?? ''),
          deliverableCriteria: String(d.deliverableCriteria ?? ''),
          bounty: Number(d.bounty ?? 0),
          bountyStatus: (d.bountyStatus as Colab['bountyStatus']) ?? 'escrowed',
          status: (d.status as ColabStatus) ?? 'Open',
          deadlineDate,
          daysLeftLabel: computeDaysLeftLabel(deadlineDate),
          tags: Array.isArray(d.tags) ? (d.tags as string[]) : [],
          contributorsCount: Number(d.contributorsCount ?? 1),
          contributorInitials: Array.isArray(d.contributorInitials)
            ? (d.contributorInitials as string[])
            : ['SM'],
          allowTeamCollaboration: Boolean(d.allowTeamCollaboration ?? true),
          requireNda: Boolean(d.requireNda ?? false),
          featured: Boolean(d.featured ?? false),
          ownerId,
          ownerName: String(d.ownerName ?? 'Biomedical Engineer'),
          ownerRole: String(d.ownerRole ?? 'Colab Owner'),
          ownerInstitution: String(d.ownerInstitution ?? 'SunMedX Network'),
          orgId: typeof d.orgId === 'string' ? d.orgId : undefined,
          isOwner: ownerId === currentUid,
          attachmentName:
            typeof d.attachmentName === 'string' && d.attachmentName
              ? d.attachmentName
              : undefined,
          attachmentSize:
            typeof d.attachmentSize === 'string' && d.attachmentSize
              ? d.attachmentSize
              : undefined,
          attachmentUrl:
            typeof d.attachmentUrl === 'string' && d.attachmentUrl
              ? d.attachmentUrl
              : undefined,
          disputeNotes:
            typeof d.disputeNotes === 'string' ? d.disputeNotes : undefined,
          academyPipelineStatus:
            (d.academyPipelineStatus as Colab['academyPipelineStatus']) ?? 'None',
          hypotheses: [],
          insights: [],
          deliverables: [],
          createdAt: formatTimestamp(d.createdAt),
        };
      });

      list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'colabs');
    }
  );
}

export function listenToColabWorkspace(
  colabId: string,
  currentUid: string,
  colabOwnerId: string,
  userRole: UserRole,
  callbacks: {
    onHypotheses: (items: Hypothesis[]) => void;
    onInsights: (items: Insight[]) => void;
    onDeliverables: (items: Deliverable[]) => void;
  }
): () => void {
  const hypQuery = query(
    collection(db, 'colabs', colabId, 'hypotheses'),
    where('colabId', '==', colabId)
  );
  const insQuery = query(
    collection(db, 'colabs', colabId, 'insights'),
    where('colabId', '==', colabId)
  );

  // Deliverables query adheres strictly to firestore.rules allow list
  const delRef = collection(db, 'colabs', colabId, 'deliverables');
  const delQuery =
    userRole === 'superadmin'
      ? query(delRef)
      : colabOwnerId === currentUid
      ? query(delRef, where('colabOwnerId', '==', currentUid))
      : query(delRef, where('authorId', '==', currentUid));

  const unsubHyp = onSnapshot(
    hypQuery,
    (snap) => {
      const items: Hypothesis[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        const upvoterIds = Array.isArray(d.upvoterIds)
          ? (d.upvoterIds as string[])
          : [];
        return {
          id: dSnap.id,
          colabId,
          authorId: String(d.authorId ?? ''),
          authorName: String(d.authorName ?? 'Contributor'),
          authorRole: String(d.authorRole ?? 'Biomedical Engineer'),
          content: String(d.content ?? ''),
          timestamp: formatTimestamp(d.createdAt),
          upvotes: Number(d.upvotes ?? 0),
          upvoterIds,
          replyCount: Number(d.replyCount ?? 0),
          upvotedByMe: upvoterIds.includes(currentUid),
          isAI: Boolean(d.isAI ?? false),
          aiEngine:
            d.aiEngine === 'gemini' ||
            d.aiEngine === 'claude' ||
            d.aiEngine === 'gpt4o'
              ? (d.aiEngine as AIEngineId)
              : undefined,
          aiEngineName:
            typeof d.aiEngineName === 'string' ? d.aiEngineName : undefined,
          outputType:
            d.outputType === 'hypothesis' ||
            d.outputType === 'full_solution' ||
            d.outputType === 'checklist' ||
            d.outputType === 'protocol'
              ? (d.outputType as AIOutputType)
              : undefined,
          depth:
            d.depth === 'quick' || d.depth === 'standard' || d.depth === 'deep'
              ? (d.depth as AIDepth)
              : undefined,
        };
      });
      callbacks.onHypotheses(items);
    },
    (error) =>
      handleFirestoreError(
        error,
        OperationType.LIST,
        `colabs/${colabId}/hypotheses`
      )
  );

  const unsubIns = onSnapshot(
    insQuery,
    (snap) => {
      const items: Insight[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          colabId,
          authorId: String(d.authorId ?? ''),
          authorName: String(d.authorName ?? 'Contributor'),
          type: (d.type as InsightType) ?? 'Research',
          title: String(d.title ?? 'Reference'),
          summary: String(d.summary ?? ''),
          url: typeof d.url === 'string' && d.url ? d.url : undefined,
          sourceLabel: String(d.sourceLabel ?? 'Reference'),
          timestamp: formatTimestamp(d.createdAt),
        };
      });
      callbacks.onInsights(items);
    },
    (error) =>
      handleFirestoreError(
        error,
        OperationType.LIST,
        `colabs/${colabId}/insights`
      )
  );

  const unsubDel = onSnapshot(
    delQuery,
    (snap) => {
      const items: Deliverable[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          colabId,
          colabOwnerId: String(d.colabOwnerId ?? colabOwnerId),
          authorId: String(d.authorId ?? ''),
          authorName: String(d.authorName ?? 'Contributor'),
          authorRole: String(d.authorRole ?? 'Biomedical Engineer'),
          fileName: String(d.fileName ?? 'deliverable'),
          fileSize: String(d.fileSize ?? '12 KB'),
          fileUrl:
            typeof d.fileUrl === 'string' && d.fileUrl ? d.fileUrl : undefined,
          summary: String(d.summary ?? ''),
          timestamp: formatTimestamp(d.createdAt),
          status:
            (d.status as Deliverable['status']) ?? 'Pending Review',
          rejectionReason:
            typeof d.rejectionReason === 'string'
              ? d.rejectionReason
              : undefined,
        };
      });
      callbacks.onDeliverables(items);
    },
    (error) =>
      handleFirestoreError(
        error,
        OperationType.LIST,
        `colabs/${colabId}/deliverables`
      )
  );

  return () => {
    unsubHyp();
    unsubIns();
    unsubDel();
  };
}

export async function createColabWithEscrow(params: {
  colabId: string;
  profile: UserProfile;
  title: string;
  domain: ColabDomain;
  description: string;
  deliverableCriteria: string;
  bounty: number;
  deadlineDate: string;
  tags: string[];
  allowTeamCollaboration: boolean;
  requireNda: boolean;
  attachmentName?: string;
  attachmentSize?: string;
  razorpayPaymentId: string;
  platformConfig: PlatformConfig;
}): Promise<void> {
  const {
    colabId,
    profile,
    title,
    domain,
    description,
    deliverableCriteria,
    bounty,
    deadlineDate,
    tags,
    allowTeamCollaboration,
    requireNda,
    attachmentName,
    attachmentSize,
    razorpayPaymentId,
    platformConfig,
  } = params;

  const fees = calculateFees(
    bounty,
    platformConfig.platformFeePercent,
    platformConfig.validatorFeePercent
  );

  try {
    const batch = writeBatch(db);
    const initials = profile.name
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0] ?? '')
      .join('')
      .toUpperCase() || 'SM';

    batch.set(doc(db, 'colabs', colabId), {
      title: title.slice(0, 120),
      domain,
      description: description.slice(0, 4000),
      deliverableCriteria: deliverableCriteria.slice(0, 2000),
      bounty,
      bountyStatus: 'escrowed',
      status: 'Open',
      deadlineDate,
      tags: tags.slice(0, 10),
      allowTeamCollaboration,
      requireNda,
      featured: false,
      ownerId: profile.uid,
      ownerName: profile.name.slice(0, 100),
      ownerRole: profile.title.slice(0, 100),
      ownerInstitution: profile.institution.slice(0, 140),
      orgId: profile.orgId ?? '',
      contributorsCount: 1,
      contributorInitials: [initials],
      attachmentName: attachmentName ?? '',
      attachmentSize: attachmentSize ?? '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const paymentId = `pay_${Date.now()}`;
    batch.set(doc(db, 'payments', paymentId), {
      colabId,
      colabTitle: title.slice(0, 120),
      payerId: profile.uid,
      payerName: profile.name.slice(0, 100),
      payeeId: '',
      payeeName: '',
      grossAmount: fees.gross,
      platformFee: fees.platformFee,
      validatorFee: fees.validatorFee,
      contributorPayout: fees.contributorPayout,
      razorpayPaymentId,
      status: 'escrowed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `colabs/${colabId}`);
  }
}

export async function addColabHypothesis(
  colabId: string,
  profile: UserProfile,
  content: string
): Promise<void> {
  const hypId = `hyp_${Date.now()}`;
  const path = `colabs/${colabId}/hypotheses/${hypId}`;
  try {
    await setDoc(doc(db, 'colabs', colabId, 'hypotheses', hypId), {
      colabId,
      authorId: profile.uid,
      authorName: profile.name.slice(0, 100),
      authorRole: profile.title.slice(0, 100),
      content: content.slice(0, 12000),
      upvotes: 1,
      upvoterIds: [profile.uid],
      replyCount: 0,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addAIHypothesis(params: {
  colab: Colab;
  profile: UserProfile;
  content: string;
  aiEngine: AIEngineId;
  aiEngineName: string;
  outputType: AIOutputType;
  depth: AIDepth;
}): Promise<void> {
  const { colab, profile, content, aiEngine, aiEngineName, outputType, depth } =
    params;
  const hypId = `hyp_ai_${Date.now()}`;
  const path = `colabs/${colab.id}/hypotheses/${hypId}`;
  try {
    await setDoc(doc(db, 'colabs', colab.id, 'hypotheses', hypId), {
      colabId: colab.id,
      authorId: profile.uid,
      authorName: `SunMedX AI · ${aiEngineName}`.slice(0, 100),
      authorRole: `AI Assistant · Requested by ${profile.name}`.slice(0, 100),
      content: content.slice(0, 12000),
      isAI: true,
      aiEngine,
      aiEngineName: aiEngineName.slice(0, 80),
      outputType,
      depth,
      upvotes: 0,
      upvoterIds: [],
      replyCount: 0,
      createdAt: serverTimestamp(),
    });

    if (colab.ownerId && !colab.ownerId.startsWith('seed_')) {
      const notifId = `notif_ai_${Date.now()}`;
      const outputLabel = outputType.replace('_', ' ');
      await setDoc(doc(db, 'notifications', colab.ownerId, 'items', notifId), {
        userId: colab.ownerId,
        type: 'ai_hypothesis',
        title: `✨ AI generated a ${outputLabel} for your Colab`,
        message: `${aiEngineName} analyzed "${colab.title}".`,
        colabId: colab.id,
        targetTab: 'hypotheses',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleHypothesisUpvote(
  colabId: string,
  hypothesis: Hypothesis,
  uid: string
): Promise<void> {
  const path = `colabs/${colabId}/hypotheses/${hypothesis.id}`;
  const already = hypothesis.upvoterIds.includes(uid);
  const nextIds = already
    ? hypothesis.upvoterIds.filter((id) => id !== uid)
    : [...hypothesis.upvoterIds, uid].slice(0, 500);
  const nextCount = Math.max(0, hypothesis.upvotes + (already ? -1 : 1));
  try {
    await updateDoc(doc(db, 'colabs', colabId, 'hypotheses', hypothesis.id), {
      upvotes: nextCount,
      upvoterIds: nextIds,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteColabHypothesis(
  colabId: string,
  hypothesisId: string
): Promise<void> {
  const path = `colabs/${colabId}/hypotheses/${hypothesisId}`;
  try {
    await deleteDoc(doc(db, 'colabs', colabId, 'hypotheses', hypothesisId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addColabInsight(
  colabId: string,
  profile: UserProfile,
  type: InsightType,
  summary: string,
  url?: string
): Promise<void> {
  const insId = `ins_${Date.now()}`;
  const path = `colabs/${colabId}/insights/${insId}`;
  let sourceLabel = `${type} Note`;
  if (url) {
    try {
      sourceLabel = `${new URL(url).hostname.replace(/^www\./, '')} · ${type}`;
    } catch {
      sourceLabel = `Link · ${type}`;
    }
  }
  try {
    await setDoc(doc(db, 'colabs', colabId, 'insights', insId), {
      colabId,
      authorId: profile.uid,
      authorName: profile.name.slice(0, 100),
      type,
      title: (summary.length > 68 ? `${summary.slice(0, 68)}...` : summary).slice(0, 160),
      summary: summary.slice(0, 1500),
      url: url?.slice(0, 500) ?? '',
      sourceLabel: sourceLabel.slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitColabDeliverable(params: {
  colab: Colab;
  profile: UserProfile;
  fileName: string;
  fileSize: string;
  fileUrl: string;
  summary: string;
}): Promise<void> {
  const { colab, profile, fileName, fileSize, fileUrl, summary } = params;
  const delId = `del_${Date.now()}`;
  const path = `colabs/${colab.id}/deliverables/${delId}`;

  try {
    await setDoc(doc(db, 'colabs', colab.id, 'deliverables', delId), {
      colabId: colab.id,
      colabOwnerId: colab.ownerId,
      authorId: profile.uid,
      authorName: profile.name.slice(0, 100),
      authorRole: profile.title.slice(0, 100),
      fileName: fileName.slice(0, 200),
      fileSize: fileSize.slice(0, 40),
      fileUrl: fileUrl.slice(0, 600),
      summary: summary.slice(0, 2000),
      status: 'Pending Review',
      createdAt: serverTimestamp(),
    });

    // Notify Colab owner
    if (colab.ownerId && colab.ownerId !== profile.uid) {
      const notifId = `notif_${Date.now()}`;
      await setDoc(doc(db, 'notifications', colab.ownerId, 'items', notifId), {
        userId: colab.ownerId,
        type: 'deliverable_submitted',
        title: 'Deliverable submitted for review',
        message: `${profile.name} uploaded "${fileName}" on "${colab.title}".`,
        colabId: colab.id,
        targetTab: 'deliverables',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptDeliverableAndReleaseBounty(
  colab: Colab,
  deliverable: Deliverable
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'colabs', colab.id, 'deliverables', deliverable.id),
      { status: 'Accepted' }
    );
    await updateDoc(doc(db, 'colabs', colab.id), {
      status: 'Closed',
      bountyStatus: 'released',
      updatedAt: serverTimestamp(),
    });

    // Update escrowed payment if present
    const paySnap = await getDocs(
      query(
        collection(db, 'payments'),
        where('colabId', '==', colab.id),
        where('payerId', '==', colab.ownerId)
      )
    );
    for (const pDoc of paySnap.docs) {
      if (pDoc.data().status === 'escrowed') {
        await updateDoc(pDoc.ref, {
          payeeId: deliverable.authorId,
          payeeName: deliverable.authorName,
          status: 'payout_pending',
          updatedAt: serverTimestamp(),
        });
      }
    }

    // Notify contributor if real uid
    if (deliverable.authorId && !deliverable.authorId.startsWith('seed_')) {
      const notifId = `notif_${Date.now()}`;
      await setDoc(
        doc(db, 'notifications', deliverable.authorId, 'items', notifId),
        {
          userId: deliverable.authorId,
          type: 'bounty_released',
          title: '⊕ Colab Awarded',
          message: `₹${colab.bounty.toLocaleString('en-IN')} recognition awarded for "${colab.title}".`,
          colabId: colab.id,
          targetTab: 'deliverables',
          read: false,
          createdAt: serverTimestamp(),
        }
      );
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `colabs/${colab.id}/deliverables/${deliverable.id}`
    );
  }
}

export async function rejectColabDeliverable(
  colabId: string,
  deliverableId: string,
  reason: string
): Promise<void> {
  const path = `colabs/${colabId}/deliverables/${deliverableId}`;
  try {
    await updateDoc(doc(db, 'colabs', colabId, 'deliverables', deliverableId), {
      status: 'Rejected',
      rejectionReason: reason.slice(0, 500),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function listenToUserNotifications(
  uid: string,
  callback: (items: NotificationItem[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'notifications', uid, 'items'),
    where('userId', '==', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: NotificationItem[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          userId: String(d.userId ?? uid),
          type:
            (d.type as NotificationItem['type']) ?? 'hypothesis_added',
          title: String(d.title ?? 'Notification'),
          message: String(d.message ?? ''),
          timestamp: formatTimestamp(d.createdAt),
          read: Boolean(d.read ?? false),
          colabId: String(d.colabId ?? ''),
          targetTab:
            (d.targetTab as NotificationItem['targetTab']) ?? 'problem',
        };
      });
      callback(items);
    },
    (error) =>
      handleFirestoreError(
        error,
        OperationType.LIST,
        `notifications/${uid}/items`
      )
  );
}

export async function markNotificationRead(
  uid: string,
  notifId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', uid, 'items', notifId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `notifications/${uid}/items/${notifId}`
    );
  }
}

export async function updateUserProfileInDb(
  uid: string,
  updates: Partial<UserProfile>,
  allowAdminFields = false
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const publicPayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.name !== undefined) publicPayload.name = updates.name.slice(0, 100);
    if (updates.title !== undefined) publicPayload.title = updates.title.slice(0, 120);
    if (updates.location !== undefined)
      publicPayload.location = updates.location.slice(0, 120);
    if (updates.institution !== undefined)
      publicPayload.institution = updates.institution.slice(0, 140);
    if (updates.orgId !== undefined) publicPayload.orgId = updates.orgId;
    if (updates.specializations !== undefined)
      publicPayload.specializations = updates.specializations.slice(0, 15);
    if (updates.yearsExperience !== undefined)
      publicPayload.yearsExperience = updates.yearsExperience.slice(0, 32);
    if (updates.bio !== undefined) publicPayload.bio = updates.bio.slice(0, 500);
    if (updates.photoUrl !== undefined)
      publicPayload.photoUrl = updates.photoUrl.slice(0, 500);
    if (updates.onboardingCompleted !== undefined)
      publicPayload.onboardingCompleted = updates.onboardingCompleted;

    if (updates.role !== undefined) {
      if (allowAdminFields) {
        publicPayload.role = updates.role;
      } else if (updates.role !== 'superadmin') {
        publicPayload.role = updates.role;
      }
    }

    if (allowAdminFields) {
      if (updates.status !== undefined) publicPayload.status = updates.status;
    }

    await updateDoc(doc(db, 'users', uid), publicPayload);

    if (updates.payoutUpiOrAccount !== undefined) {
      await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
        payoutUpiOrAccount: updates.payoutUpiOrAccount.slice(0, 160),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveOrganizationAndResources(params: {
  orgId?: string;
  name: string;
  type: Organization['type'];
  adminId: string;
  adminEmail: string;
  brandColor: string;
  teamSize: number;
  linkedResources: LinkedResource[];
}): Promise<string> {
  const id = params.orgId || `org_${Date.now()}`;
  const path = `organizations/${id}`;
  try {
    const existing = await getDoc(doc(db, 'organizations', id));
    if (existing.exists()) {
      await updateDoc(doc(db, 'organizations', id), {
        name: params.name.slice(0, 140),
        type: params.type,
        adminEmail: params.adminEmail.slice(0, 160),
        brandColor: params.brandColor.slice(0, 20),
        teamSize: params.teamSize,
        linkedResources: params.linkedResources.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'organizations', id), {
        name: params.name.slice(0, 140),
        type: params.type,
        adminId: params.adminId,
        adminEmail: params.adminEmail.slice(0, 160),
        brandColor: params.brandColor.slice(0, 20),
        teamSize: params.teamSize,
        status: 'active',
        linkedResources: params.linkedResources.slice(0, 20),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function listenToOrganizations(
  callback: (orgs: Organization[]) => void
): Unsubscribe {
  const q = query(collection(db, 'organizations'), where('status', '==', 'active'));
  return onSnapshot(
    q,
    (snap) => {
      const items: Organization[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          name: String(d.name ?? ''),
          type: (d.type as Organization['type']) ?? 'Hospital',
          adminId: String(d.adminId ?? ''),
          adminEmail: String(d.adminEmail ?? ''),
          brandColor: String(d.brandColor ?? '#06B6D4'),
          teamSize: Number(d.teamSize ?? 1),
          status: (d.status as 'active' | 'suspended') ?? 'active',
          linkedResources: Array.isArray(d.linkedResources)
            ? (d.linkedResources as LinkedResource[])
            : [],
          createdAt: formatTimestamp(d.createdAt),
        };
      });
      callback(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'organizations')
  );
}

export function listenToAllUsersForAdmin(
  callback: (users: UserProfile[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'users'),
    where('status', 'in', ['active', 'suspended'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: UserProfile[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          uid: String(d.uid ?? dSnap.id),
          name: String(d.name ?? ''),
          email: '',
          title: String(d.title ?? ''),
          location: String(d.location ?? ''),
          institution: String(d.institution ?? ''),
          role: (d.role as UserRole) ?? 'contributor',
          status: (d.status as 'active' | 'suspended') ?? 'active',
          orgId: typeof d.orgId === 'string' ? d.orgId : undefined,
          reputation: String(d.reputation ?? 'Rising Star'),
          reputationScore: Number(d.reputationScore ?? 100),
          specializations: Array.isArray(d.specializations)
            ? (d.specializations as string[])
            : [],
          yearsExperience: String(d.yearsExperience ?? ''),
          bio: String(d.bio ?? ''),
          onboardingCompleted: Boolean(d.onboardingCompleted ?? true),
          availableBalance: 0,
          pendingPayouts: 0,
          totalWithdrawn: 0,
          baseCreated: 0,
          baseSolved: 0,
          baseEarned: 0,
          whatsappOptIn: Boolean(d.whatsappOptIn ?? false),
          emailOptOut: Boolean(d.emailOptOut ?? false),
        };
      });
      callback(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'users')
  );
}

export function listenToPayments(
  uid: string,
  userRole: UserRole,
  callback: (payments: PaymentRecord[]) => void
): Unsubscribe {
  const ref = collection(db, 'payments');
  const q =
    userRole === 'superadmin'
      ? query(ref)
      : query(ref, where('payerId', '==', uid));

  return onSnapshot(
    q,
    (snap) => {
      const items: PaymentRecord[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          colabId: String(d.colabId ?? ''),
          colabTitle: String(d.colabTitle ?? ''),
          payerId: String(d.payerId ?? ''),
          payerName: String(d.payerName ?? ''),
          payeeId: typeof d.payeeId === 'string' ? d.payeeId : undefined,
          payeeName: typeof d.payeeName === 'string' ? d.payeeName : undefined,
          grossAmount: Number(d.grossAmount ?? 0),
          platformFee: Number(d.platformFee ?? 0),
          validatorFee: Number(d.validatorFee ?? 0),
          contributorPayout: Number(d.contributorPayout ?? 0),
          razorpayPaymentId:
            typeof d.razorpayPaymentId === 'string'
              ? d.razorpayPaymentId
              : undefined,
          status: (d.status as PaymentRecord['status']) ?? 'escrowed',
          createdAt: formatTimestamp(d.createdAt),
        };
      });
      callback(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'payments')
  );
}

export function listenToPlatformConfig(
  callback: (config: PlatformConfig) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'platform_config', 'settings'),
    (snap) => {
      if (!snap.exists()) {
        callback(DEFAULT_PLATFORM_CONFIG);
        return;
      }
      const d = snap.data();
      callback({
        maintenanceMode: Boolean(d.maintenanceMode ?? false),
        platformFeePercent: Number(d.platformFeePercent ?? 12),
        validatorFeePercent: Number(d.validatorFeePercent ?? 5),
        minBounty: Number(d.minBounty ?? 500),
        announcementBanner: String(d.announcementBanner ?? ''),
        featuredDomains: Array.isArray(d.featuredDomains)
          ? (d.featuredDomains as string[])
          : DEFAULT_PLATFORM_CONFIG.featuredDomains,
        razorpayMode: d.razorpayMode === 'live' ? 'live' : 'test',
        stripeStatus: d.stripeStatus === 'active' ? 'active' : 'coming_soon',
      });
    },
    () => {
      callback(DEFAULT_PLATFORM_CONFIG);
    }
  );
}

export async function adminUpdatePlatformConfig(
  config: PlatformConfig
): Promise<void> {
  try {
    await setDoc(doc(db, 'platform_config', 'settings'), {
      ...config,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      'platform_config/settings'
    );
  }
}

export async function adminUpdateColab(
  colabId: string,
  updates: Partial<{
    status: ColabStatus;
    featured: boolean;
    disputeNotes: string;
    academyPipelineStatus: Colab['academyPipelineStatus'];
  }>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'colabs', colabId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `colabs/${colabId}`);
  }
}

export async function adminDeleteColab(colabId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'colabs', colabId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `colabs/${colabId}`);
  }
}

export async function adminMarkPayoutCompleted(
  paymentId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'payments', paymentId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${paymentId}`);
  }
}

export async function joinInternationalPaymentWaitlist(
  email: string,
  region: 'india' | 'international' = 'international',
  source: 'landing' | 'create_colab' | 'modal' = 'modal'
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 160);
  const entryId = `wl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `international_waitlist/${entryId}`;
  try {
    await setDoc(doc(db, 'international_waitlist', entryId), {
      email: cleanEmail,
      region,
      source,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ==================== SUNMEDX ACADEMY ====================

export async function seedAcademyCoursesIfEmpty(userRole: UserRole): Promise<void> {
  if (userRole !== 'superadmin') return;
  try {
    const existing = await getDocs(collection(db, 'academy_courses'));
    if (!existing.empty) return;
    const batch = writeBatch(db);
    for (const c of INITIAL_ACADEMY_COURSES) {
      batch.set(doc(db, 'academy_courses', c.id), {
        title: c.title,
        domain: c.domain,
        description: c.description,
        price: c.price,
        isFree: c.isFree,
        moduleCount: c.moduleCount,
        duration: c.duration,
        difficulty: c.difficulty,
        instructorName: c.instructorName,
        instructorCredential: c.instructorCredential,
        instructorLinkedin: c.instructorLinkedin ?? '',
        graphyEmbedUrl: c.graphyEmbedUrl ?? '',
        originColabId: c.originColabId ?? '',
        originColabTitle: c.originColabTitle ?? '',
        badge: c.badge ?? '',
        enrolledCount: c.enrolledCount,
        rating: c.rating,
        published: c.published,
        featured: Boolean(c.featured),
        modules: c.modules,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'academy_courses');
  }
}

function mapCourseDoc(id: string, d: Record<string, unknown>): AcademyCourse {
  return {
    id,
    title: String(d.title ?? ''),
    domain: String(d.domain ?? 'Biomedical Maintenance'),
    description: String(d.description ?? ''),
    price: Number(d.price ?? 0),
    isFree: Boolean(d.isFree ?? Number(d.price ?? 0) === 0),
    moduleCount: Number(d.moduleCount ?? 1),
    duration: String(d.duration ?? '45 mins'),
    difficulty: (d.difficulty as AcademyCourse['difficulty']) ?? 'Intermediate',
    instructorName: String(d.instructorName ?? 'SunMedX Faculty'),
    instructorCredential: String(d.instructorCredential ?? 'Clinical Biomedical Specialist'),
    instructorLinkedin:
      typeof d.instructorLinkedin === 'string' && d.instructorLinkedin
        ? d.instructorLinkedin
        : undefined,
    graphyEmbedUrl:
      typeof d.graphyEmbedUrl === 'string' && d.graphyEmbedUrl
        ? d.graphyEmbedUrl
        : undefined,
    originColabId:
      typeof d.originColabId === 'string' && d.originColabId
        ? d.originColabId
        : undefined,
    originColabTitle:
      typeof d.originColabTitle === 'string' && d.originColabTitle
        ? d.originColabTitle
        : undefined,
    badge: (d.badge as AcademyCourse['badge']) ?? '',
    enrolledCount: Number(d.enrolledCount ?? 0),
    rating: Number(d.rating ?? 4.8),
    published: Boolean(d.published ?? true),
    featured: Boolean(d.featured ?? false),
    modules: Array.isArray(d.modules) ? (d.modules as AcademyModule[]) : [],
    createdAt: formatTimestamp(d.createdAt),
  };
}

export function listenToAcademyCourses(
  userRole: UserRole,
  callback: (courses: AcademyCourse[]) => void
): Unsubscribe {
  const ref = collection(db, 'academy_courses');
  const q =
    userRole === 'superadmin'
      ? query(ref)
      : query(ref, where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        callback(INITIAL_ACADEMY_COURSES);
        return;
      }
      const list = snap.docs.map((dSnap) =>
        mapCourseDoc(dSnap.id, dSnap.data() as Record<string, unknown>)
      );
      list.sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          b.enrolledCount - a.enrolledCount
      );
      callback(list);
    },
    () => {
      callback(INITIAL_ACADEMY_COURSES);
    }
  );
}

export async function saveAcademyCourse(
  course: Omit<AcademyCourse, 'id' | 'createdAt'> & { id?: string }
): Promise<string> {
  const id =
    course.id && /^[a-zA-Z0-9_-]+$/.test(course.id)
      ? course.id
      : `course_${Date.now()}`;
  const path = `academy_courses/${id}`;
  try {
    const existing = await getDoc(doc(db, 'academy_courses', id));
    const payload = {
      title: course.title.trim().slice(0, 160),
      domain: course.domain.trim().slice(0, 80),
      description: course.description.trim().slice(0, 3000),
      price: course.isFree ? 0 : Math.max(0, Math.round(course.price)),
      isFree: course.isFree || course.price === 0,
      moduleCount: Math.max(1, Math.min(50, course.modules.length || course.moduleCount)),
      duration: (course.duration || '45 mins').slice(0, 40),
      difficulty: course.difficulty,
      instructorName: (course.instructorName || 'SunMedX Faculty').slice(0, 100),
      instructorCredential: (course.instructorCredential || 'Biomedical Specialist').slice(0, 160),
      instructorLinkedin: (course.instructorLinkedin || '').slice(0, 300),
      graphyEmbedUrl: (course.graphyEmbedUrl || '').slice(0, 600),
      originColabId: (course.originColabId || '').slice(0, 128),
      originColabTitle: (course.originColabTitle || '').slice(0, 160),
      badge: course.badge || '',
      enrolledCount: Number(course.enrolledCount ?? 0),
      rating: Number(course.rating ?? 4.8),
      published: Boolean(course.published),
      featured: Boolean(course.featured),
      modules: course.modules.slice(0, 30),
      updatedAt: serverTimestamp(),
    };

    if (existing.exists()) {
      await updateDoc(doc(db, 'academy_courses', id), payload);
    } else {
      await setDoc(doc(db, 'academy_courses', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    if (course.originColabId && course.published) {
      try {
        await updateDoc(doc(db, 'colabs', course.originColabId), {
          academyPipelineStatus: 'Published',
          updatedAt: serverTimestamp(),
        });
      } catch {
        // origin colab may be a static seed id not yet in Firestore
      }
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAcademyCourse(courseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'academy_courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `academy_courses/${courseId}`);
  }
}

export function listenToUserEnrollments(
  uid: string,
  userRole: UserRole,
  callback: (enrollments: AcademyEnrollment[]) => void
): Unsubscribe {
  const ref = collection(db, 'academy_enrollments');
  const q =
    userRole === 'superadmin'
      ? query(ref)
      : query(ref, where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: AcademyEnrollment[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          userId: String(d.userId ?? ''),
          userName: String(d.userName ?? ''),
          courseId: String(d.courseId ?? ''),
          courseTitle: String(d.courseTitle ?? ''),
          domain: String(d.domain ?? ''),
          pricePaid: Number(d.pricePaid ?? 0),
          paymentMethod:
            (d.paymentMethod as AcademyEnrollment['paymentMethod']) ?? 'free',
          paymentRef: typeof d.paymentRef === 'string' ? d.paymentRef : undefined,
          completedModules: Array.isArray(d.completedModules)
            ? (d.completedModules as string[])
            : [],
          progressPercent: Number(d.progressPercent ?? 0),
          status: (d.status as AcademyEnrollment['status']) ?? 'active',
          enrolledAt: formatTimestamp(d.enrolledAt),
        };
      });
      callback(items);
    },
    (error) =>
      handleFirestoreError(error, OperationType.LIST, 'academy_enrollments')
  );
}

export async function enrollInAcademyCourse(params: {
  profile: UserProfile;
  course: AcademyCourse;
  paymentMethod: AcademyEnrollment['paymentMethod'];
  pricePaid: number;
  paymentRef?: string;
}): Promise<AcademyEnrollment> {
  const enrollmentId = `${params.profile.uid}_${params.course.id}`;
  const path = `academy_enrollments/${enrollmentId}`;
  try {
    const courseRef = doc(db, 'academy_courses', params.course.id);
    const courseSnap = await getDoc(courseRef);
    const enrollRef = doc(db, 'academy_enrollments', enrollmentId);
    const enrollSnap = await getDoc(enrollRef);

    if (enrollSnap.exists()) {
      const d = enrollSnap.data();
      return {
        id: enrollSnap.id,
        userId: String(d.userId ?? params.profile.uid),
        userName: String(d.userName ?? params.profile.name),
        courseId: params.course.id,
        courseTitle: params.course.title,
        domain: params.course.domain,
        pricePaid: Number(d.pricePaid ?? params.pricePaid),
        paymentMethod:
          (d.paymentMethod as AcademyEnrollment['paymentMethod']) ??
          params.paymentMethod,
        paymentRef: typeof d.paymentRef === 'string' ? d.paymentRef : undefined,
        completedModules: Array.isArray(d.completedModules)
          ? (d.completedModules as string[])
          : [],
        progressPercent: Number(d.progressPercent ?? 0),
        status: (d.status as AcademyEnrollment['status']) ?? 'active',
        enrolledAt: formatTimestamp(d.enrolledAt),
      };
    }

    const batch = writeBatch(db);
    if (!courseSnap.exists() && params.profile.role === 'superadmin') {
      batch.set(courseRef, {
        title: params.course.title,
        domain: params.course.domain,
        description: params.course.description,
        price: params.course.price,
        isFree: params.course.isFree,
        moduleCount: params.course.moduleCount,
        duration: params.course.duration,
        difficulty: params.course.difficulty,
        instructorName: params.course.instructorName,
        instructorCredential: params.course.instructorCredential,
        instructorLinkedin: params.course.instructorLinkedin ?? '',
        graphyEmbedUrl: params.course.graphyEmbedUrl ?? '',
        originColabId: params.course.originColabId ?? '',
        originColabTitle: params.course.originColabTitle ?? '',
        badge: params.course.badge ?? '',
        enrolledCount: params.course.enrolledCount + 1,
        rating: params.course.rating,
        published: true,
        featured: Boolean(params.course.featured),
        modules: params.course.modules,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (courseSnap.exists()) {
      const currentEnrolled = Number(courseSnap.data().enrolledCount ?? 0);
      batch.update(courseRef, {
        enrolledCount: currentEnrolled + 1,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(enrollRef, {
      userId: params.profile.uid,
      userName: params.profile.name.slice(0, 100),
      courseId: params.course.id,
      courseTitle: params.course.title.slice(0, 160),
      domain: params.course.domain.slice(0, 80),
      pricePaid: Math.max(0, Math.round(params.pricePaid)),
      paymentMethod: params.paymentMethod,
      paymentRef: (params.paymentRef || '').slice(0, 140),
      completedModules: [],
      progressPercent: 0,
      status: 'active',
      enrolledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      id: enrollmentId,
      userId: params.profile.uid,
      userName: params.profile.name,
      courseId: params.course.id,
      courseTitle: params.course.title,
      domain: params.course.domain,
      pricePaid: params.pricePaid,
      paymentMethod: params.paymentMethod,
      paymentRef: params.paymentRef,
      completedModules: [],
      progressPercent: 0,
      status: 'active',
      enrolledAt: 'Just now',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateEnrollmentProgress(params: {
  profile: UserProfile;
  course: AcademyCourse;
  enrollment: AcademyEnrollment;
  moduleId: string;
  completed: boolean;
}): Promise<{ progressPercent: number; certificateIssued?: AcademyCertificate }> {
  const path = `academy_enrollments/${params.enrollment.id}`;
  try {
    const existingSet = new Set(params.enrollment.completedModules);
    if (params.completed) {
      existingSet.add(params.moduleId);
    } else {
      existingSet.delete(params.moduleId);
    }
    const completedModules = Array.from(existingSet);
    const total = Math.max(1, params.course.modules.length || params.course.moduleCount);
    const progressPercent = Math.min(
      100,
      Math.round((completedModules.length / total) * 100)
    );
    const nextStatus = progressPercent >= 100 ? 'completed' : 'active';

    await updateDoc(doc(db, 'academy_enrollments', params.enrollment.id), {
      completedModules,
      progressPercent,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    let certificateIssued: AcademyCertificate | undefined;
    if (progressPercent >= 100) {
      const certId = `cert_${params.profile.uid}_${params.course.id}`;
      const certSnap = await getDoc(doc(db, 'academy_certificates', certId));
      if (!certSnap.exists()) {
        await setDoc(doc(db, 'academy_certificates', certId), {
          userId: params.profile.uid,
          userName: params.profile.name.slice(0, 100),
          courseId: params.course.id,
          courseTitle: params.course.title.slice(0, 160),
          domain: params.course.domain.slice(0, 80),
          instructorName: params.course.instructorName.slice(0, 100),
          issuedAt: serverTimestamp(),
        });
        certificateIssued = {
          id: certId,
          userId: params.profile.uid,
          userName: params.profile.name,
          courseId: params.course.id,
          courseTitle: params.course.title,
          domain: params.course.domain,
          instructorName: params.course.instructorName,
          issuedAt: 'Just now',
        };
      }
    }

    return { progressPercent, certificateIssued };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function listenToUserCertificates(
  uid: string,
  userRole: UserRole,
  callback: (certs: AcademyCertificate[]) => void
): Unsubscribe {
  const ref = collection(db, 'academy_certificates');
  const q =
    userRole === 'superadmin'
      ? query(ref)
      : query(ref, where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: AcademyCertificate[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          userId: String(d.userId ?? ''),
          userName: String(d.userName ?? ''),
          courseId: String(d.courseId ?? ''),
          courseTitle: String(d.courseTitle ?? ''),
          domain: String(d.domain ?? ''),
          instructorName: String(d.instructorName ?? ''),
          issuedAt: formatTimestamp(d.issuedAt),
        };
      });
      callback(items);
    },
    (error) =>
      handleFirestoreError(error, OperationType.LIST, 'academy_certificates')
  );
}

// ==================== WHATSAPP PREFERENCES & LOGS ====================

export async function saveWhatsAppPreferences(
  uid: string,
  prefs: {
    phone: string;
    whatsappOptIn: boolean;
    notifyNewColabs: boolean;
    notifyHypotheses: boolean;
    notifyAwards: boolean;
    notifyAcademy: boolean;
  }
): Promise<void> {
  const formatted = formatPhone(prefs.phone) || prefs.phone.trim();
  const privPath = `users/${uid}/private/info`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      phone: formatted.slice(0, 24),
      whatsappOptIn: prefs.whatsappOptIn,
      notifyNewColabs: prefs.notifyNewColabs,
      notifyHypotheses: prefs.notifyHypotheses,
      notifyAwards: prefs.notifyAwards,
      notifyAcademy: prefs.notifyAcademy,
      whatsappOptInDate: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'users', uid), {
      whatsappOptIn: prefs.whatsappOptIn,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privPath);
  }
}

export async function logWhatsAppEvent(params: {
  template: string;
  actorId: string;
  userId?: string;
  userName?: string;
  status: WhatsAppLog['status'];
  error?: string;
  preview: string;
  colabId?: string;
  courseId?: string;
}): Promise<void> {
  const logId = `wa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, 'whatsapp_logs', logId), {
      template: params.template.slice(0, 80),
      actorId: params.actorId,
      userId: (params.userId || '').slice(0, 128),
      userName: (params.userName || '').slice(0, 100),
      status: params.status,
      error: (params.error || '').slice(0, 300),
      preview: params.preview.slice(0, 320),
      colabId: (params.colabId || '').slice(0, 128),
      courseId: (params.courseId || '').slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-fatal audit logging failure
  }
}

export function listenToWhatsAppLogs(
  uid: string,
  userRole: UserRole,
  callback: (logs: WhatsAppLog[]) => void
): Unsubscribe {
  const ref = collection(db, 'whatsapp_logs');
  const q =
    userRole === 'superadmin'
      ? query(ref)
      : query(ref, where('actorId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: WhatsAppLog[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          template: String(d.template ?? ''),
          actorId: String(d.actorId ?? ''),
          userId: typeof d.userId === 'string' && d.userId ? d.userId : undefined,
          userName:
            typeof d.userName === 'string' && d.userName ? d.userName : undefined,
          status: (d.status as WhatsAppLog['status']) ?? 'queued',
          error: typeof d.error === 'string' && d.error ? d.error : undefined,
          preview: String(d.preview ?? ''),
          colabId: typeof d.colabId === 'string' && d.colabId ? d.colabId : undefined,
          courseId:
            typeof d.courseId === 'string' && d.courseId ? d.courseId : undefined,
          createdAt: formatTimestamp(d.createdAt),
        };
      });
      list.sort((a, b) => b.id.localeCompare(a.id));
      callback(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'whatsapp_logs')
  );
}

export function listenToWhatsAppBroadcasts(
  userRole: UserRole,
  callback: (broadcasts: WhatsAppBroadcast[]) => void
): Unsubscribe {
  if (userRole !== 'superadmin') {
    callback([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'whatsapp_broadcasts'),
    (snap) => {
      const items: WhatsAppBroadcast[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          message: String(d.message ?? ''),
          targetGroup: String(d.targetGroup ?? 'all'),
          recipientCount: Number(d.recipientCount ?? 0),
          sentCount: Number(d.sentCount ?? 0),
          failedCount: Number(d.failedCount ?? 0),
          senderId: String(d.senderId ?? ''),
          senderName: String(d.senderName ?? 'Super Admin'),
          createdAt: formatTimestamp(d.createdAt),
        };
      });
      items.sort((a, b) => b.id.localeCompare(a.id));
      callback(items);
    },
    (error) =>
      handleFirestoreError(error, OperationType.LIST, 'whatsapp_broadcasts')
  );
}

export async function logWhatsAppBroadcast(params: {
  message: string;
  targetGroup: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  senderId: string;
  senderName: string;
}): Promise<void> {
  const id = `bc_${Date.now()}`;
  try {
    await setDoc(doc(db, 'whatsapp_broadcasts', id), {
      message: params.message.slice(0, 500),
      targetGroup: params.targetGroup.slice(0, 100),
      recipientCount: params.recipientCount,
      sentCount: params.sentCount,
      failedCount: params.failedCount,
      senderId: params.senderId,
      senderName: params.senderName.slice(0, 100),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `whatsapp_broadcasts/${id}`);
  }
}

export async function fetchOptedInPhonesForAdmin(
  targetUids: string[]
): Promise<string[]> {
  const phones: string[] = [];
  for (const uid of targetUids) {
    try {
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
      if (privSnap.exists()) {
        const d = privSnap.data();
        if (d.whatsappOptIn && typeof d.phone === 'string') {
          const formatted = formatPhone(d.phone);
          if (formatted) phones.push(formatted);
        }
      }
    } catch {
      // skip inaccessible private doc
    }
  }
  return Array.from(new Set(phones));
}

// ==================== BREVO TRANSACTIONAL EMAIL PREFS & LOGS ====================

export async function saveEmailPreferences(
  uid: string,
  prefs: {
    emailOptOut: boolean;
    notifyNewColabs: boolean;
    notifyHypotheses: boolean;
    notifyAwards: boolean;
    notifyAcademy: boolean;
  }
): Promise<void> {
  const privPath = `users/${uid}/private/info`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      emailOptOut: prefs.emailOptOut,
      notifyNewColabs: prefs.notifyNewColabs,
      notifyHypotheses: prefs.notifyHypotheses,
      notifyAwards: prefs.notifyAwards,
      notifyAcademy: prefs.notifyAcademy,
      emailAlertsUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'users', uid), {
      emailOptOut: prefs.emailOptOut,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privPath);
  }
}

export async function logEmailAlert(params: {
  template: string;
  actorId: string;
  userId?: string;
  userName?: string;
  toEmail?: string;
  subject: string;
  status: EmailLog['status'];
  priority?: 'normal' | 'high';
  messageId?: string;
  error?: string;
  colabId?: string;
  courseId?: string;
  templateData?: Record<string, string | number>;
}): Promise<string> {
  const logId = `em_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const sanitizedData: Record<string, string | number> = {};
  if (params.templateData) {
    let count = 0;
    for (const [k, v] of Object.entries(params.templateData)) {
      if (count >= 18) break;
      if (typeof v === 'number') {
        sanitizedData[k] = v;
        count += 1;
      } else if (typeof v === 'string') {
        sanitizedData[k] = v.slice(0, 400);
        count += 1;
      }
    }
  }

  try {
    await setDoc(doc(db, 'email_logs', logId), {
      template: params.template.slice(0, 80),
      actorId: params.actorId,
      userId: (params.userId || '').slice(0, 128),
      userName: (params.userName || '').slice(0, 100),
      toEmailMasked: params.toEmail
        ? maskEmailAddress(params.toEmail).slice(0, 160)
        : '',
      subject: params.subject.slice(0, 200),
      status: params.status,
      priority: params.priority === 'high' ? 'high' : 'normal',
      messageId: (params.messageId || '').slice(0, 160),
      error: (params.error || '').slice(0, 300),
      colabId: (params.colabId || '').slice(0, 128),
      courseId: (params.courseId || '').slice(0, 128),
      ...(Object.keys(sanitizedData).length > 0
        ? { templateData: sanitizedData }
        : {}),
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-fatal audit logging failure
  }
  return logId;
}

export async function updateEmailLogStatus(
  logId: string,
  updates: {
    status: EmailLog['status'];
    toEmail?: string;
    messageId?: string;
    error?: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'email_logs', logId), {
      status: updates.status,
      ...(updates.toEmail
        ? { toEmailMasked: maskEmailAddress(updates.toEmail).slice(0, 160) }
        : {}),
      ...(updates.messageId !== undefined
        ? { messageId: updates.messageId.slice(0, 160) }
        : {}),
      ...(updates.error !== undefined
        ? { error: updates.error.slice(0, 300) }
        : {}),
    });
  } catch {
    // non-fatal
  }
}

export function listenToEmailLogs(
  uid: string,
  userRole: UserRole,
  callback: (logs: EmailLog[]) => void
): Unsubscribe {
  const ref = collection(db, 'email_logs');
  const q =
    userRole === 'superadmin'
      ? query(ref)
      : query(ref, where('actorId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: EmailLog[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          template: String(d.template ?? ''),
          actorId: String(d.actorId ?? ''),
          userId: typeof d.userId === 'string' && d.userId ? d.userId : undefined,
          userName:
            typeof d.userName === 'string' && d.userName ? d.userName : undefined,
          toEmailMasked:
            typeof d.toEmailMasked === 'string' && d.toEmailMasked
              ? d.toEmailMasked
              : undefined,
          subject: String(d.subject ?? ''),
          status: (d.status as EmailLog['status']) ?? 'queued',
          priority: d.priority === 'high' ? 'high' : 'normal',
          messageId:
            typeof d.messageId === 'string' && d.messageId
              ? d.messageId
              : undefined,
          error: typeof d.error === 'string' && d.error ? d.error : undefined,
          colabId:
            typeof d.colabId === 'string' && d.colabId ? d.colabId : undefined,
          courseId:
            typeof d.courseId === 'string' && d.courseId ? d.courseId : undefined,
          templateData:
            d.templateData && typeof d.templateData === 'object'
              ? (d.templateData as Record<string, string | number>)
              : undefined,
          createdAt: formatTimestamp(d.createdAt),
        };
      });
      list.sort((a, b) => b.id.localeCompare(a.id));
      callback(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'email_logs')
  );
}

export function listenToEmailBroadcasts(
  userRole: UserRole,
  callback: (broadcasts: EmailBroadcast[]) => void
): Unsubscribe {
  if (userRole !== 'superadmin') {
    callback([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'email_broadcasts'),
    (snap) => {
      const items: EmailBroadcast[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          subject: String(d.subject ?? ''),
          message: String(d.message ?? ''),
          targetGroup: String(d.targetGroup ?? 'all'),
          recipientCount: Number(d.recipientCount ?? 0),
          sentCount: Number(d.sentCount ?? 0),
          failedCount: Number(d.failedCount ?? 0),
          senderId: String(d.senderId ?? ''),
          senderName: String(d.senderName ?? 'Super Admin'),
          createdAt: formatTimestamp(d.createdAt),
        };
      });
      items.sort((a, b) => b.id.localeCompare(a.id));
      callback(items);
    },
    (error) =>
      handleFirestoreError(error, OperationType.LIST, 'email_broadcasts')
  );
}

export async function logEmailBroadcast(params: {
  subject: string;
  message: string;
  targetGroup: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  senderId: string;
  senderName: string;
}): Promise<void> {
  const id = `ebc_${Date.now()}`;
  try {
    await setDoc(doc(db, 'email_broadcasts', id), {
      subject: params.subject.slice(0, 200),
      message: params.message.slice(0, 3000),
      targetGroup: params.targetGroup.slice(0, 100),
      recipientCount: params.recipientCount,
      sentCount: params.sentCount,
      failedCount: params.failedCount,
      senderId: params.senderId,
      senderName: params.senderName.slice(0, 100),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `email_broadcasts/${id}`
    );
  }
}

export async function fetchUserEmailOptStatusForAdmin(uid: string): Promise<{
  email: string;
  emailOptOut: boolean;
  notifyNewColabs: boolean;
  notifyHypotheses: boolean;
  notifyAwards: boolean;
  notifyAcademy: boolean;
} | null> {
  try {
    const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (!privSnap.exists()) return null;
    const d = privSnap.data();
    const email = typeof d.email === 'string' ? d.email.trim() : '';
    if (!email) return null;
    return {
      email,
      emailOptOut: Boolean(d.emailOptOut ?? false),
      notifyNewColabs: d.notifyNewColabs !== false,
      notifyHypotheses: d.notifyHypotheses !== false,
      notifyAwards: d.notifyAwards !== false,
      notifyAcademy: d.notifyAcademy !== false,
    };
  } catch {
    return null;
  }
}

export async function fetchOptedInEmailsForAdmin(
  targetUids: string[]
): Promise<Array<{ uid: string; email: string; name: string }>> {
  const results: Array<{ uid: string; email: string; name: string }> = [];
  const seen = new Set<string>();
  for (const uid of targetUids) {
    try {
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
      if (privSnap.exists()) {
        const d = privSnap.data();
        const email = typeof d.email === 'string' ? d.email.trim() : '';
        if (email && d.emailOptOut !== true && !seen.has(email.toLowerCase())) {
          seen.add(email.toLowerCase());
          results.push({ uid, email, name: email.split('@')[0] });
        }
      }
    } catch {
      // skip inaccessible private doc
    }
  }
  return results;
}

