export type UserRole =
  | 'superadmin'
  | 'orgadmin'
  | 'owner'
  | 'contributor'
  | 'validator';

export type PermissionAction =
  | 'CREATE_COLAB'
  | 'DELETE_COLAB'
  | 'RELEASE_BOUNTY'
  | 'MANAGE_USERS'
  | 'VIEW_ADMIN'
  | 'CONFIGURE_ORG'
  | 'SUBMIT_DELIVERABLE'
  | 'VALIDATE_SUBMISSION'
  | 'MANAGE_PLATFORM'
  | 'LINK_RESOURCES';

export type ColabStatus = 'Open' | 'In Progress' | 'Closed' | 'Suspended';

export type BountyStatus = 'unfunded' | 'escrowed' | 'released' | 'disputed';

export type ColabDomain =
  | 'Biomedical Maintenance'
  | 'Device Calibration'
  | 'Clinical Workflow'
  | 'Hospital Ops'
  | 'Medical Devices'
  | 'AI in Health'
  | 'Sterilization'
  | 'Radiology'
  | 'Lab Equipment';

export type ScreenRoute =
  | 'home'
  | 'create'
  | 'workspace'
  | 'academy'
  | 'alerts'
  | 'profile'
  | 'admin'
  | 'wizard';

export type WorkspaceTab = 'problem' | 'hypotheses' | 'insights' | 'deliverables';

export type FeedFilter = 'All' | 'Open' | 'In Progress' | 'Closed' | 'My Colabs';

export type InsightType = 'Data' | 'Protocol' | 'Research' | 'Tool';

export type AIEngineId = 'gemini' | 'claude' | 'gpt4o';

export type AIOutputType =
  | 'hypothesis'
  | 'full_solution'
  | 'checklist'
  | 'protocol';

export type AIDepth = 'quick' | 'standard' | 'deep';

export interface Hypothesis {
  id: string;
  colabId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  timestamp: string;
  upvotes: number;
  upvoterIds: string[];
  replyCount?: number;
  upvotedByMe?: boolean;
  isAI?: boolean;
  aiEngine?: AIEngineId;
  aiEngineName?: string;
  outputType?: AIOutputType;
  depth?: AIDepth;
}

export interface Insight {
  id: string;
  colabId: string;
  authorId: string;
  authorName: string;
  type: InsightType;
  title: string;
  summary: string;
  url?: string;
  sourceLabel: string;
  timestamp: string;
}

export interface Deliverable {
  id: string;
  colabId: string;
  colabOwnerId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  fileName: string;
  fileSize: string;
  fileUrl?: string;
  summary: string;
  timestamp: string;
  status: 'Pending Review' | 'Accepted' | 'Rejected';
  rejectionReason?: string;
}

export interface Colab {
  id: string;
  title: string;
  domain: ColabDomain;
  description: string;
  deliverableCriteria: string;
  bounty: number;
  bountyStatus: BountyStatus;
  status: ColabStatus;
  deadlineDate: string;
  daysLeftLabel: string;
  tags: string[];
  contributorsCount: number;
  contributorInitials: string[];
  allowTeamCollaboration: boolean;
  requireNda: boolean;
  featured?: boolean;
  ownerId: string;
  ownerName: string;
  ownerRole: string;
  ownerInstitution: string;
  orgId?: string;
  isOwner: boolean;
  joinedByMe?: boolean;
  attachmentName?: string;
  attachmentSize?: string;
  attachmentUrl?: string;
  disputeNotes?: string;
  academyPipelineStatus?:
    | 'None'
    | 'Under Review'
    | 'Approved'
    | 'In Production'
    | 'Published';
  hypotheses: Hypothesis[];
  insights: Insight[];
  deliverables: Deliverable[];
  createdAt: string;
}

export interface ColabDraft {
  title: string;
  domain: ColabDomain;
  description: string;
  tagsText: string;
  attachmentName?: string;
  attachmentSize?: string;
  bounty: string;
  deadlineDate: string;
  deliverableCriteria: string;
  allowTeamCollaboration: boolean;
  requireNda: boolean;
  savedAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  title: string;
  location: string;
  institution: string;
  role: UserRole;
  status: 'active' | 'suspended';
  orgId?: string;
  reputation: string;
  reputationScore: number;
  specializations: string[];
  yearsExperience: string;
  bio: string;
  photoUrl?: string;
  onboardingCompleted: boolean;
  availableBalance: number;
  pendingPayouts: number;
  totalWithdrawn: number;
  payoutUpiOrAccount?: string;
  baseCreated: number;
  baseSolved: number;
  baseEarned: number;
  phone?: string;
  whatsappOptIn?: boolean;
  emailOptOut?: boolean;
  notifyNewColabs?: boolean;
  notifyHypotheses?: boolean;
  notifyAwards?: boolean;
  notifyAcademy?: boolean;
}

export type ResourceType =
  | 'bme_portal'
  | 'funnel_autopilot'
  | 'biomed_agent'
  | 'ai_clinic'
  | 'custom';

export interface LinkedResource {
  id: string;
  type: ResourceType;
  name: string;
  url: string;
  token?: string;
  enabled: boolean;
}

