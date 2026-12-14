'use client';

import React, { useState } from 'react';
import {
  Award,
  Baby,
  Bell,
  CalendarCheck,
  CreditCard,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  NotebookPen,
  Package,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { updatePassword } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { useSaaS } from '@/lib/store';
import { UserRole } from '@/types/saas';

export type NavTab =
  | 'overview'
  | 'enquiries'
  | 'students'
  | 'attendance'
  | 'visitors'
  | 'diary'
  | 'milestones'
  | 'fees'
  | 'inventory'
  | 'notices'
  | 'messages'
  | 'website'
  | 'users';

interface NavItem {
  id: NavTab;
  label: string;
  section: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    section: 'Main',
    icon: LayoutDashboard,
    roles: ['super_admin', 'school_admin', 'teacher', 'parent'],
  },
  {
    id: 'enquiries',
    label: 'Enquiries CRM',
    section: 'Admissions',
    icon: UserPlus,
    roles: ['super_admin', 'school_admin', 'teacher'],
  },
  {
    id: 'students',
    label: 'Batches & Students',
    section: 'Admissions',
    icon: Users,
    roles: ['super_admin', 'school_admin', 'teacher', 'parent'],
  },
  {
    id: 'attendance',
    label: 'Attendance & Pickup',
    section: 'Daily Operations',
    icon: CalendarCheck,
    roles: ['super_admin', 'school_admin', 'teacher', 'parent'],
  },
  {
    id: 'visitors',
    label: 'Gate & Visitors',
    section: 'Daily Operations',
    icon: ShieldCheck,
    roles: ['super_admin', 'school_admin', 'teacher', 'receptionist', 'gatekeeper'],
  },
  {
    id: 'diary',
    label: 'Daily Diary',
    section: 'Daily Operations',
    icon: NotebookPen,
    roles: ['super_admin', 'school_admin', 'teacher', 'parent'],
  },
  {
    id: 'milestones',
    label: 'Reports & Certificates',
    section: 'Daily Operations',
    icon: Award,
    roles: ['super_admin', 'school_admin', 'teacher', 'parent'],
  },
  {
    id: 'fees',
    label: 'Fees & Billing (₹)',
    section: 'Finance & Store',
    icon: CreditCard,
    roles: ['super_admin', 'school_admin', 'accountant', 'parent'],
  },
  {
    id: 'inventory',
    label: 'Store & Inventory',
    section: 'Finance & Store',
    icon: Package,
    roles: ['super_admin', 'school_admin', 'accountant', 'receptionist'],
  },
  {
    id: 'notices',
    label: 'Notices & Gallery',
    section: 'Communication',
    icon: Bell,
    roles: ['super_admin', 'school_admin', 'teacher', 'parent'],
  },
  {
    id: 'messages',
    label: 'Messages & Calendar',
    section: 'Communication',
    icon: MessageSquare,
    roles: ['super_admin', 'school_admin', 'teacher', 'parent'],
  },
  {
    id: 'website',
    label: 'School Website',
    section: 'Administration',
    icon: Globe,
    roles: ['super_admin', 'school_admin'],
  },
  {
    id: 'users',
    label: 'Staff & Roles',
    section: 'Administration',
    icon: UserCog,
    roles: ['super_admin', 'school_admin'],
  },
];

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  school_admin: 'School Admin',
  teacher: 'Teacher',
  accountant: 'Accountant',
  receptionist: 'Receptionist',
  gatekeeper: 'Gatekeeper',
  parent: 'Parent',
};

