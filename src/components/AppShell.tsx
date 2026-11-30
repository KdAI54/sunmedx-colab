import React from 'react';
import {
  Home,
  PlusCircle,
  Bell,
  User,
  Sun,
  Moon,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  LogIn,
  LogOut,
  WifiOff,
  Megaphone,
  GraduationCap,
} from 'lucide-react';
import type {
  PlatformConfig,
  ScreenRoute,
  UserProfile,
} from '../types/colab';
import { AvatarCircle, BrandMark, RoleBadgeText } from './BrandPrimitives';
import { hasPermission } from '../lib/roles';

interface AppShellProps {
  activeScreen: ScreenRoute;
  onNavigate: (screen: ScreenRoute) => void;
  unreadCount: number;
  isDark: boolean;
  onToggleDark: () => void;
  profile: UserProfile;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  isOffline: boolean;
  platformConfig: PlatformConfig;
  screenTitle: string;
  onBackToLanding?: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeScreen,
  onNavigate,
  unreadCount,
  isDark,
  onToggleDark,
  profile,
  isAuthenticated,
  onSignIn,
  onSignOut,
  isOffline,
  platformConfig,
  screenTitle,
  onBackToLanding,
  children,
}: AppShellProps) {
  const canViewAdmin = isAuthenticated && hasPermission(profile.role, 'VIEW_ADMIN');

  const navItems: Array<{
    id: ScreenRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'create', label: 'New Colab', icon: PlusCircle },
    { id: 'academy', label: 'Academy', icon: GraduationCap },
    {
      id: 'alerts',
      label: 'Alerts',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const isNavActive = (id: ScreenRoute) => {
    if (id === 'home' && activeScreen === 'workspace') return true;
    return activeScreen === id;
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-200">
      {/* Desktop Dark Slate Sidebar (#0F172A) */}
      <aside className="hidden lg:flex lg:w-[260px] lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F172A] text-white border-r border-slate-800 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded-lg cursor-pointer"
          >
            <BrandMark className="w-8 h-8 shrink-0" />
            <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
              SunMedX Colab
            </span>
          </button>
        </div>

        <div className="px-4 pt-5 pb-2">
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="w-full h-11 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New Colab</span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? item.id === 'academy'
                      ? 'bg-[#7C3AED]/20 text-[#C4B5FD] font-semibold'
                      : 'bg-[#06B6D4]/15 text-[#06B6D4] font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 text-[11px] font-mono-tabular font-bold rounded-md bg-[#F4A724] text-slate-950">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-800 space-y-1">
            <button
              type="button"
              onClick={() => onNavigate('wizard')}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                activeScreen === 'wizard'
                  ? 'bg-[#06B6D4]/15 text-[#06B6D4] font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-[18px] h-[18px] shrink-0" />
              <span className="whitespace-nowrap">Ecosystem Setup</span>
            </button>

            {canViewAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  activeScreen === 'admin'
                    ? 'bg-[#06B6D4]/15 text-[#06B6D4] font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <ShieldCheck className="w-[18px] h-[18px] shrink-0" />
                  <span>Admin Panel</span>
                </span>
                <span className="text-[11px] font-semibold text-rose-400">
                  {profile.role === 'superadmin' ? 'Super' : 'Org'}
                </span>
              </button>
            )}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <button
            type="button"
            onClick={onToggleDark}
            className="w-full min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            {isDark ? (
              <Moon className="w-4 h-4 text-amber-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
          </button>

          {isAuthenticated ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="w-full p-2 rounded-lg hover:bg-slate-800/70 flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <AvatarCircle name={profile.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">
                    {profile.name}
                  </p>
                  <RoleBadgeText role={profile.role} />
                </div>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full h-9 px-3 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="w-full h-10 px-3.5 rounded-lg bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[260px] flex flex-col min-h-screen">
        {/* Offline & Announcement Banners */}
        {isOffline && (
          <div
            role="alert"
            className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <WifiOff className="w-4 h-4" />
            <span>You are offline. Changes will sync once reconnected.</span>
          </div>
        )}

        {platformConfig.announcementBanner && (
          <div className="bg-[#0F172A] text-cyan-200 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 border-b border-slate-800">
            <Megaphone className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
            <span className="truncate">{platformConfig.announcementBanner}</span>
          </div>
        )}

        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex lg:hidden items-center gap-2 shrink-0 cursor-pointer"
              aria-label="SunMedX Colab Home"
            >
              <BrandMark className="w-7 h-7" />
              <span className="font-display font-bold text-base text-[#0F172A] dark:text-white whitespace-nowrap">
                SunMedX Colab
              </span>
            </button>

            <h1 className="hidden lg:block font-display font-bold text-lg text-slate-900 dark:text-white truncate">
              {screenTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isAuthenticated && onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Overview
              </button>
            )}
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onSignIn}
                className="h-9 px-3 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </button>
            )}

            {canViewAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="lg:hidden h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                aria-label="Open Admin Panel"
              >
                <ShieldCheck className="w-4 h-4 text-[#06B6D4]" />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              aria-label={`Alerts (${unreadCount} unread)`}
              className="relative min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F4A724] text-slate-950 font-mono-tabular text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open profile"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] cursor-pointer"
            >
              <AvatarCircle name={profile.name} size="sm" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? item.id === 'academy'
                    ? 'text-[#7C3AED] dark:text-[#C4B5FD] font-semibold'
                    : 'text-[#0891B2] dark:text-[#06B6D4] font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F4A724] text-slate-950 font-mono-tabular text-[10px] font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
