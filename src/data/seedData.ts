import type {
  Colab,
  LinkedResource,
  NotificationItem,
  Organization,
  PlatformConfig,
  UserProfile,
} from '../types/colab';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const clean = parts.filter((p) => !/^(dr\.?|mr\.?|ms\.?|prof\.?)$/i.test(p));
  const target = clean.length >= 2 ? clean : parts;
  return `${target[0][0] ?? ''}${target[target.length - 1][0] ?? ''}`.toUpperCase();
}

export function computeDaysLeftLabel(deadlineDate: string): string {
  const target = new Date(`${deadlineDate}T23:59:59`);
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (Number.isNaN(diffDays)) return '7 days left';
  if (diffDays <= 0) return 'Due today';
  if (diffDays === 1) return '1 day left';
  return `${diffDays} days left`;
}

export function futureDateIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  maintenanceMode: false,
  platformFeePercent: 12,
  validatorFeePercent: 5,
  minBounty: 500,
  announcementBanner: '',
  featuredDomains: [
    'Biomedical Maintenance',
    'Device Calibration',
    'Clinical Workflow',
    'AI in Health',
  ],
  razorpayMode: 'test',
  stripeStatus: 'coming_soon',
};

export const DEFAULT_SUNMEDX_RESOURCES: LinkedResource[] = [
  {
    id: 'res-bme-portal',
    type: 'bme_portal',
    name: 'SunMedX BME Portal',
    url: '',
    token: '',
    enabled: false,
  },
  {
    id: 'res-funnel-autopilot',
    type: 'funnel_autopilot',
    name: 'SunMedX Funnel Autopilot',
    url: '',
    token: '',
    enabled: false,
  },
  {
    id: 'res-biomed-agent',
    type: 'biomed_agent',
    name: 'SunMedX Agentic Biomed',
    url: '',
    token: '',
    enabled: false,
  },
  {
    id: 'res-ai-clinic',
    type: 'ai_clinic',
    name: 'SunMedX AI Clinic',
    url: '',
    token: '',
    enabled: false,
  },
];

export const DEFAULT_PROFILE: UserProfile = {
  uid: 'demo-user',
  name: 'Dr. Aarav Mehta',
  email: 'aarav.mehta@sunmedx.in',
  title: 'Senior Biomedical Engineer',
  location: 'Bengaluru, India',
  institution: 'SunMedX Clinical Engineering Network',
  role: 'superadmin',
  status: 'active',
  orgId: 'org-sunmedx-hq',
  reputation: 'Top Solver',
  reputationScore: 940,
  specializations: [
    'Biomedical Maintenance',
    'Device Calibration',
    'ICU Equipment',
  ],
  yearsExperience: '8+ years',
  bio: 'Leading preventive maintenance standardization and clinical metrology protocols across multi-specialty ICUs in India.',
  onboardingCompleted: true,
  availableBalance: 24500,
  pendingPayouts: 3500,
  totalWithdrawn: 12000,
  baseCreated: 3,
  baseSolved: 7,
  baseEarned: 24500,
};

export const SEED_USERS_DIRECTORY: Array<{
  uid: string;
  name: string;
  email: string;
  title: string;
  location: string;
  institution: string;
  role: UserProfile['role'];
  status: 'active' | 'suspended';
  orgId: string;
  reputation: string;
  reputationScore: number;
}> = [
  {
    uid: 'seed_user_aarav',
    name: 'Dr. Aarav Mehta',
    email: 'aarav.mehta@sunmedx.in',
    title: 'Senior Biomedical Engineer',
    location: 'Bengaluru, India',
    institution: 'SunMedX Clinical Ops',
    role: 'superadmin',
    status: 'active',
    orgId: 'org-sunmedx-hq',
    reputation: 'Top Solver',
    reputationScore: 940,
  },
  {
    uid: 'seed_user_priya',
    name: 'Priya Krishnan',
    email: 'priya.krishnan@apollobme.in',
    title: 'Clinical Equipment Specialist',
    location: 'Chennai, India',
    institution: 'Apollo Clinical Ops',
    role: 'contributor',
    status: 'active',
    orgId: 'org-sunmedx-hq',
    reputation: 'Rising Star',
    reputationScore: 780,
  },
  {
    uid: 'seed_user_neha',
    name: 'Neha Kulkarni',
    email: 'neha.kulkarni@narayana.org',
    title: 'Hospital Ops & Metrology Lead',
    location: 'Hyderabad, India',
    institution: 'Narayana Diagnostics',
    role: 'owner',
    status: 'active',
    orgId: 'org-narayana-hyd',
    reputation: 'Validator Pro',
    reputationScore: 860,
  },
];

