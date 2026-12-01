import React, { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Building2,
  Check,
  Edit3,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AIEngineId,
  Colab,
  Organization,
  PaymentRecord,
  UserProfile,
} from '../types/colab';
import { formatINR } from '../data/seedData';
import {
  AI_ENGINE_LIST,
  AI_ENGINES,
  fetchAvailableAIEngines,
  getDefaultAIEngine,
  getDefaultAIModel,
  setDefaultAIEngine,
  setDefaultAIModel,
  type AIEngineAvailability,
} from '../lib/aiSolve';
import {
  AvatarCircle,
  RoleBadgeText,
  StatusIndicator,
} from './BrandPrimitives';
import { WhatsAppOptInCard } from './WhatsAppOptInCard';
import { EmailPreferencesCard } from './EmailPreferencesCard';

interface ProfileScreenProps {
  profile: UserProfile;
  colabs: Colab[];
  payments: PaymentRecord[];
  organizations: Organization[];
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onUpdateProfilePrefs?: (updates: Partial<UserProfile>) => void;
  onOpenColab: (colabId: string) => void;
  onOpenWizard: () => void;
  onToast?: (msg: string) => void;
}

export function ProfileScreen({
  profile,
  colabs,
  payments,
  organizations,
  onSaveProfile,
  onUpdateProfilePrefs,
  onOpenColab,
  onOpenWizard,
  onToast,
}: ProfileScreenProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [title, setTitle] = useState(profile.title);
  const [location, setLocation] = useState(profile.location);
  const [institution, setInstitution] = useState(profile.institution);
  const [bio, setBio] = useState(profile.bio);
  const [error, setError] = useState('');

  const [colabTab, setColabTab] = useState<'created' | 'contributed' | 'validated'>(
    'created'
  );
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [upiInput, setUpiInput] = useState(profile.payoutUpiOrAccount ?? '');
  const [withdrawMsg, setWithdrawMsg] = useState('');
  const [defaultEngine, setDefaultEngineState] = useState<AIEngineId>(() =>
    getDefaultAIEngine()
  );
  const [defaultModel, setDefaultModelState] = useState<string>(() =>
    getDefaultAIModel(getDefaultAIEngine())
  );
  const [engineAvailability, setEngineAvailability] =
    useState<AIEngineAvailability>({
      gemini: true,
      claude: false,
      gpt4o: false,
    });
  const [engineSavedMsg, setEngineSavedMsg] = useState('');

  React.useEffect(() => {
    let active = true;
    void fetchAvailableAIEngines().then((avail) => {
      if (active) setEngineAvailability(avail);
    });
    return () => {
      active = false;
    };
  }, []);

  const createdColabs = colabs.filter((c) => c.isOwner);
  const contributedColabs = colabs.filter((c) => c.joinedByMe && !c.isOwner);
  const validatedColabs = colabs.filter((c) => c.status === 'Closed');

  const displayColabs =
    colabTab === 'created'
      ? createdColabs
      : colabTab === 'contributed'
      ? contributedColabs
      : validatedColabs;

  const myTransactions = payments
    .filter((p) => p.payerId === profile.uid || p.payeeId === profile.uid)
    .slice(0, 5);

  const createdCount = profile.baseCreated + createdColabs.length;
  const solvedCount = profile.baseSolved + validatedColabs.length;
  const totalEarned =
    profile.availableBalance || profile.baseEarned;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    await onSaveProfile({
      ...profile,
      name: name.trim(),
      title: title.trim() || 'Biomedical Engineer',
      location: location.trim() || 'India',
      institution: institution.trim() || 'SunMedX Network',
      bio: bio.trim(),
    });
    setError('');
    setIsEditing(false);
  };

  const handleWithdrawSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (upiInput.trim().length < 4) {
      setWithdrawMsg('Enter a valid UPI ID or bank account reference.');
      return;
    }
    await onSaveProfile({
      ...profile,
      payoutUpiOrAccount: upiInput.trim(),
    });
    setWithdrawMsg(
      'Recognition method saved. Admin processes MVP recognition awards within 24h.'
    );
  };

  const myOrgs = organizations.filter(
    (o) => o.id === profile.orgId || o.adminId === profile.uid
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Identity Card */}
      <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <AvatarCircle name={profile.name} size="lg" />
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                  {profile.name}
                </h2>
                <RoleBadgeText role={profile.role} />
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-[#F4A724]">
                  <Award className="w-4 h-4" />
                  <span>{profile.reputation}</span>
                </span>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {profile.title} · {profile.institution}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{profile.location}</span>
              </p>
              {profile.bio && (
                <p className="text-xs text-slate-600 dark:text-slate-400 pt-1 max-w-xl">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {isEditing && (
          <form
            onSubmit={(e) => void handleSave(e)}
            className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4 animate-fade-in"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="profile-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Role / Title
                </label>
                <input
                  id="profile-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="profile-location"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="profile-institution"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Hospital / Organization
                </label>
                <input
                  id="profile-institution"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
            {error && <p className="text-xs text-[#EF4444] font-medium">{error}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        )}

        {/* 4 Stats Row */}
        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Colabs Created
            </p>
            <p className="mt-1 text-xl font-mono-tabular font-bold text-slate-900 dark:text-white">
              {createdCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Colabs Solved
            </p>
            <p className="mt-1 text-xl font-mono-tabular font-bold text-slate-900 dark:text-white">
              {solvedCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total Earned
            </p>
            <p className="mt-1 text-xl font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
              {formatINR(totalEarned)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reputation Score
            </p>
            <p className="mt-1 text-xl font-mono-tabular font-bold text-[#0891B2] dark:text-[#06B6D4]">
              {profile.reputationScore}
            </p>
          </div>
        </div>
      </section>

      {/* Wallet & Recognition Card */}
      <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-[#F4A724]" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              <span className="text-[#10B981]">⊕</span> Colab Wallet
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setShowWithdrawModal(true)}
            className="h-9 px-4 rounded-lg bg-[#F4A724] hover:bg-[#e59816] text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Withdraw Recognition
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Available Balance
            </p>
            <p className="mt-1 text-lg font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
              {formatINR(totalEarned)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pending Recognition
            </p>
            <p className="mt-1 text-lg font-mono-tabular font-bold text-[#F4A724]">
              {formatINR(profile.pendingPayouts)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total Withdrawn
            </p>
            <p className="mt-1 text-lg font-mono-tabular font-bold text-slate-900 dark:text-white">
              {formatINR(profile.totalWithdrawn)}
            </p>
          </div>
        </div>

        {myTransactions.length > 0 && (
          <div className="pt-2 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Recent Escrow Transactions
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {myTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {tx.colabTitle || tx.colabId}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {tx.status.replace('_', ' ')} · {tx.createdAt}
                    </p>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#F4A724] shrink-0">
                    {formatINR(tx.grossAmount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Organizations & SunMedX Ecosystem */}
      <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#06B6D4]" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              My Organizations &amp; Linked Resources
            </h3>
          </div>
          <button
            type="button"
            onClick={onOpenWizard}
            className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Configure SunMedX Ecosystem</span>
          </button>
        </div>

        {myOrgs.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No organization linked yet. Open the Ecosystem Setup wizard to connect
            SunMedX BME Portal, Funnel Autopilot, or Agentic Biomed.
          </p>
        ) : (
          <div className="space-y-3">
            {myOrgs.map((org) => (
              <div
                key={org.id}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {org.name}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {org.type} · {org.teamSize} members
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {org.linkedResources
                    .filter((r) => r.enabled)
                    .map((r) => (
                      <span key={r.id} className="font-medium text-[#0891B2] dark:text-[#06B6D4]">
                        ✓ {r.name}
                      </span>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Engine Configuration */}
      <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#06B6D4]" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                AI Engine Configuration
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Server-managed AI engines for Colab hypotheses, protocols, and checklists.
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
          {AI_ENGINE_LIST.map((engine) => {
            const connected = engineAvailability[engine.id];
            return (
              <div
                key={engine.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: engine.color }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {engine.name}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        · {engine.provider}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {engine.tagline}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                    connected
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {connected ? 'Connected ✓' : 'Server secret needed'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <label
              htmlFor="default-ai-engine"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Default AI Provider
            </label>
            <select
              id="default-ai-engine"
              value={defaultEngine}
              onChange={(e) => {
                const next = e.target.value as AIEngineId;
                const nextModel = getDefaultAIModel(next);
                setDefaultEngineState(next);
                setDefaultModelState(nextModel);
                setDefaultAIEngine(next);
                setEngineSavedMsg(`Default set to ${AI_ENGINES[next].name}`);
                window.setTimeout(() => setEngineSavedMsg(''), 2500);
              }}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {AI_ENGINE_LIST.map((engine) => (
                <option key={engine.id} value={engine.id}>
                  {engine.name}{' '}
                  {engineAvailability[engine.id]
                    ? '(Available)'
                    : '(Server key needed)'}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="default-ai-model"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Default AI Model
            </label>
            <select
              id="default-ai-model"
              value={defaultModel}
              onChange={(e) => {
                const nextModel = e.target.value;
                setDefaultModelState(nextModel);
                setDefaultAIModel(defaultEngine, nextModel);
                const label =
                  AI_ENGINES[defaultEngine].models.find(
                    (m) => m.id === nextModel
                  )?.label ?? nextModel;
                setEngineSavedMsg(`Default model set to ${label}`);
                window.setTimeout(() => setEngineSavedMsg(''), 2500);
              }}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {AI_ENGINES[defaultEngine].models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} · {m.speedTag}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            All model requests route securely through SunMedX Colab server endpoints.
          </p>
          {engineSavedMsg && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {engineSavedMsg}
            </span>
          )}
        </div>
      </section>

      {/* Transactional Email Notification Preferences */}
      <EmailPreferencesCard
        profile={profile}
        onUpdated={onUpdateProfilePrefs}
        onToast={onToast}
      />

      {/* WhatsApp Notification Preferences */}
      <WhatsAppOptInCard
        profile={profile}
        onUpdated={onUpdateProfilePrefs}
        onToast={onToast}
      />

      {/* Recent Colabs with Tabs */}
      <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Colab Activity
          </h3>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
            {(['created', 'contributed', 'validated'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setColabTab(t)}
                className={`px-3 py-1 rounded-md font-semibold capitalize cursor-pointer ${
                  colabTab === t
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-[#06B6D4]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {displayColabs.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
            No Colabs in this category yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {displayColabs.slice(0, 5).map((colab) => (
              <button
                key={colab.id}
                type="button"
                onClick={() => onOpenColab(colab.id)}
                className="w-full px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#0891B2] dark:text-[#06B6D4]">
                      {colab.domain}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <StatusIndicator status={colab.status} />
                  </div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                    {colab.title}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-tabular text-sm font-bold text-[#F4A724]">
                    {formatINR(colab.bounty)}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Withdraw Bank/UPI Modal */}
      {showWithdrawModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => void handleWithdrawSave(e)}
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Withdraw Recognition Balance
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Available balance:{' '}
              <span className="font-mono-tabular font-bold text-emerald-600">
                {formatINR(totalEarned)}
              </span>
              . Enter your UPI ID or NEFT account reference for MVP recognition
              processing.
            </p>
            <input
              type="text"
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              placeholder="e.g. aarav@okaxis or HDFC ****4821"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
            {withdrawMsg && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {withdrawMsg}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowWithdrawModal(false);
                  setWithdrawMsg('');
                }}
                className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#F4A724] hover:bg-[#e59816] text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Save Recognition Details
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
