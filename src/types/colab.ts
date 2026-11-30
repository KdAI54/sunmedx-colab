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