export interface Organization {
  id: string;
  name: string;
  type:
    | 'Hospital'
    | 'Clinic'
    | 'Diagnostic Centre'
    | 'Biomedical Company'
    | 'Research Institution'
    | 'Other';
  adminId: string;
  adminEmail: string;
  brandColor: string;
  teamSize: number;
  status: 'active' | 'suspended';
  linkedResources: LinkedResource[];
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  colabId: string;
  colabTitle: string;
  payerId: string;
  payerName: string;
  payeeId?: string;
  payeeName?: string;
  grossAmount: number;
  platformFee: number;
  validatorFee: number;
  contributorPayout: number;
  razorpayPaymentId?: string;
  status: 'escrowed' | 'payout_pending' | 'completed' | 'disputed';
  createdAt: string;
}

export type NotificationType =
  | 'hypothesis_added'
  | 'ai_hypothesis'
  | 'bounty_released'
  | 'contributor_joined'
  | 'deliverable_submitted'
  | 'colab_accepted'
  | 'colab_rejected'
  | 'payment_received';

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  colabId: string;
  targetTab: WorkspaceTab;
}

export interface PlatformConfig {
  maintenanceMode: boolean;
  platformFeePercent: number;
  validatorFeePercent: number;
  minBounty: number;
  announcementBanner: string;
  featuredDomains: string[];
  razorpayMode?: 'test' | 'live';
  stripeStatus?: 'coming_soon' | 'active';
}

export interface FeeBreakdown {
  gross: number;
  platformFee: number;
  validatorFee: number;
  contributorPayout: number;
}

export type AcademyDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AcademyModule {
  id: string;
  title: string;
  duration: string;
  previewAvailable: boolean;
  embedUrl?: string;
  notesSummary: string;
  quizQuestion: string;
}

export interface AcademyCourse {
  id: string;
  title: string;
  domain: string;
  description: string;
  price: number;
  isFree: boolean;
  moduleCount: number;
  duration: string;
  difficulty: AcademyDifficulty;
  instructorName: string;
  instructorCredential: string;
  instructorLinkedin?: string;
  graphyEmbedUrl?: string;
  originColabId?: string;
  originColabTitle?: string;
  badge?: '' | 'NEW' | 'POPULAR' | 'FEATURED';
  enrolledCount: number;
  rating: number;
  published: boolean;
  featured?: boolean;
  modules: AcademyModule[];
  createdAt?: string;
}

export interface AcademyEnrollment {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  domain: string;
  pricePaid: number;
  paymentMethod: 'free' | 'razorpay' | 'colab_unlock' | 'path_bundle';
  paymentRef?: string;
  completedModules: string[];
  progressPercent: number;
  status: 'active' | 'completed';
  enrolledAt: string;
}

export interface AcademyCertificate {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  domain: string;
  instructorName: string;
  issuedAt: string;
}

export interface LearningPath {
  id: string;
  title: string;
  levelLabel: string;
  coursesCount: number;
  duration: string;
  price: number;
  savePercent: number;
  accent: 'violet' | 'cyan' | 'amber';
  badge?: string;
  includes: string[];
  courseIds: string[];
}

export type WhatsAppTemplateKey =
  | 'colab_created'
  | 'hypothesis_added'
  | 'contributor_joined'
  | 'deliverable_submitted'
  | 'colab_awarded'
  | 'payout_processed'
  | 'ai_solve_complete'
  | 'academy_enrolled'
  | 'course_module_reminder'
  | 'certificate_ready'
  | 'new_course_alert'
  | 'superadmin_alert';

export interface WhatsAppLog {
  id: string;
  template: WhatsAppTemplateKey | string;
  userId?: string;
  userName?: string;
  actorId: string;
  status: 'sent' | 'failed' | 'queued' | 'skipped';
  error?: string;
  preview: string;
  colabId?: string;
  courseId?: string;
  createdAt: string;
}

export interface WhatsAppBroadcast {
  id: string;
  message: string;
  targetGroup: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  senderId: string;
  senderName: string;
  createdAt: string;
}

export type EmailTemplateKey =
  | 'colab_created'
  | 'hypothesis_added'
  | 'contributor_joined'
  | 'deliverable_submitted'
  | 'colab_awarded'
  | 'colab_not_won'
  | 'payout_processed'
  | 'ai_solve_complete'
  | 'academy_enrolled'
  | 'certificate_ready'
  | 'superadmin_digest';

export interface EmailLog {
  id: string;
  template: EmailTemplateKey | string;
  userId?: string;
  userName?: string;
  actorId: string;
  toEmailMasked?: string;
  subject: string;
  status: 'sent' | 'failed' | 'queued' | 'skipped';
  priority?: 'normal' | 'high';
  messageId?: string;
  error?: string;
  colabId?: string;
  courseId?: string;
  templateData?: Record<string, string | number>;
  createdAt: string;
}

export interface EmailBroadcast {
  id: string;
  subject: string;
  message: string;
  targetGroup: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  senderId: string;
  senderName: string;
  createdAt: string;
}