export function AppShell({
  activeTab,
  onTabChange,
  children,
}: {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
}) {
  const {
    mode,
    currentUser,
    activeSchool,
    activeSession,
    setActiveSession,
    schools,
    notifications,
    hasPermission,
    markNotificationRead,
    markAllNotificationsRead,
    switchRole,
    switchSchool,
    resetDemoData,
    signOut,
  } = useSaaS();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const visibleNav = NAV_ITEMS.filter((item) => {
    return hasPermission(item.id, 'view');
  });
  const sections = Array.from(new Set(visibleNav.map((i) => i.section)));
  const unreadCount = notifications.filter(
    (n) => !(n.readBy || []).includes(currentUser.uid)
  ).length;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white/95 backdrop-blur border-r border-slate-200/80">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-amber-100/80 bg-gradient-to-r from-amber-50/70 to-rose-50/40">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm">
          <Baby className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-extrabold tracking-tight text-slate-900 truncate">
            {activeSchool.name}
          </p>
          <p className="text-xs text-slate-500 truncate">S.R.C.P. School • Patna</p>
        </div>
      </div>

      <nav className="flex-1 space-y-4 px-3 py-4 overflow-y-auto">
        {sections.map((sec) => (
          <div key={sec} className="space-y-1">
            {sec !== 'Main' && (
              <div className="px-3 pt-1 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {sec}
              </div>
            )}
            {visibleNav
              .filter((item) => item.section === sec)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onTabChange(item.id);
                      setMobileOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-amber-50 to-orange-50 text-amber-900 border border-amber-200/80 shadow-2xs font-semibold'
                        : 'text-slate-600 hover:bg-sky-50/60 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-amber-600' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4 space-y-3">
        <div className="rounded-2xl bg-gradient-to-br from-amber-50/80 to-sky-50/60 p-3 border border-amber-100">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {mode === 'demo' ? 'Demo Mode' : 'Firebase Live'}
            </span>
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="text-xs font-medium text-slate-800 truncate">
            {currentUser.name}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            Role: {ROLE_LABELS[currentUser.role]}
          </p>
        </div>

        {mode === 'demo' ? (
          <button
            onClick={resetDemoData}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        ) : (
          <button
            onClick={() => signOut()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-gradient-to-b from-[#f3f6ff] via-[#f8faff] to-[#fdf6fa]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200/70 px-4 sm:px-6 py-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-base sm:text-lg font-semibold text-slate-900">
                  {NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Dashboard'}
                </h1>
                <p className="text-xs text-slate-500 hidden sm:block">
                  {activeSchool.name} • {activeSchool.address}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentUser.role !== 'parent' && currentUser.role !== 'gatekeeper' && (
                <select
                  value={activeSession}
                  onChange={(e) => setActiveSession(e.target.value)}
                  className="rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs font-extrabold text-amber-900 focus:outline-none"
                  aria-label="Active academic session"
                >
                  <option value="2025-2026">Session 2025-2026</option>
                  <option value="2026-2027">Session 2026-2027</option>
                  <option value="2027-2028">Session 2027-2028</option>
                </select>
              )}

              {mode === 'demo' && (
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                  <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
                    View as:
                  </span>
                  <select
                    value={currentUser.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      switchRole(nextRole);
                      const nextAllowed = NAV_ITEMS.filter((n) =>
                        n.roles.includes(nextRole)
                      ).map((n) => n.id);
                      if (!nextAllowed.includes(activeTab)) {
                        onTabChange('overview');
                      }
                    }}
                    className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                    aria-label="Switch demo role"
                  >
                    <option value="super_admin">Super Admin</option>
                    <option value="school_admin">School Admin</option>
                    <option value="teacher">Teacher</option>
                    <option value="accountant">Accountant</option>
                    <option value="receptionist">Receptionist</option>
                    <option value="gatekeeper">Gatekeeper</option>
                    <option value="parent">Parent</option>
                  </select>
                </div>
              )}

              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="text-xs font-extrabold text-slate-900">
                        Notifications ({unreadCount} unread)
                      </span>
                      <button
                        onClick={() => markAllNotificationsRead()}
                        className="text-[11px] font-bold text-[#00bbae] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 mt-1">
                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-400">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 12).map((n) => {
                          const isRead = (n.readBy || []).includes(currentUser.uid);
                          return (
                            <button
                              key={n.id}
                              onClick={() => markNotificationRead(n.id)}
                              className={`w-full text-left py-2.5 px-1 transition ${
                                isRead ? 'opacity-60' : 'bg-amber-50/40'
                              }`}
                            >
                              <div className="text-xs font-bold text-slate-900">
                                {n.title}
                              </div>
                              <div className="text-[11px] text-slate-600 mt-0.5">
                                {n.body}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {mode === 'firebase' && (
                <button
                  onClick={() => {
                    setPwOpen(true);
                    setPwMsg('');
                    setNewPw('');
                  }}
                  title="Change Password"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
                >
                  <KeyRound className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </header>

        {pwOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Change Account Password
                </h3>
                <button onClick={() => setPwOpen(false)}>
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
              <input
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="New Password (min 6 chars)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              {pwMsg && (
                <p className="text-xs font-bold text-emerald-700">{pwMsg}</p>
              )}
              <button
                onClick={async () => {
                  if (!auth?.currentUser || newPw.length < 6) {
                    setPwMsg('Password must be at least 6 characters.');
                    return;
                  }
                  try {
                    await updatePassword(auth.currentUser, newPw);
                    setPwMsg('Password updated successfully!');
                  } catch (e: unknown) {
                    setPwMsg(
                      e instanceof Error
                        ? e.message
                        : 'Please sign out and sign in again to change password.'
                    );
                  }
                }}
                className="w-full rounded-xl bg-[#00bbae] py-2 text-xs font-bold text-white"
              >
                Update Password
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Subtle Playful Footer Decoration */}
        <div className="pointer-events-none select-none px-6 pb-3 pt-1 flex items-center justify-between opacity-70 print:hidden">
          <svg className="h-7 w-24 text-sky-300" viewBox="0 0 120 36" fill="none">
            <rect x="6" y="14" width="32" height="14" rx="7" fill="currentColor" opacity="0.45" />
            <circle cx="14" cy="29" r="4" fill="#64748b" opacity="0.5" />
            <circle cx="30" cy="29" r="4" fill="#64748b" opacity="0.5" />
            <circle cx="74" cy="20" r="10" fill="#fbcfe8" opacity="0.7" />
            <circle cx="92" cy="18" r="12" fill="#fde68a" opacity="0.7" />
          </svg>
          <svg className="h-7 w-28 text-amber-300" viewBox="0 0 140 36" fill="none">
            <path d="M10 34 C25 8, 55 8, 70 34" stroke="#fca5a5" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.6" />
            <path d="M18 34 C29 14, 51 14, 62 34" stroke="#fde047" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.6" />
            <path d="M26 34 C33 20, 47 20, 54 34" stroke="#93c5fd" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.6" />
            <rect x="88" y="18" width="14" height="14" rx="3" fill="#fda4af" opacity="0.65" />
            <rect x="104" y="18" width="14" height="14" rx="3" fill="#fde047" opacity="0.65" />
            <rect x="96" y="4" width="14" height="14" rx="3" fill="#93c5fd" opacity="0.65" />
          </svg>
        </div>
      </div>
    </div>
  );
}
