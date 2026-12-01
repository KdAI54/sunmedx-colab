import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  GraduationCap,
  Layers,
  Mail,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AcademyCourse,
  AcademyEnrollment,
  Colab,
  ColabStatus,
  EmailBroadcast,
  EmailLog,
  Organization,
  PaymentRecord,
  PlatformConfig,
  UserProfile,
  UserRole,
  WhatsAppBroadcast,
  WhatsAppLog,
} from '../types/colab';
import { formatINR } from '../data/seedData';
import { hasPermission } from '../lib/roles';
import { RoleBadgeText, StatusIndicator } from './BrandPrimitives';
import { AdminAcademyPanel } from './AdminAcademyPanel';
import { AdminEmailPanel } from './AdminEmailPanel';

type AdminTab =
  | 'overview'
  | 'users'
  | 'colabs'
  | 'organizations'
  | 'payments'
  | 'academy'
  | 'email'
  | 'whatsapp'
  | 'config';

interface AdminDashboardProps {
  currentUser: UserProfile;
  users: UserProfile[];
  colabs: Colab[];
  organizations: Organization[];
  payments: PaymentRecord[];
  platformConfig: PlatformConfig;
  onUpdateUserRole: (uid: string, role: UserRole) => Promise<void>;
  onToggleUserStatus: (
    uid: string,
    status: 'active' | 'suspended'
  ) => Promise<void>;
  onUpdateColab: (
    colabId: string,
    updates: Partial<{
      status: ColabStatus;
      featured: boolean;
      disputeNotes: string;
    }>
  ) => Promise<void>;
  onDeleteColab: (colabId: string) => Promise<void>;
  onOpenColab: (colabId: string) => void;
  onCreateOrg: (params: {
    name: string;
    type: Organization['type'];
    adminEmail: string;
    teamSize: number;
  }) => Promise<void>;
  onOpenResourceWizard: () => void;
  onMarkPayoutCompleted: (paymentId: string) => Promise<void>;
  onSavePlatformConfig: (next: PlatformConfig) => Promise<void>;
  academyCourses?: AcademyCourse[];
  academyEnrollments?: AcademyEnrollment[];
  emailLogs?: EmailLog[];
  emailBroadcasts?: EmailBroadcast[];
  whatsappLogs?: WhatsAppLog[];
  whatsappBroadcasts?: WhatsAppBroadcast[];
  onSaveAcademyCourse?: (
    course: Omit<AcademyCourse, 'id' | 'createdAt'> & { id?: string }
  ) => Promise<void>;
  onDeleteAcademyCourse?: (courseId: string) => Promise<void>;
  onUpdateColabPipeline?: (
    colabId: string,
    status: NonNullable<Colab['academyPipelineStatus']>
  ) => Promise<void>;
  onToast?: (msg: string) => void;
}

