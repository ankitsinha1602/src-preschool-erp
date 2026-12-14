'use client';

import React, { useEffect, useState } from 'react';
import {
  Banknote,
  CalendarCheck,
  Check,
  Plus,
  Printer,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate, formatINR, studentLabel, todayISO } from '@/lib/format';
import { StaffAttendanceStatus, StaffPayroll, UserRole } from '@/types/saas';
import { RolesPermissionsPanel } from './RolesPermissionsPanel';

export function UsersView() {
  const {
    activeSchool,
    users,
    batches,
    students,
    staffAttendance,
    staffPayroll,
    createStaffOrParentUser,
    markStaffAttendance,
    createStaffPayroll,
    markPayrollPaid,
  } = useSaaS();

  const [tab, setTab] = useState<'accounts' | 'roles' | 'attendance' | 'payroll'>('accounts');
  const [showForm, setShowForm] = useState(false);
  const [role, setRole] = useState<UserRole>('teacher');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Staff Attendance state
  const [attDate, setAttDate] = useState('2026-12-11');
  // Payroll state
  const [payMonth, setPayMonth] = useState('2026-12');
  const [payUid, setPayUid] = useState('');
  const [baseSalary, setBaseSalary] = useState('18000');
  const [deductions, setDeductions] = useState('0');
  const [slipModal, setSlipModal] = useState<StaffPayroll | null>(null);

  useEffect(() => {
    const t = todayISO();
    setAttDate(t);
    setPayMonth(t.slice(0, 7));
  }, []);

  const staffUsers = users.filter((u) => u.role !== 'parent');
  const attDoc = staffAttendance.find((a) => a.date === attDate);

  const toggleItem = (
    id: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await createStaffOrParentUser({
        name,
        email,
        password,
        role,
        phone,
        assignedBatchIds: role === 'teacher' ? selectedBatchIds : undefined,
        linkedStudentIds: role === 'parent' ? selectedStudentIds : undefined,
      });
      setSuccess(`Created ${role} account for ${email}`);
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setSelectedBatchIds([]);
      setSelectedStudentIds([]);
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create user account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGeneratePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    const staff = staffUsers.find((u) => u.uid === (payUid || staffUsers[0]?.uid));
    if (!staff) return;
    const base = Number(baseSalary) || 0;
    const ded = Number(deductions) || 0;
    await createStaffPayroll({
      uid: staff.uid,
      staffName: staff.name,
      month: payMonth,
      baseSalary: base,
      deductions: ded,
      netSalary: Math.max(0, base - ded),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Staff, Parents & Payroll (₹)
          </h2>
          <p className="text-xs text-slate-500">
            Manage Teacher & Parent logins, daily staff attendance, and monthly
            salary slips.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-2xl border border-slate-200/90 bg-white p-0.5">
            <button
              onClick={() => setTab('accounts')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'accounts'
                  ? 'bg-amber-500 text-white'
                  : 'text-slate-600'
              }`}
            >
              Accounts
            </button>
            <button
              onClick={() => setTab('roles')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'roles'
                  ? 'bg-[#00bbae] text-white'
                  : 'text-slate-600'
              }`}
            >
              Roles &amp; Permissions
            </button>
            <button
              onClick={() => setTab('attendance')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'attendance'
                  ? 'bg-amber-500 text-white'
                  : 'text-slate-600'
              }`}
            >
              Staff Attendance
            </button>
            <button
              onClick={() => setTab('payroll')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'payroll'
                  ? 'bg-amber-500 text-white'
                  : 'text-slate-600'
              }`}
            >
              Payroll (₹)
            </button>
          </div>

          {tab === 'accounts' && (
            <button
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
            >
              <Plus className="h-4 w-4" />
              Add Staff / Parent
            </button>
          )}
        </div>
      </div>

      {success && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 print:hidden">
          {success}
        </div>
      )}

      {tab === 'roles' && <RolesPermissionsPanel />}

      {tab === 'accounts' && (
        <>
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Create New Account
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                >
                  <option value="teacher">Role: Teacher</option>
                  <option value="accountant">Role: Accountant / Fee Clerk</option>
                  <option value="receptionist">Role: Receptionist</option>
                  <option value="gatekeeper">Role: Gatekeeper / Security</option>
                  <option value="school_admin">Role: School Admin</option>
                  <option value="parent">Role: Parent</option>
                </select>
                <input
                  required
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="password"
                  placeholder="Password (min 6 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Phone (+91 ...)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                />
              </div>

              {role === 'teacher' && batches.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-700">
                    Assign Batches:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {batches.map((b) => (
                      <label
                        key={b.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedBatchIds.includes(b.id)}
                          onChange={() =>
                            toggleItem(
                              b.id,
                              selectedBatchIds,
                              setSelectedBatchIds
                            )
                          }
                        />
                        {b.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {role === 'parent' && students.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-700">
                    Link Child / Students:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {students.map((s, idx) => (
                      <label
                        key={s.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(s.id)}
                          onChange={() =>
                            toggleItem(
                              s.id,
                              selectedStudentIds,
                              setSelectedStudentIds
                            )
                          }
                        />
                        {studentLabel(s, batches, idx)}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814] disabled:opacity-60"
                >
                  {submitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {users.map((u) => (
              <div
                key={u.uid}
                className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                    {u.role === 'parent' ? (
                      <Users className="h-4 w-4" />
                    ) : u.role === 'teacher' ? (
                      <UserCheck className="h-4 w-4" />
                    ) : (
                      <Shield className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {u.name}
                    </h3>
                    <p className="text-xs text-slate-500">{u.email}</p>
                    {u.phone && (
                      <p className="text-[11px] text-slate-400">{u.phone}</p>
                    )}
                    {u.assignedBatchIds && u.assignedBatchIds.length > 0 && (
                      <p className="mt-1 text-[11px] text-amber-700">
                        Batches:{' '}
                        {u.assignedBatchIds
                          .map(
                            (id) => batches.find((b) => b.id === id)?.name || id
                          )
                          .join(', ')}
                      </p>
                    )}
                    {u.linkedStudentIds && u.linkedStudentIds.length > 0 && (
                      <p className="mt-1 text-[11px] text-emerald-700">
                        Children:{' '}
                        {u.linkedStudentIds
                          .map(
                            (id) =>
                              students.find((s) => s.id === id)?.name || id
                          )
                          .join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                  {u.role.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'attendance' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Staff Attendance for {formatDate(attDate)}
            </span>
            <input
              type="date"
              value={attDate}
              onChange={(e) => setAttDate(e.target.value)}
              className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs"
            />
          </div>

          <div className="space-y-2.5">
            {staffUsers.map((st) => {
              const rec = attDoc?.records[st.uid];
              const nowTime = new Date().toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={st.uid}
                  className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      <CalendarCheck className="inline h-4 w-4 mr-1.5 text-amber-500" />
                      {st.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {st.role.replace('_', ' ')} •{' '}
                      {rec?.checkInTime
                        ? `Checked in at ${rec.checkInTime}`
                        : 'Not marked'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['present', 'Present'],
                        ['half_day', 'Half Day'],
                        ['on_leave', 'On Leave'],
                        ['absent', 'Absent'],
                      ] as const
                    ).map(([status, label]) => (
                      <button
                        key={status}
                        onClick={() =>
                          markStaffAttendance(attDate, st.uid, {
                            uid: st.uid,
                            name: st.name,
                            status: status as StaffAttendanceStatus,
                            checkInTime:
                              status === 'present' || status === 'half_day'
                                ? rec?.checkInTime || nowTime
                                : undefined,
                          })
                        }
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                          rec?.status === status
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'payroll' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGeneratePayroll}
            className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden"
          >
            <h3 className="text-sm font-semibold text-slate-900">
              Generate Monthly Salary Slip (₹)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={payUid || staffUsers[0]?.uid || ''}
                onChange={(e) => setPayUid(e.target.value)}
                className="rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
              >
                {staffUsers.map((st) => (
                  <option key={st.uid} value={st.uid}>
                    {st.name}
                  </option>
                ))}
              </select>
              <input
                type="month"
                value={payMonth}
                onChange={(e) => setPayMonth(e.target.value)}
                className="rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
              />
              <input
                required
                type="number"
                placeholder="Base Salary (₹)"
                value={baseSalary}
                onChange={(e) => setBaseSalary(e.target.value)}
                className="rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Deductions (₹)"
                  value={deductions}
                  onChange={(e) => setDeductions(e.target.value)}
                  className="flex-1 rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#ff9b24] px-3 py-2 text-xs font-semibold text-white"
                >
                  Generate
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-2.5 print:hidden">
            {staffPayroll.map((p) => (
              <div
                key={p.id}
                className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    <Banknote className="inline h-4 w-4 mr-1.5 text-emerald-600" />
                    {p.staffName} • {p.month}
                  </p>
                  <p className="text-xs text-slate-500">
                    Base: {formatINR(p.baseSalary)} • Deductions:{' '}
                    {formatINR(p.deductions)} • Net:{' '}
                    <span className="font-bold text-slate-900">
                      {formatINR(p.netSalary)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {p.status === 'paid' ? (
                    <button
                      onClick={() => setSlipModal(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Salary Slip
                    </button>
                  ) : (
                    <button
                      onClick={() => markPayrollPaid(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#00bbae] px-3 py-1 text-xs font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark Paid
                    </button>
                  )}
                </div>
              </div>
            ))}
            {staffPayroll.length === 0 && (
              <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-8 text-center text-sm text-slate-500">
                No salary slips generated yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Printable Salary Slip */}
      {slipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-transparent print:p-0">
          <div className="print-container w-full max-w-lg rounded-3xl bg-white border-2 border-slate-200 p-6 space-y-4 shadow-xl print:rounded-none">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {activeSchool.name}
              </h3>
              <p className="text-xs text-slate-500">
                Salary Slip • Month: {slipModal.month}
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Employee:</span>
                <span className="font-bold text-slate-900">
                  {slipModal.staffName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Base Salary:</span>
                <span>{formatINR(slipModal.baseSalary)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Deductions:</span>
                <span className="text-rose-600">
                  -{formatINR(slipModal.deductions)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold">
                <span>Net Paid:</span>
                <span className="text-emerald-700">
                  {formatINR(slipModal.netSalary)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 print:hidden">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
              <button
                onClick={() => setSlipModal(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
