'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  CreditCard,
  Database,
  Filter,
  KeyRound,
  NotebookPen,
  Pill,
  Search,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate, formatINR, todayISO } from '@/lib/format';
import { NavTab } from '../AppShell';

export function OverviewView({
  onNavigate,
}: {
  onNavigate: (tab: NavTab) => void;
}) {
  const {
    currentUser,
    activeSchool,
    schools,
    students,
    batches,
    enquiries,
    attendance,
    dailyLogs,
    invoices,
    expenses,
    notices,
    leaveRequests,
    pickupPasses,
    events,
    seedTestData,
  } = useSaaS();

  const [today, setToday] = useState('2026-12-11');
  const [seeding, setSeeding] = useState(false);
  const [filterBatchId, setFilterBatchId] = useState<string>('all');
  const [filterPeriod, setFilterPeriod] = useState<'today' | 'month' | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setToday(todayISO());
  }, []);

  const isParent = currentUser.role === 'parent';
  const q = searchQuery.trim().toLowerCase();

  const baseStudents = isParent
    ? students.filter(
        (s) =>
          currentUser.linkedStudentIds?.includes(s.id) ||
          s.parentUid === currentUser.uid
      )
    : students;

  const filteredStudents = baseStudents.filter((s) => {
    const matchBatch = filterBatchId === 'all' || s.batchId === filterBatchId;
    const matchSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      (s.admissionNo || '').toLowerCase().includes(q) ||
      s.parentName.toLowerCase().includes(q);
    return matchBatch && matchSearch;
  });

  const filteredStudentIds = new Set(filteredStudents.map((s) => s.id));
  const selectedBatchName =
    batches.find((b) => b.id === filterBatchId)?.name || '';

  const matchDatePeriod = (dateStr?: string) => {
    if (!dateStr || filterPeriod === 'all') return true;
    if (filterPeriod === 'today') return dateStr === today;
    return dateStr.slice(0, 7) === today.slice(0, 7);
  };

  const filteredEnquiries = enquiries.filter((e) => {
    const matchBatch =
      filterBatchId === 'all' || e.preferredBatch === selectedBatchName;
    const matchSearch =
      !q ||
      e.childName.toLowerCase().includes(q) ||
      e.parentName.toLowerCase().includes(q);
    return matchBatch && matchSearch && matchDatePeriod(e.createdAt);
  });

  const openEnquiries = filteredEnquiries.filter(
    (e) => e.stage !== 'enrolled' && e.stage !== 'closed'
  ).length;

  const todayPresentCount = attendance
    .filter(
      (a) =>
        a.date === today &&
        (filterBatchId === 'all' || a.batchId === filterBatchId)
    )
    .reduce((acc, a) => {
      const present = Object.values(a.records).filter(
        (r) =>
          (r.status === 'present' || r.status === 'late') &&
          (filteredStudentIds.size === 0 || filteredStudentIds.has(r.studentId))
      ).length;
      return acc + present;
    }, 0);

  const relevantInvoices = invoices.filter((i) => {
    const matchStudent = isParent
      ? filteredStudentIds.has(i.studentId)
      : filterBatchId === 'all' || i.batchName === selectedBatchName;
    const matchSearch = !q || i.studentName.toLowerCase().includes(q);
    return matchStudent && matchSearch;
  });

  const collectedFees = relevantInvoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + i.amount, 0);

  const pendingFees = relevantInvoices
    .filter((i) => i.status !== 'paid')
    .reduce((sum, i) => sum + i.amount, 0);

  const overdueCount = relevantInvoices.filter(
    (i) => i.status === 'overdue'
  ).length;

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netCashFlow = collectedFees - totalExpenses;

  const relevantLogs = dailyLogs.filter((l) => {
    const matchStu = isParent
      ? filteredStudentIds.has(l.studentId)
      : filterBatchId === 'all' || l.batchId === filterBatchId;
    const matchSearch = !q || l.studentName.toLowerCase().includes(q);
    return matchStu && matchSearch && matchDatePeriod(l.date);
  });

  const pendingLeaves = leaveRequests.filter((r) => r.status === 'pending');
  const activePasses = pickupPasses.filter(
    (p) => !p.used && p.validDate === today
  );

  const attendancePct =
    filteredStudents.length > 0
      ? Math.round((todayPresentCount / filteredStudents.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Warm Creamy Pastel Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#fff3dc] via-[#ffecd2] to-[#ffe5c4] border border-amber-200/80 p-6 text-slate-900 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative z-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800/80">
              {activeSchool.name}
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
              Welcome back, {currentUser.name.split(' ')[0]}
            </h2>
            <p className="mt-1 text-sm text-slate-700 max-w-xl">
              {isParent
                ? 'Stay updated on your child’s daily activities, attendance, and fee receipts.'
                : 'Real-time overview across admissions, batch occupancy, attendance, and INR cash flow.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(currentUser.role === 'school_admin' ||
              currentUser.role === 'super_admin') && (
              <button
                disabled={seeding}
                onClick={async () => {
                  setSeeding(true);
                  try {
                    await seedTestData();
                  } finally {
                    setSeeding(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#c25e1a] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#a94e12] disabled:opacity-60"
              >
                <Database className="h-3.5 w-3.5" />
                {seeding ? 'Seeding...' : 'Seed Test Data (Prep–Class 1)'}
              </button>
            )}
            {!isParent && (
              <button
                onClick={() => onNavigate('attendance')}
                className="rounded-full bg-white/95 border border-amber-200 px-4 py-2 text-xs font-semibold text-slate-800 shadow-2xs hover:bg-white"
              >
                Mark Attendance
              </button>
            )}
            <button
              onClick={() => onNavigate('diary')}
              className="rounded-full bg-white/80 border border-amber-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-white"
            >
              {isParent ? 'View Daily Diary' : 'Add Diary Update'}
            </button>
          </div>
          {/* Cute Playful Child & Plant Illustration */}
          <div className="hidden lg:flex items-end gap-1 shrink-0 select-none pointer-events-none">
            <svg className="h-20 w-24" viewBox="0 0 110 90" fill="none">
              <circle cx="48" cy="30" r="18" fill="#fde0c6" />
              <path d="M30 26 C30 12, 66 12, 66 26 C62 18, 34 18, 30 26 Z" fill="#7c4a2d" />
              <circle cx="42" cy="29" r="2" fill="#334155" />
              <circle cx="54" cy="29" r="2" fill="#334155" />
              <path d="M43 36 Q48 41 53 36" stroke="#c25e1a" strokeWidth="2" strokeLinecap="round" fill="none" />
              <rect x="34" y="48" width="28" height="30" rx="10" fill="#fbbf24" />
              <path d="M22 44 L35 55" stroke="#fde0c6" strokeWidth="7" strokeLinecap="round" />
              <circle cx="20" cy="42" r="4.5" fill="#fde0c6" />
              <rect x="80" y="60" width="20" height="18" rx="4" fill="#f59e0b" />
              <ellipse cx="90" cy="48" rx="7" ry="12" fill="#4ade80" />
              <ellipse cx="83" cy="52" rx="6" ry="9" transform="rotate(-25 83 52)" fill="#22c55e" />
              <ellipse cx="97" cy="52" rx="6" ry="9" transform="rotate(25 97 52)" fill="#22c55e" />
            </svg>
          </div>
        </div>
      </div>

      {/* Global Dashboard Filter Bar */}
      {!isParent && (
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-3.5 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-3.5 w-3.5 text-amber-600" />
            Filters:
          </div>

          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              placeholder="Search student, admission no, or lead..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/90 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <select
            value={filterBatchId}
            onChange={(e) => setFilterBatchId(e.target.value)}
            className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Batches ({batches.length})</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={filterPeriod}
            onChange={(e) =>
              setFilterPeriod(e.target.value as 'today' | 'month' | 'all')
            }
            className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Time</option>
            <option value="today">Today ({formatDate(today)})</option>
            <option value="month">This Month</option>
          </select>

          {(filterBatchId !== 'all' ||
            filterPeriod !== 'all' ||
            searchQuery.trim() !== '') && (
            <button
              onClick={() => {
                setFilterBatchId('all');
                setFilterPeriod('all');
                setSearchQuery('');
              }}
              className="text-xs font-medium text-amber-600 hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {/* Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={isParent ? 'Linked Children' : 'Active Students'}
          value={String(filteredStudents.length)}
          sub={`${batches.length} batches`}
          icon={Users}
          cardStyle="bg-gradient-to-br from-[#eefaf2] to-[#e2f7ea] border-[#ccebd7]"
          iconStyle="bg-emerald-500 text-white"
          onClick={() => onNavigate('students')}
        />

        {!isParent && (
          <StatCard
            title="Open Enquiries"
            value={String(openEnquiries)}
            sub={`${filteredEnquiries.length} matching leads`}
            icon={UserPlus}
            cardStyle="bg-gradient-to-br from-[#eef6ff] to-[#e3effd] border-[#cde0fa]"
            iconStyle="bg-sky-500 text-white"
            onClick={() => onNavigate('enquiries')}
          />
        )}

        <StatCard
          title="Today's Attendance"
          value={
            isParent
              ? `${relevantLogs.filter((l) => l.date === today).length} logs`
              : `${todayPresentCount} present (${attendancePct}%)`
          }
          sub={formatDate(today)}
          icon={CalendarCheck}
          cardStyle="bg-gradient-to-br from-[#fff9e8] to-[#fff2cf] border-[#f9e1a8]"
          iconStyle="bg-amber-500 text-white"
          onClick={() => onNavigate('attendance')}
        />

        {currentUser.role !== 'teacher' && (
          <StatCard
            title={isParent ? 'Pending Fees' : 'Collected Fees'}
            value={formatINR(isParent ? pendingFees : collectedFees)}
            sub={
              isParent
                ? `${overdueCount} overdue`
                : `${formatINR(pendingFees)} pending • Net ${formatINR(netCashFlow)}`
            }
            icon={CreditCard}
            cardStyle="bg-gradient-to-br from-[#f5f0ff] to-[#ebe2fc] border-[#dcd0f7]"
            iconStyle="bg-violet-500 text-white"
            onClick={() => onNavigate('fees')}
          />
        )}
      </div>

      {/* Detailed Batch Breakdown & Admissions Funnel */}
      {!isParent && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Batch Occupancy & Today&apos;s Attendance
                </h3>
              </div>
              <button
                onClick={() => onNavigate('students')}
                className="text-xs font-medium text-amber-600 hover:underline"
              >
                Manage Batches
              </button>
            </div>
            <div className="space-y-3">
              {batches
                .filter((b) => filterBatchId === 'all' || b.id === filterBatchId)
                .map((b) => {
                  const enrolled = students.filter(
                    (s) => s.batchId === b.id && s.status === 'active'
                  ).length;
                  const attDoc = attendance.find(
                    (a) => a.date === today && a.batchId === b.id
                  );
                  const present = attDoc
                    ? Object.values(attDoc.records).filter(
                        (r) => r.status === 'present' || r.status === 'late'
                      ).length
                    : 0;
                  const pct = Math.min(
                    100,
                    Math.round((enrolled / Math.max(1, b.capacity)) * 100)
                  );
                  return (
                    <div key={b.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {b.name}{' '}
                          <span className="font-normal text-slate-500">
                            ({b.teacherName})
                          </span>
                        </span>
                        <span className="text-slate-600">
                          {present}/{enrolled} present • Seats {enrolled}/
                          {b.capacity}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-sky-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Admissions Funnel & Follow-Ups
                </h3>
              </div>
              <button
                onClick={() => onNavigate('enquiries')}
                className="text-xs font-medium text-amber-600 hover:underline"
              >
                Open CRM
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              {(
                [
                  ['new', 'New', 'bg-sky-50 text-sky-700'],
                  ['visited', 'Visited', 'bg-amber-50 text-amber-700'],
                  ['follow_up', 'Follow-up', 'bg-violet-50 text-violet-700'],
                  ['enrolled', 'Enrolled', 'bg-emerald-50 text-emerald-700'],
                ] as const
              ).map(([stage, label, cls]) => (
                <div key={stage} className={`rounded-xl p-2.5 ${cls}`}>
                  <p className="text-lg font-bold">
                    {filteredEnquiries.filter((e) => e.stage === stage).length}
                  </p>
                  <p className="text-[11px] font-medium">{label}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Actionable Follow-Ups
              </p>
              {filteredEnquiries
                .filter((e) => e.stage !== 'enrolled' && e.stage !== 'closed')
                .slice(0, 3)
                .map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between rounded-2xl bg-[#f8faff] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">
                        {e.childName}
                      </span>{' '}
                      • {e.preferredBatch} ({e.parentName})
                    </div>
                    <span className="text-slate-500">{e.phone}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Operations Action Center + Diary & Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Action Center */}
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Today&apos;s Action Center
            </h3>
          </div>
          <div className="space-y-2 text-xs">
            <button
              onClick={() => onNavigate('attendance')}
              className="w-full flex items-center justify-between rounded-xl bg-rose-50/70 px-3 py-2.5 text-left hover:bg-rose-50"
            >
              <span className="inline-flex items-center gap-2 font-medium text-rose-900">
                <Pill className="h-3.5 w-3.5 text-rose-600" />
                Leave / Medicine Requests
              </span>
              <span className="font-bold text-rose-700">
                {pendingLeaves.length} pending
              </span>
            </button>

            <button
              onClick={() => onNavigate('attendance')}
              className="w-full flex items-center justify-between rounded-xl bg-amber-50/70 px-3 py-2.5 text-left hover:bg-amber-50"
            >
              <span className="inline-flex items-center gap-2 font-medium text-amber-900">
                <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                Active Pickup PINs
              </span>
              <span className="font-bold text-amber-700">
                {activePasses.length} active
              </span>
            </button>

            <button
              onClick={() => onNavigate('messages')}
              className="w-full flex items-center justify-between rounded-xl bg-sky-50/70 px-3 py-2.5 text-left hover:bg-sky-50"
            >
              <span className="inline-flex items-center gap-2 font-medium text-sky-900">
                <CalendarDays className="h-3.5 w-3.5 text-sky-600" />
                Upcoming Events
              </span>
              <span className="font-bold text-sky-700">{events.length}</span>
            </button>
          </div>
        </div>

        {/* Recent Daily Diary */}
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <NotebookPen className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Recent Daily Diary
              </h3>
            </div>
            <button
              onClick={() => onNavigate('diary')}
              className="text-xs font-medium text-amber-600 hover:text-amber-700"
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {relevantLogs.slice(0, 3).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    {log.studentName}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 capitalize">
                    {log.mood}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{log.activities}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Meals: {log.meals} • Nap: {log.napTime}
                </p>
              </div>
            ))}
            {relevantLogs.length === 0 && (
              <p className="text-xs text-slate-500">No diary entries match filter.</p>
            )}
          </div>
        </div>

        {/* Latest Notices */}
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Latest Notices
              </h3>
            </div>
            <button
              onClick={() => onNavigate('notices')}
              className="text-xs font-medium text-amber-600 hover:text-amber-700"
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {notices.slice(0, 3).map((notice) => (
              <div
                key={notice.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">
                    {notice.title}
                  </span>
                  {notice.priority === 'important' && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                      Important
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                  {notice.body}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {notice.targetLabel} • {formatDate(notice.createdAt)}
                </p>
              </div>
            ))}
            {notices.length === 0 && (
              <p className="text-xs text-slate-500">No notices posted.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  cardStyle,
  iconStyle,
  onClick,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  cardStyle: string;
  iconStyle: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`text-left rounded-3xl border p-4.5 shadow-2xs hover:shadow-sm transition-all ${cardStyle}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">{title}</span>
        <div className={`rounded-xl p-2 shadow-2xs ${iconStyle}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2.5 text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs text-slate-600">{sub}</p>
    </button>
  );
}
