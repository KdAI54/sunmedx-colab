import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Hospital,
  Plus,
  Stethoscope,
  Zap,
} from 'lucide-react';
import type {
  LinkedResource,
  Organization,
  ResourceType,
  UserProfile,
  UserRole,
} from '../types/colab';
import { DEFAULT_SUNMEDX_RESOURCES } from '../data/seedData';
import { uploadProfilePhoto } from '../lib/storage';

const SPECIALIZATIONS = [
  'Biomedical Maintenance',
  'Device Calibration',
  'Clinical Engineering',
  'Sterilization',
  'Radiology',
  'ICU Equipment',
  'OT Equipment',
  'Lab Instruments',
  'Hospital IT',
  'Medical Devices',
  'AI in Health',
];

const TIPS = [
  {
    title: 'Write Sharp Acceptance Criteria',
    body: 'Colabs with explicit calibration tolerances or audit checklist formats attract 3x faster deliverables.',
  },
  {
    title: 'Connect SunMedX Ecosystem Tools',
    body: 'Linking BME Portal and Agentic Biomed gives your engineering team unified asset context.',
  },
  {
    title: 'Peer Review Earns 5% Validator Recognition',
    body: 'Verified clinical specialists can review submissions and earn validator recognition alongside solvers.',
  },
];

interface SetupWizardProps {
  profile: UserProfile;
  existingOrg?: Organization;
  onComplete: (params: {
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
  }) => Promise<void>;
  onGoCreateColab: () => void;
  onGoExplore: () => void;
  onGoAdmin: () => void;
}