export function AdminDashboard({
  currentUser,
  users,
  colabs,
  organizations,
  payments,
  platformConfig,
  onUpdateUserRole,
  onToggleUserStatus,
  onUpdateColab,
  onDeleteColab,
  onOpenColab,
  onCreateOrg,
  onOpenResourceWizard,
  onMarkPayoutCompleted,
  onSavePlatformConfig,
  academyCourses = [],
  academyEnrollments = [],
  emailLogs = [],
  emailBroadcasts = [],
  whatsappLogs = [],
  whatsappBroadcasts = [],
  onSaveAcademyCourse,
  onDeleteAcademyCourse,
  onUpdateColabPipeline,
  onToast,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [colabStatusFilter, setColabStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  const [disputeTarget, setDisputeTarget] = useState<Colab | null>(null);
  const [disputeNote, setDisputeNote] = useState('');

  const [showNewOrgModal, setShowNewOrgModal] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgType, setNewOrgType] =
    useState<Organization['type']>('Hospital');
  const [newOrgEmail, setNewOrgEmail] = useState('');
  const [newOrgTeamSize, setNewOrgTeamSize] = useState('15');

  const [configDraft, setConfigDraft] = useState<PlatformConfig>(platformConfig);
  const [configSavedNotice, setConfigSavedNotice] = useState('');

  React.useEffect(() => {
    setConfigDraft(platformConfig);
  }, [platformConfig]);

  const isSuper = currentUser.role === 'superadmin';
  const canViewAdmin = hasPermission(currentUser.role, 'VIEW_ADMIN');

  const domainCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of colabs) {
      map.set(c.domain, (map.get(c.domain) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [colabs]);

  const metrics = useMemo(() => {
    const totalUsers = Math.max(users.length, 3);
    const activeColabs = colabs.filter(
      (c) => c.status === 'Open' || c.status === 'In Progress'
    ).length;
    const totalVolume = colabs.reduce((s, c) => s + c.bounty, 0);
    const platformRev = payments.reduce((s, p) => s + p.platformFee, 0) ||
      Math.round((totalVolume * platformConfig.platformFeePercent) / 100);
    return { totalUsers, activeColabs, totalVolume, platformRev };
  }, [users.length, colabs, payments, platformConfig.platformFeePercent]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.institution.toLowerCase().includes(q) ||
        u.title.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, roleFilter]);

  const filteredColabs = useMemo(() => {
    return colabs.filter((c) =>
      colabStatusFilter === 'all' ? true : c.status === colabStatusFilter
    );
  }, [colabs, colabStatusFilter]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) =>
      paymentFilter === 'all' ? true : p.status === paymentFilter
    );
  }, [payments, paymentFilter]);

  if (!canViewAdmin) {
    return (
      <div className="max-w-lg mx-auto rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Restricted Admin Console
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This area requires Super Admin or Organization Admin permissions.
        </p>
      </div>
    );
  }

  const exportUsersCsv = () => {
    const header = 'UID,Name,Role,Institution,Status,Reputation\n';
    const rows = filteredUsers
      .map(
        (u) =>
          `"${u.uid}","${u.name}","${u.role}","${u.institution}","${u.status}",${u.reputationScore}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sunmedx_colab_users.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    superOnly?: boolean;
  }> = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'colabs', label: 'Colabs', icon: SlidersHorizontal },
    { id: 'organizations', label: 'Organizations', icon: Building2 },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'academy', label: 'Academy', icon: GraduationCap, superOnly: true },
    { id: 'email', label: 'Email Alerts', icon: Mail, superOnly: true },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare, superOnly: true },
    { id: 'config', label: 'Platform Config', icon: Settings, superOnly: true },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Admin Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {isSuper ? 'Super Admin Console' : 'Organization Admin Console'}
            </h2>
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
              {isSuper ? 'Platform Control' : 'Org Scoped'}
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage biomedical users, Colab disputes, escrow recognition awards, and
            SunMedX ecosystem integrations.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenResourceWizard}
          className="h-10 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Link SunMedX Resources</span>
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg overflow-x-auto"
      >
        {tabs
          .filter((t) => !t.superOnly || isSuper)
          .map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-[#06B6D4] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total Users
              </p>
              <p className="mt-1 text-2xl font-mono-tabular font-bold text-slate-900 dark:text-white">
                {metrics.totalUsers}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active Colabs
              </p>
              <p className="mt-1 text-2xl font-mono-tabular font-bold text-[#0891B2] dark:text-[#06B6D4]">
                {metrics.activeColabs}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <span className="text-[#10B981] font-bold">⊕</span> Recognition Volume
              </p>
              <p className="mt-1 text-2xl font-mono-tabular font-bold text-[#F4A724]">
                {formatINR(metrics.totalVolume)}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Platform Revenue ({platformConfig.platformFeePercent}%)
              </p>
              <p className="mt-1 text-2xl font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                {formatINR(metrics.platformRev)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Domain Distribution Chart */}
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Colabs by Biomedical Domain
              </h3>
              <div className="space-y-3">
                {domainCounts.map(([domain, count]) => {
                  const pct = Math.round(
                    (count / Math.max(1, colabs.length)) * 100
                  );
                  return (
                    <div key={domain} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {domain}
                        </span>
                        <span className="font-mono-tabular text-slate-500">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#06B6D4] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fee Allocation Breakdown Chart */}
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                <span className="text-[#10B981]">⊕</span> Colab Allocation Model
              </h3>
              <div className="space-y-3">
                {[
                  {
                    label: 'Contributor Net Recognition',
                    pct:
                      100 -
                      platformConfig.platformFeePercent -
                      platformConfig.validatorFeePercent,
                    color: 'bg-[#10B981]',
                  },
                  {
                    label: 'Platform Operations Fee',
                    pct: platformConfig.platformFeePercent,
                    color: 'bg-[#06B6D4]',
                  },
                  {
                    label: 'Peer Validator Fee',
                    pct: platformConfig.validatorFeePercent,
                    color: 'bg-[#F4A724]',
                  },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {item.label}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                        {item.pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${Math.max(0, Math.min(100, item.pct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: USERS */}
      {activeTab === 'users' && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users..."
                  className="h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              >
                <option value="all">All Roles</option>
                <option value="superadmin">Super Admin</option>
                <option value="orgadmin">Org Admin</option>
                <option value="owner">Owner</option>
                <option value="contributor">Contributor</option>
                <option value="validator">Validator</option>
              </select>
            </div>

            <button
              type="button"
              onClick={exportUsersCsv}
              className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                  <th className="py-3 px-4 font-semibold">Name</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Institution</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr
                    key={u.uid}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {u.name}
                      </p>
                      <p className="text-xs text-slate-500">{u.title}</p>
                    </td>
                    <td className="py-3 px-4">
                      {isSuper ? (
                        <select
                          value={u.role}
                          onChange={(e) =>
                            void onUpdateUserRole(
                              u.uid,
                              e.target.value as UserRole
                            )
                          }
                          aria-label={`Change role for ${u.name}`}
                          className="h-8 px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        >
                          <option value="superadmin">superadmin</option>
                          <option value="orgadmin">orgadmin</option>
                          <option value="owner">owner</option>
                          <option value="contributor">contributor</option>
                          <option value="validator">validator</option>
                        </select>
                      ) : (
                        <RoleBadgeText role={u.role} />
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {u.institution}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          u.status === 'active'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isSuper && u.uid !== currentUser.uid && (
                        <button
                          type="button"
                          onClick={() =>
                            void onToggleUserStatus(
                              u.uid,
                              u.status === 'active' ? 'suspended' : 'active'
                            )
                          }
                          className="h-8 px-3 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: COLABS */}
      {activeTab === 'colabs' && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Colab Moderation &amp; Disputes
            </h3>
            <select
              value={colabStatusFilter}
              onChange={(e) => setColabStatusFilter(e.target.value)}
              aria-label="Filter Colabs by status"
              className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Closed">Closed</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                  <th className="py-3 px-4 font-semibold">Colab</th>
                  <th className="py-3 px-4 font-semibold">Owner</th>
                  <th className="py-3 px-4 font-semibold">
                    <span className="text-[#10B981]">⊕</span> Recognition
                  </th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredColabs.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {c.title}
                      </p>
                      <p className="text-xs text-[#0891B2] dark:text-[#06B6D4]">
                        {c.domain}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {c.ownerName}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular font-bold text-[#F4A724]">
                      {formatINR(c.bounty)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusIndicator status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenColab(c.id)}
                          aria-label={`View ${c.title}`}
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateColab(c.id, { featured: !c.featured })
                          }
                          aria-label={`Toggle featured for ${c.title}`}
                          className={`p-1.5 rounded-md border cursor-pointer ${
                            c.featured
                              ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#06B6D4]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-500'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDisputeTarget(c);
                            setDisputeNote(c.disputeNotes ?? '');
                          }}
                          className="h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Dispute
                        </button>
                        {isSuper && (
                          <button
                            type="button"
                            onClick={() => void onDeleteColab(c.id)}
                            aria-label={`Delete ${c.title}`}
                            className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: ORGANIZATIONS */}
      {activeTab === 'organizations' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Hospital &amp; Biomedical Organizations
            </h3>
            <button
              type="button"
              onClick={() => setShowNewOrgModal(true)}
              className="h-9 px-3.5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Organization</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {organizations.map((org) => (
              <div
                key={org.id}
                className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {org.name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {org.type} · {org.teamSize} members · {org.adminEmail}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {org.status}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300 font-mono-tabular">
                    {org.linkedResources.filter((r) => r.enabled).length} SunMedX
                    resources linked
                  </span>
                  <button
                    type="button"
                    onClick={onOpenResourceWizard}
                    className="font-semibold text-[#0891B2] dark:text-[#06B6D4] hover:underline cursor-pointer"
                  >
                    Manage Resources
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: PAYMENTS */}
      {activeTab === 'payments' && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Escrow &amp; Recognition Ledger
            </h3>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter payments"
              className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            >
              <option value="all">All Payments</option>
              <option value="escrowed">Escrowed</option>
              <option value="payout_pending">Award Pending</option>
              <option value="completed">Completed</option>
              <option value="disputed">Disputed</option>
            </select>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No payment ledger entries match this filter yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                    <th className="py-3 px-4 font-semibold">Colab</th>
                    <th className="py-3 px-4 font-semibold">Payer → Payee</th>
                    <th className="py-3 px-4 font-semibold">Gross</th>
                    <th className="py-3 px-4 font-semibold">Fee</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                        {p.colabTitle || p.colabId}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {p.payerName} → {p.payeeName || 'Escrow Held'}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular font-bold text-[#F4A724]">
                        {formatINR(p.grossAmount)}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-600 dark:text-slate-400">
                        {formatINR(p.platformFee)}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold capitalize">
                        {p.status.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isSuper && p.status === 'payout_pending' && (
                          <button
                            type="button"
                            onClick={() => void onMarkPayoutCompleted(p.id)}
                            className="h-8 px-3 rounded-md bg-[#10B981] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Awarded</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: EMAIL ALERTS CONTROL CENTER */}
      {activeTab === 'email' && isSuper && (
        <AdminEmailPanel
          currentUser={currentUser}
          users={users}
          colabs={colabs}
          payments={payments}
          enrollments={academyEnrollments}
          emailLogs={emailLogs}
          emailBroadcasts={emailBroadcasts}
          onToast={(msg) => onToast?.(msg)}
        />
      )}

      {/* TAB: ACADEMY & WHATSAPP CONTROL CENTER */}
      {(activeTab === 'academy' || activeTab === 'whatsapp') && isSuper && (
        <AdminAcademyPanel
          mode={activeTab}
          currentUser={currentUser}
          users={users}
          colabs={colabs}
          courses={academyCourses}
          enrollments={academyEnrollments}
          whatsappLogs={whatsappLogs}
          whatsappBroadcasts={whatsappBroadcasts}
          onSaveCourse={async (course) => {
            if (onSaveAcademyCourse) await onSaveAcademyCourse(course);
          }}
          onDeleteCourse={async (id) => {
            if (onDeleteAcademyCourse) await onDeleteAcademyCourse(id);
          }}
          onUpdateColabPipeline={async (id, status) => {
            if (onUpdateColabPipeline) await onUpdateColabPipeline(id, status);
          }}
          onToast={(msg) => onToast?.(msg)}
        />
      )}

      {/* TAB: PLATFORM CONFIG */}
      {activeTab === 'config' && isSuper && (
        <div className="space-y-6 animate-fade-in">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onSavePlatformConfig(configDraft).then(() => {
                setConfigSavedNotice('Platform configuration updated.');
                window.setTimeout(() => setConfigSavedNotice(''), 3000);
              });
            }}
            className="max-w-3xl rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
          >
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Platform Fee &amp; Banner Settings
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Updates take effect immediately across Colab escrow calculations and
                the top announcement banner.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 py-2 border-y border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Maintenance Mode
                </p>
                <p className="text-xs text-slate-500">
                  Display maintenance status banner across the workspace.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={configDraft.maintenanceMode}
                onClick={() =>
                  setConfigDraft({
                    ...configDraft,
                    maintenanceMode: !configDraft.maintenanceMode,
                  })
                }
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                  configDraft.maintenanceMode
                    ? 'bg-[#EF4444]'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    configDraft.maintenanceMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Platform Fee (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={configDraft.platformFeePercent}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      platformFeePercent: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-tabular text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Validator Fee (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={configDraft.validatorFeePercent}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      validatorFeePercent: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-tabular text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Minimum Recognition (₹)
                </label>
                <input
                  type="number"
                  min={100}
                  max={100000}
                  step={100}
                  value={configDraft.minBounty}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      minBounty: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-tabular text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Global Announcement Banner (leave empty to hide)
              </label>
              <input
                type="text"
                maxLength={300}
                value={configDraft.announcementBanner}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    announcementBanner: e.target.value,
                  })
                }
                placeholder="e.g. Q4 ICU Telemetry Challenge live — extra validator recognition active!"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            {configSavedNotice && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {configSavedNotice}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold cursor-pointer"
              >
                Save Configuration
              </button>
            </div>
          </form>

          {/* Payment Gateway Status & Activation Guide (Super Admin Only) */}
          <section className="max-w-3xl rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Payment Gateway Status &amp; Activation Guide
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage gateway availability flags in Firestore. Public keys and secrets
                are configured via Cloudflare Worker Variables &amp; Secrets.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Razorpay India */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      🇮🇳 Razorpay (India · ₹ INR)
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Current Mode:{' '}
                      <span
                        className={`font-semibold ${
                          (configDraft.razorpayMode ?? 'test') === 'live'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-[#F4A724]'
                        }`}
                      >
                        {(configDraft.razorpayMode ?? 'test') === 'live'
                          ? 'Live Production'
                          : 'Test Mode'}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextMode =
                        (configDraft.razorpayMode ?? 'test') === 'live'
                          ? 'test'
                          : 'live';
                      const nextConfig: PlatformConfig = {
                        ...configDraft,
                        razorpayMode: nextMode,
                      };
                      setConfigDraft(nextConfig);
                      void onSavePlatformConfig(nextConfig);
                    }}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                      (configDraft.razorpayMode ?? 'test') === 'live'
                        ? 'border border-amber-500/40 text-amber-700 dark:text-[#F4A724]'
                        : 'bg-[#10B981] text-white'
                    }`}
                  >
                    {(configDraft.razorpayMode ?? 'test') === 'live'
                      ? 'Switch to Test Mode'
                      : 'Activate Live'}
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Steps to activate Live Razorpay:
                  </p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Open razorpay.com/dashboard &amp; sign in</li>
                    <li>Complete KYC → Business details → Bank account</li>
                    <li>
                      Submit legal links from the landing footer:
                      <span className="block pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                        Privacy · Terms · Refund Policy on sunmedxcolab.com
                      </span>
                    </li>
                    <li>Wait 2–3 business days for compliance approval</li>
                    <li>
                      Set <code className="font-mono text-[11px]">VITE_RAZORPAY_KEY_ID</code>{' '}
                      (<code className="font-mono text-[11px]">rzp_live_...</code>) in
                      Cloudflare Worker Variables &amp; deploy
                    </li>
                  </ol>
                </div>
              </div>

              {/* Stripe International */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        🌍 Stripe (International · $ USD)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Status:{' '}
                        <span
                          className={`font-semibold ${
                            configDraft.stripeStatus === 'active'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-[#F4A724]'
                          }`}
                        >
                          {configDraft.stripeStatus === 'active'
                            ? 'Active'
                            : 'Coming Soon'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus =
                          configDraft.stripeStatus === 'active'
                            ? 'coming_soon'
                            : 'active';
                        const nextConfig: PlatformConfig = {
                          ...configDraft,
                          stripeStatus: nextStatus,
                        };
                        setConfigDraft(nextConfig);
                        void onSavePlatformConfig(nextConfig);
                      }}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                        configDraft.stripeStatus === 'active'
                          ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          : 'bg-[#F4A724] hover:bg-[#e59816] text-slate-950'
                      }`}
                    >
                      {configDraft.stripeStatus === 'active'
                        ? 'Set Coming Soon'
                        : 'Activate When Ready'}
                    </button>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      International rollout checklist:
                    </p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Complete Stripe Atlas / international merchant verification</li>
                      <li>
                        Add <code className="font-mono text-[11px]">VITE_STRIPE_PUBLISHABLE_KEY</code>{' '}
                        to Cloudflare Worker Variables
                      </li>
                      <li>
                        Add <code className="font-mono text-[11px]">STRIPE_SECRET_KEY</code> to
                        Cloudflare Worker Secrets
                      </li>
                      <li>Flip status above to Active to enable USD checkout</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Dispute Resolution Modal */}
      {disputeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Dispute &amp; Status Review: {disputeTarget.title}
            </h3>
            <textarea
              rows={3}
              value={disputeNote}
              onChange={(e) => setDisputeNote(e.target.value)}
              placeholder="Record adjudication notes..."
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeTarget(null)}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void onUpdateColab(disputeTarget.id, {
                    status:
                      disputeTarget.status === 'Suspended'
                        ? 'Open'
                        : 'Suspended',
                    disputeNotes: disputeNote.trim(),
                  });
                  setDisputeTarget(null);
                }}
                className="h-9 px-4 rounded-lg bg-[#06B6D4] text-slate-950 text-xs font-semibold cursor-pointer"
              >
                {disputeTarget.status === 'Suspended'
                  ? 'Reopen & Save Note'
                  : 'Suspend & Save Note'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Organization Modal */}
      {showNewOrgModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newOrgName.trim()) return;
              void onCreateOrg({
                name: newOrgName.trim(),
                type: newOrgType,
                adminEmail: newOrgEmail.trim() || currentUser.email,
                teamSize: Number(newOrgTeamSize) || 10,
              }).then(() => {
                setNewOrgName('');
                setShowNewOrgModal(false);
              });
            }}
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Create Organization
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                required
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Hospital or Biomedical Org Name"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <select
                value={newOrgType}
                onChange={(e) =>
                  setNewOrgType(e.target.value as Organization['type'])
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="Hospital">Hospital</option>
                <option value="Clinic">Clinic</option>
                <option value="Diagnostic Centre">Diagnostic Centre</option>
                <option value="Biomedical Company">Biomedical Company</option>
                <option value="Research Institution">Research Institution</option>
                <option value="Other">Other</option>
              </select>
              <input
                type="email"
                value={newOrgEmail}
                onChange={(e) => setNewOrgEmail(e.target.value)}
                placeholder="Primary Admin Email"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <input
                type="number"
                min={1}
                value={newOrgTeamSize}
                onChange={(e) => setNewOrgTeamSize(e.target.value)}
                placeholder="Team size"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-tabular text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewOrgModal(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#06B6D4] text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Create Organization
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