export const INITIAL_ORGANIZATIONS: Organization[] = [
  {
    id: 'org-sunmedx-hq',
    name: 'SunMedX Clinical Engineering Network',
    type: 'Biomedical Company',
    adminId: 'seed_user_aarav',
    adminEmail: 'ops@sunmedx.in',
    brandColor: '#06B6D4',
    teamSize: 28,
    status: 'active',
    linkedResources: [
      {
        id: 'res-bme-portal',
        type: 'bme_portal',
        name: 'SunMedX BME Portal',
        url: 'https://bme.sunmedx.in',
        enabled: true,
      },
      {
        id: 'res-biomed-agent',
        type: 'biomed_agent',
        name: 'SunMedX Agentic Biomed',
        url: 'https://agent.sunmedx.in',
        enabled: true,
      },
    ],
    createdAt: '2026-10-15',
  },
];

export const INITIAL_COLABS: Colab[] = [
  {
    id: 'colab-ventilator-pm',
    title: 'Ventilator PM checklist automation',
    domain: 'Biomedical Maintenance',
    description:
      'Need a digital checklist system for preventive maintenance of ICU ventilators across 3 hospitals, tracking sensor swaps, leak checks, and compliance sign-offs.',
    deliverableCriteria:
      'Deliver an interactive protocol specification or lightweight web checklist schema covering daily pre-use tests, quarterly O2 cell & flow-sensor calibration, and exportable NABH audit logs.',
    bounty: 5000,
    bountyStatus: 'escrowed',
    status: 'Open',
    deadlineDate: futureDateIso(3),
    daysLeftLabel: '3 days left',
    tags: ['ICU', 'Ventilator', 'NABH', 'Preventive Maintenance'],
    contributorsCount: 4,
    contributorInitials: ['AM', 'PK', 'SR'],
    allowTeamCollaboration: true,
    requireNda: false,
    featured: true,
    ownerId: 'demo-user',
    ownerName: 'Dr. Aarav Mehta',
    ownerRole: 'Senior Biomedical Engineer',
    ownerInstitution: 'Apollo Clinical Ops',
    orgId: 'org-sunmedx-hq',
    isOwner: true,
    joinedByMe: true,
    attachmentName: 'ICU_Ventilator_PM_Schedule_v2.pdf',
    attachmentSize: '420 KB',
    createdAt: '2 days ago',
    hypotheses: [
      {
        id: 'hyp-1',
        colabId: 'colab-ventilator-pm',
        authorId: 'seed_user_priya',
        authorName: 'Priya Krishnan',
        authorRole: 'Clinical Equipment Specialist',
        content:
          'Standardizing QR asset tags on each ventilator chassis tied to an offline-capable progressive checklist cuts missed filter-change intervals by 65% across multi-campus ICUs.',
        timestamp: '3 hours ago',
        upvotes: 9,
        upvoterIds: [],
        replyCount: 2,
        upvotedByMe: false,
      },
      {
        id: 'hyp-2',
        colabId: 'colab-ventilator-pm',
        authorId: 'seed_user_sandeep',
        authorName: 'Sandeep Rao',
        authorRole: 'Respiratory Care Lead',
        content:
          'Separating 500-hour O2 cell verification from 2,000-hour turbine overhaul prompts prevents technician fatigue and flags failing galvanic cells early.',
        timestamp: '1 day ago',
        upvotes: 6,
        upvoterIds: [],
        replyCount: 1,
        upvotedByMe: true,
      },
    ],
    insights: [
      {
        id: 'ins-1',
        colabId: 'colab-ventilator-pm',
        authorId: 'seed_user_priya',
        authorName: 'Priya Krishnan',
        type: 'Protocol',
        title: 'ISO 80601-2-12 Preventive Inspection Intervals Reference',
        summary:
          'Summary table mapping tidal volume tolerance (±10%) and PEEP stability thresholds for critical care ventilators.',
        url: 'https://www.iso.org/standard/72069.html',
        sourceLabel: 'iso.org · Protocol',
        timestamp: '5 hours ago',
      },
      {
        id: 'ins-2',
        colabId: 'colab-ventilator-pm',
        authorId: 'seed_user_rohan',
        authorName: 'Rohan Deshmukh',
        type: 'Data',
        title: 'NABH Biomedical Equipment Audit Log Template',
        summary:
          'Required compliance columns: Asset ID, Serial, Last PM Date, Next Due, Test Analyzer Cert #, Engineer Sign-off.',
        url: 'https://nabh.co',
        sourceLabel: 'nabh.co · Data',
        timestamp: '1 day ago',
      },
    ],
    deliverables: [
      {
        id: 'del-1',
        colabId: 'colab-ventilator-pm',
        colabOwnerId: 'demo-user',
        authorId: 'seed_user_priya',
        authorName: 'Priya Krishnan',
        authorRole: 'Clinical Equipment Specialist',
        fileName: 'Ventilator_PM_Digital_SOP_Bundle.json',
        fileSize: '148 KB',
        summary:
          'Complete 18-point digital preventive maintenance schema with pass/fail tolerances for Dräger Evita & Mindray SV300 units, plus QR scan workflow.',
        timestamp: '45 mins ago',
        status: 'Pending Review',
      },
    ],
  },
  {
    id: 'colab-ecg-drift',
    title: 'ECG calibration drift — root cause analysis',
    domain: 'Device Calibration',
    description:
      '12-lead ECG machines showing 0.5mV drift post-servicing across outpatient cardiology wards. Need documented root cause and standardized fix protocol.',
    deliverableCriteria:
      'Step-by-step troubleshooting flowchart isolating lead cable impedance, right-leg drive reference grounding, and DAC gain trim verification using a 1mV/10Hz phantom simulator.',
    bounty: 3500,
    bountyStatus: 'escrowed',
    status: 'In Progress',
    deadlineDate: futureDateIso(5),
    daysLeftLabel: '5 days left',
    tags: ['12-Lead ECG', 'Metrology', 'Calibration', 'IEC 60601'],
    contributorsCount: 2,
    contributorInitials: ['NK', 'AM'],
    allowTeamCollaboration: true,
    requireNda: false,
    featured: false,
    ownerId: 'seed_user_neha',
    ownerName: 'Neha Kulkarni',
    ownerRole: 'Metrology & Calibration Lead',
    ownerInstitution: 'Narayana Diagnostics',
    orgId: 'org-narayana-hyd',
    isOwner: false,
    joinedByMe: true,
    attachmentName: 'ECG_12Lead_Baseline_Trace.csv',
    attachmentSize: '890 KB',
    createdAt: '4 days ago',
    hypotheses: [
      {
        id: 'hyp-3',
        colabId: 'colab-ecg-drift',
        authorId: 'seed_user_vikram',
        authorName: 'Vikram Joshi',
        authorRole: 'Field Service Engineer',
        content:
          'Post-servicing drift of ~0.5mV typically traces to oxidized shield terminations inside trunk cables or non-OEM Ag/AgCl snap adapters introducing DC offset polarization.',
        timestamp: '6 hours ago',
        upvotes: 11,
        upvoterIds: [],
        replyCount: 0,
        upvotedByMe: false,
      },
      {
        id: 'hyp-4',
        colabId: 'colab-ecg-drift',
        authorId: 'seed_user_neha',
        authorName: 'Neha Kulkarni',
        authorRole: 'Metrology & Calibration Lead',
        content:
          'Measured baseline wander disappears when switching from ward AC mains to battery power—pointing to an Earth-leakage mismatch on the isolation transformer.',
        timestamp: '2 days ago',
        upvotes: 7,
        upvoterIds: [],
        replyCount: 1,
        upvotedByMe: false,
      },
    ],
    insights: [
      {
        id: 'ins-3',
        colabId: 'colab-ecg-drift',
        authorId: 'seed_user_vikram',
        authorName: 'Vikram Joshi',
        type: 'Research',
        title: 'IEC 60601-2-25 Diagnostic ECG Baseline Stability Limits',
        summary:
          'Permissible DC offset tolerance (±300mV polarization recovery) and calibration pulse amplitude accuracy (±5% at 1.0 mV).',
        url: 'https://webstore.iec.ch',
        sourceLabel: 'iec.ch · Research',
        timestamp: '1 day ago',
      },
      {
        id: 'ins-4',
        colabId: 'colab-ecg-drift',
        authorId: 'seed_user_aarav',
        authorName: 'Dr. Aarav Mehta',
        type: 'Data',
        title: 'Fluke ProSim 8 Multi-Lead Impedance Bench Test Notes',
        summary:
          'Bench comparison across 6 serviced units: 4 showed 14kΩ imbalance on LA/LL trunk pins prior to contact cleaning.',
        sourceLabel: 'Internal Bench Data · 6 Units',
        timestamp: '2 days ago',
      },
    ],
    deliverables: [
      {
        id: 'del-2',
        colabId: 'colab-ecg-drift',
        colabOwnerId: 'seed_user_neha',
        authorId: 'seed_user_vikram',
        authorName: 'Vikram Joshi',
        authorRole: 'Field Service Engineer',
        fileName: 'ECG_05mV_Drift_RCA_Protocol.pdf',
        fileSize: '612 KB',
        summary:
          'Root-cause isolation tree and post-service verification checklist covering trunk impedance, isolation leakage, and 1mV square-wave test.',
        timestamp: '3 hours ago',
        status: 'Pending Review',
      },
    ],
  },
  {
    id: 'colab-ot-handover',
    title: 'OT equipment handover digital workflow',
    domain: 'Clinical Workflow',
    description:
      'Design a digital handover protocol for OT equipment between shifts, replacing paper logbooks for anaesthesia workstations, electrosurgical units, and monitors.',
    deliverableCriteria:
      'Shift-change checklist architecture with 60-second readiness sign-off, fault escalation trigger to biomed on-call, and discrepancy audit trail.',
    bounty: 2500,
    bountyStatus: 'escrowed',
    status: 'Open',
    deadlineDate: futureDateIso(7),
    daysLeftLabel: '7 days left',
    tags: ['OT Ops', 'Shift Handover', 'Anaesthesia', 'Patient Safety'],
    contributorsCount: 6,
    contributorInitials: ['RT', 'SM', 'AK'],
    allowTeamCollaboration: true,
    requireNda: false,
    featured: false,
    ownerId: 'seed_user_ritu',
    ownerName: 'Dr. Ritu Sharma',
    ownerRole: 'OT Nursing & Ops Coordinator',
    ownerInstitution: 'Fortis Surgical Wing',
    isOwner: false,
    joinedByMe: false,
    createdAt: '5 days ago',
    hypotheses: [
      {
        id: 'hyp-5',
        colabId: 'colab-ot-handover',
        authorId: 'seed_user_ananya',
        authorName: 'Ananya Nair',
        authorRole: 'Perioperative Nurse Lead',
        content:
          'Limiting the shift handover to 6 critical "Red-Flag" readiness items (O2 backup cylinder PSI, suction vacuum, ESU return pad alarm, monitor battery) achieves >94% nurse adoption.',
        timestamp: '10 hours ago',
        upvotes: 14,
        upvoterIds: [],
        replyCount: 3,
        upvotedByMe: false,
      },
      {
        id: 'hyp-6',
        colabId: 'colab-ot-handover',
        authorId: 'seed_user_karthik',
        authorName: 'Karthik Verma',
        authorRole: 'Hospital Operations Analyst',
        content:
          'Auto-routing "Needs Biomed Check" flags directly to pager escalation slashes morning first-case OT delays by 18 minutes on average.',
        timestamp: '2 days ago',
        upvotes: 8,
        upvoterIds: [],
        replyCount: 0,
        upvotedByMe: false,
      },
    ],
    insights: [
      {
        id: 'ins-5',
        colabId: 'colab-ot-handover',
        authorId: 'seed_user_ananya',
        authorName: 'Ananya Nair',
        type: 'Protocol',
        title: 'WHO Surgical Safety Checklist — Equipment Readiness Annex',
        summary:
          'Key anaesthesia machine and pulse oximetry verification steps prior to induction.',
        url: 'https://www.who.int/teams/integrated-health-services/patient-safety/research/safe-surgery',
        sourceLabel: 'who.int · Protocol',
        timestamp: '1 day ago',
      },
      {
        id: 'ins-6',
        colabId: 'colab-ot-handover',
        authorId: 'seed_user_karthik',
        authorName: 'Karthik Verma',
        type: 'Data',
        title: 'OT Morning Delay Root-Cause Log (Q3 Sample)',
        summary:
          '38% of equipment delays stemmed from missing SpO2 finger probes or uncharged syringe pumps during 07:00 shift change.',
        sourceLabel: 'Surgical Ops Telemetry · Q3',
        timestamp: '3 days ago',
      },
    ],
    deliverables: [
      {
        id: 'del-3',
        colabId: 'colab-ot-handover',
        colabOwnerId: 'seed_user_ritu',
        authorId: 'seed_user_ananya',
        authorName: 'Ananya Nair',
        authorRole: 'Perioperative Nurse Lead',
        fileName: 'OT_Shift_Handover_Wireframe_Flow.pdf',
        fileSize: '340 KB',
        summary:
          'Complete two-step mobile sign-off flow for incoming/outgoing OT technicians with instant biomed ticket dispatch.',
        timestamp: '1 day ago',
        status: 'Pending Review',
      },
    ],
  },
  {
    id: 'colab-infusion-ai',
    title: 'AI-based fault prediction for infusion pumps',
    domain: 'AI in Health',
    description:
      'Build or propose an ML model approach to predict infusion pump failures before they occur in ward settings using occlusion pressure spikes and battery decay curves.',
    deliverableCriteria:
      'Feature engineering blueprint, lightweight time-series anomaly detection architecture (deployable at edge or hospital server), and precision/recall evaluation plan.',
    bounty: 8000,
    bountyStatus: 'escrowed',
    status: 'Open',
    deadlineDate: futureDateIso(10),
    daysLeftLabel: '10 days left',
    tags: ['Infusion Pump', 'Predictive ML', 'Telemetry', 'Anomaly Detection'],
    contributorsCount: 1,
    contributorInitials: ['DR', 'AM', 'VK'],
    allowTeamCollaboration: true,
    requireNda: true,
    featured: true,
    ownerId: 'seed_user_devansh',
    ownerName: 'Devansh Raj',
    ownerRole: 'Health AI Architect',
    ownerInstitution: 'MedTech Innovation Lab',
    isOwner: false,
    joinedByMe: false,
    createdAt: '1 day ago',
    hypotheses: [
      {
        id: 'hyp-7',
        colabId: 'colab-infusion-ai',
        authorId: 'seed_user_devansh',
        authorName: 'Devansh Raj',
        authorRole: 'Health AI Architect',
        content:
          'Tracking stepper-motor current ripple alongside downstream pressure transducer variance gives a 14-day early warning window for peristaltic finger wear.',
        timestamp: '8 hours ago',
        upvotes: 12,
        upvoterIds: [],
        replyCount: 1,
        upvotedByMe: false,
      },
      {
        id: 'hyp-8',
        colabId: 'colab-infusion-ai',
        authorId: 'seed_user_meera',
        authorName: 'Meera Iyer',
        authorRole: 'Biomedical Data Scientist',
        content:
          'An Isolation Forest + rolling Z-score baseline per pump model outperforms global thresholds because ICU vs. oncology wards have vastly different infusion rate distributions.',
        timestamp: '18 hours ago',
        upvotes: 9,
        upvoterIds: [],
        replyCount: 0,
        upvotedByMe: false,
      },
    ],
    insights: [
      {
        id: 'ins-7',
        colabId: 'colab-infusion-ai',
        authorId: 'seed_user_meera',
        authorName: 'Meera Iyer',
        type: 'Research',
        title: 'FDA Infusion Pump Total Product Life Cycle Guidance',
        summary:
          'Top reported field failure modes: air-in-line false alarms, battery cell degradation, and downstream occlusion sensor drift.',
        url: 'https://www.fda.gov/medical-devices',
        sourceLabel: 'fda.gov · Research',
        timestamp: '12 hours ago',
      },
      {
        id: 'ins-8',
        colabId: 'colab-infusion-ai',
        authorId: 'seed_user_devansh',
        authorName: 'Devansh Raj',
        type: 'Tool',
        title: 'Infusion Pump Error Log Feature Schema (12,400 Cycles)',
        summary:
          'Sample telemetry fields: motor_ma_peak, occlusion_kpa_mean, battery_sag_mv, air_bubble_retries.',
        sourceLabel: 'MedTech Lab Dataset · Tool',
        timestamp: '1 day ago',
      },
    ],
    deliverables: [
      {
        id: 'del-4',
        colabId: 'colab-infusion-ai',
        colabOwnerId: 'seed_user_devansh',
        authorId: 'seed_user_meera',
        authorName: 'Meera Iyer',
        authorRole: 'Biomedical Data Scientist',
        fileName: 'InfusionPump_Predictive_Maintenance_Spec.md',
        fileSize: '84 KB',
        summary:
          'End-to-end feature pipeline using rolling 48h motor-current variance and battery internal resistance estimates to flag pumps prior to ward failure.',
        timestamp: '5 hours ago',
        status: 'Pending Review',
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    userId: 'demo-user',
    type: 'hypothesis_added',
    title: 'New hypothesis on your Colab',
    message:
      'Priya Krishnan shared a QR asset-tag checklist hypothesis on "Ventilator PM checklist automation".',
    timestamp: '3 hours ago',
    read: false,
    colabId: 'colab-ventilator-pm',
    targetTab: 'hypotheses',
  },
  {
    id: 'notif-2',
    userId: 'demo-user',
    type: 'bounty_released',
    title: '⊕ Colab Awarded',
    message:
      '₹4,500 recognition was awarded to your account for solving "Dialysis RO conductivity alarm tuning".',
    timestamp: 'Yesterday',
    read: false,
    colabId: 'colab-ecg-drift',
    targetTab: 'problem',
  },
  {
    id: 'notif-3',
    userId: 'demo-user',
    type: 'contributor_joined',
    title: 'New contributor joined',
    message:
      'Sandeep Rao (Respiratory Care Lead) joined "Ventilator PM checklist automation".',
    timestamp: '1 day ago',
    read: true,
    colabId: 'colab-ventilator-pm',
    targetTab: 'problem',
  },
  {
    id: 'notif-4',
    userId: 'demo-user',
    type: 'deliverable_submitted',
    title: 'Deliverable submitted for review',
    message:
      'Priya Krishnan uploaded "Ventilator_PM_Digital_SOP_Bundle.json" for your review.',
    timestamp: '45 mins ago',
    read: false,
    colabId: 'colab-ventilator-pm',
    targetTab: 'deliverables',
  },
];