export function SetupWizard({
  profile,
  existingOrg,
  onComplete,
  onGoCreateColab,
  onGoExplore,
  onGoAdmin,
}: SetupWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [tipIndex, setTipIndex] = useState(0);

  // Step 1
  const [name, setName] = useState(profile.name);
  const [title, setTitle] = useState(profile.title);
  const [location, setLocation] = useState(profile.location);
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    profile.role === 'superadmin' ? 'owner' : profile.role
  );

  // Step 2
  const [specializations, setSpecializations] = useState<string[]>(
    profile.specializations.length > 0
      ? profile.specializations
      : ['Biomedical Maintenance']
  );
  const [yearsExperience, setYearsExperience] = useState(
    profile.yearsExperience || '3-5 years'
  );
  const [institution, setInstitution] = useState(profile.institution);
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl ?? '');

  // Step 3 — Linked SunMedX Resources
  const [resources, setResources] = useState<LinkedResource[]>(
    existingOrg?.linkedResources && existingOrg.linkedResources.length > 0
      ? existingOrg.linkedResources
      : DEFAULT_SUNMEDX_RESOURCES
  );
  const [customResName, setCustomResName] = useState('');
  const [customResUrl, setCustomResUrl] = useState('');
  const [customResType, setCustomResType] = useState<ResourceType>('custom');

  // Step 4 — Organization Setup
  const [orgName, setOrgName] = useState(
    existingOrg?.name ?? profile.institution ?? 'SunMedX Partner Hospital'
  );
  const [orgType, setOrgType] = useState<Organization['type']>(
    existingOrg?.type ?? 'Hospital'
  );
  const [brandColor, setBrandColor] = useState(
    existingOrg?.brandColor ?? '#06B6D4'
  );
  const [adminEmail, setAdminEmail] = useState(
    existingOrg?.adminEmail ?? profile.email
  );
  const [teamSize, setTeamSize] = useState(String(existingOrg?.teamSize ?? 12));
  const [inviteEmails, setInviteEmails] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const toggleSpec = (spec: string) => {
    setSpecializations((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    );
  };

  const updateResource = (
    id: string,
    patch: Partial<LinkedResource>
  ) => {
    setResources((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const addCustomResource = () => {
    if (!customResName.trim() || !customResUrl.trim()) return;
    setResources((prev) => [
      ...prev,
      {
        id: `res-custom-${Date.now()}`,
        type: customResType,
        name: customResName.trim(),
        url: customResUrl.trim(),
        enabled: true,
      },
    ]);
    setCustomResName('');
    setCustomResUrl('');
  };

  const handleFinishWizard = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const nextRole: UserRole =
        profile.role === 'superadmin' ? 'superadmin' : selectedRole;
      const safeTeamSize = Math.max(
        1,
        Math.min(100000, Number.parseInt(teamSize, 10) || 10)
      );
      const safeOrgName =
        orgName.trim().length >= 2
          ? orgName.trim().slice(0, 140)
          : 'SunMedX Clinical Network';

      await onComplete({
        profileUpdates: {
          name: (name.trim().length >= 2 ? name.trim() : profile.name).slice(
            0,
            100
          ),
          title: (title.trim() || profile.title).slice(0, 120),
          location: (location.trim() || profile.location).slice(0, 120),
          institution: (institution.trim() || safeOrgName).slice(0, 140),
          role: nextRole,
          specializations: specializations.slice(0, 15),
          yearsExperience,
          photoUrl,
          onboardingCompleted: true,
        },
        orgPayload: {
          orgId: existingOrg?.id,
          name: safeOrgName,
          type: orgType,
          adminEmail: (adminEmail.trim() || profile.email).slice(0, 160),
          brandColor,
          teamSize: safeTeamSize,
          linkedResources: resources.slice(0, 20),
        },
      });
      setStep(5);
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      let msg = raw;
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        if (parsed?.error) msg = parsed.error;
      } catch {
        // plain string
      }
      setSaveError(`Could not save setup changes: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  const getResourceIcon = (type: ResourceType) => {
    switch (type) {
      case 'bme_portal':
        return <Hospital className="w-4 h-4 text-[#06B6D4]" />;
      case 'funnel_autopilot':
        return <Zap className="w-4 h-4 text-[#F4A724]" />;
      case 'biomed_agent':
        return <Bot className="w-4 h-4 text-emerald-500" />;
      case 'ai_clinic':
        return <Stethoscope className="w-4 h-4 text-[#06B6D4]" />;
      default:
        return <Building2 className="w-4 h-4 text-slate-400" />;
    }
  };

  const roleCards: Array<{
    id: UserRole;
    title: string;
    desc: string;
  }> = [
    {
      id: 'owner',
      title: 'Problem Owner',
      desc: 'I have hospital equipment or workflow challenges that need solving.',
    },
    {
      id: 'contributor',
      title: 'Contributor',
      desc: 'I want to solve biomedical challenges and earn ⊕ Colab Recognition.',
    },
    {
      id: 'validator',
      title: 'Validator',
      desc: 'I want to peer-review deliverables and earn validator recognition.',
    },
    {
      id: 'orgadmin',
      title: 'Org Admin',
      desc: 'I manage a hospital or clinical engineering team.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onGoExplore}
          className="min-h-[40px] px-3 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to App</span>
        </button>

        <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          Setup Step {step} of 5
        </span>
      </div>

      {/* 5-step progress indicator */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4">
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="space-y-1.5">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  step > n
                    ? 'bg-[#10B981]'
                    : step === n
                    ? 'bg-[#06B6D4]'
                    : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
              <p className="text-[11px] font-mono-tabular text-center text-slate-500 dark:text-slate-400">
                {n === 1
                  ? 'Role'
                  : n === 2
                  ? 'Expertise'
                  : n === 3
                  ? 'SunMedX'
                  : n === 4
                  ? 'Org'
                  : 'Done'}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-7 space-y-6">
        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Welcome to SunMedX Colab
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Let&apos;s configure your biomedical profile and workspace role in
                2 minutes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Professional Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Senior Biomedical Engineer"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  City / Hospital Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Bengaluru, India"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select Your Primary Role
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {roleCards.map((rc) => {
                  const active = selectedRole === rc.id;
                  return (
                    <button
                      key={rc.id}
                      type="button"
                      onClick={() => setSelectedRole(rc.id)}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#06B6D4] bg-[#06B6D4]/10'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {rc.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        {rc.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Your Biomedical Specialization
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Choose the equipment domains and clinical workflows you specialize in.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {SPECIALIZATIONS.map((spec) => {
                const selected = specializations.includes(spec);
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => toggleSpec(spec)}
                    className={`h-9 px-3.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#0891B2] dark:text-[#06B6D4]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {spec}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Years of Experience
                </label>
                <select
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="0-2 years">0-2 years</option>
                  <option value="3-5 years">3-5 years</option>
                  <option value="6-10 years">6-10 years</option>
                  <option value="10+ years">10+ years</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Current Hospital / Clinic (optional)
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Apollo / Narayana / Independent"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Profile Photo (optional)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void uploadProfilePhoto(profile.uid, file).then((url) => {
                      if (url) setPhotoUrl(url);
                    });
                  }
                }}
                className="text-xs text-slate-600 dark:text-slate-300"
              />
            </div>
          </div>
        )}

        {/* STEP 3 — Link SunMedX Resources */}
        {step === 3 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Connect your SunMedX ecosystem
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Link your existing SunMedX products for unified organization access.
              </p>
            </div>

            <div className="space-y-3">
              {resources.map((res) => (
                <div
                  key={res.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {getResourceIcon(res.type)}
                      <div>
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {res.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {res.enabled ? 'Connected ✓' : 'Not connected'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={res.enabled}
                      onClick={() =>
                        updateResource(res.id, { enabled: !res.enabled })
                      }
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                        res.enabled
                          ? 'bg-[#10B981]'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                          res.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {res.enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <input
                        type="url"
                        value={res.url}
                        onChange={(e) =>
                          updateResource(res.id, { url: e.target.value })
                        }
                        placeholder="Resource URL (https://...)"
                        className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                      <input
                        type="text"
                        value={res.token ?? ''}
                        onChange={(e) =>
                          updateResource(res.id, { token: e.target.value })
                        }
                        placeholder="Integration token / webhook (optional)"
                        className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Add custom resource */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Add Custom SunMedX Resource
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={customResName}
                  onChange={(e) => setCustomResName(e.target.value)}
                  placeholder="Resource name"
                  className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <input
                  type="url"
                  value={customResUrl}
                  onChange={(e) => setCustomResUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <div className="flex gap-2">
                  <select
                    value={customResType}
                    onChange={(e) =>
                      setCustomResType(e.target.value as ResourceType)
                    }
                    className="flex-1 h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="custom">Custom</option>
                    <option value="bme_portal">BME Portal</option>
                    <option value="ai_clinic">AI Clinic</option>
                  </select>
                  <button
                    type="button"
                    onClick={addCustomResource}
                    className="h-9 px-3 rounded-lg bg-[#06B6D4] text-slate-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 — Organization Setup */}
        {step === 4 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Organization Setup
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Configure your hospital, clinic, or biomedical engineering team
                workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Organization / Hospital Name
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Organization Type
                </label>
                <select
                  value={orgType}
                  onChange={(e) =>
                    setOrgType(e.target.value as Organization['type'])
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
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Primary Admin Email
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Team Size
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-tabular text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Accent Color
                  </label>
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-full h-10 p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Invite Team Members (comma-separated emails, optional)
                </label>
                <textarea
                  rows={2}
                  value={inviteEmails}
                  onChange={(e) => setInviteEmails(e.target.value)}
                  placeholder="bme.lead@hospital.in, icu.ops@hospital.in"
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5 — Ready to Go */}
        {step === 5 && (
          <div className="space-y-6 text-center py-4 animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                You are ready to collaborate!
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Your profile, {resources.filter((r) => r.enabled).length} linked
                SunMedX ecosystem resources, and organization workspace are saved.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onGoCreateColab}
                className="h-11 px-5 rounded-lg bg-[#F4A724] hover:bg-[#e59816] text-slate-950 text-sm font-semibold cursor-pointer"
              >
                Create your first Colab →
              </button>
              <button
                type="button"
                onClick={onGoExplore}
                className="h-11 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold cursor-pointer"
              >
                Explore open Colabs →
              </button>
              {(profile.role === 'superadmin' || selectedRole === 'orgadmin') && (
                <button
                  type="button"
                  onClick={onGoAdmin}
                  className="h-11 px-5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Go to Admin Panel →
                </button>
              )}
            </div>

            {/* Tips Carousel */}
            <div className="max-w-lg mx-auto rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3 text-left">
              <button
                type="button"
                onClick={() =>
                  setTipIndex((i) => (i - 1 + TIPS.length) % TIPS.length)
                }
                aria-label="Previous tip"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex-1 space-y-1">
                <p className="text-xs font-bold text-[#0891B2] dark:text-[#06B6D4]">
                  Tip {tipIndex + 1} of {TIPS.length}: {TIPS[tipIndex].title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {TIPS[tipIndex].body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTipIndex((i) => (i + 1) % TIPS.length)}
                aria-label="Next tip"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200"
          >
            {saveError}
          </div>
        )}

        {/* Footer Wizard Buttons */}
        {step < 5 && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))
                  }
                  className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {step === 4 && selectedRole !== 'orgadmin' && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleFinishWizard()}
                  className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Skip Org &amp; Finish
                </button>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={() =>
                    setStep((s) => (s === 1 ? 2 : s === 2 ? 3 : 4))
                  }
                  className="h-10 px-5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleFinishWizard()}
                  className="h-10 px-5 rounded-lg bg-[#10B981] hover:bg-[#0ea572] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Complete Setup'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
