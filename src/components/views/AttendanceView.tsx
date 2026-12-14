'use client';

import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Clock,
  KeyRound,
  LogOut,
  Pill,
  Plus,
  X,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate, todayISO } from '@/lib/format';
import { countSchoolLeaveDays } from '@/lib/permissions';
import { AttendanceStatus } from '@/types/saas';

export function AttendanceView() {
  const {
    currentUser,
    batches,
    students,
    attendance,
    leaveRequests,
    pickupPasses,
    events,
    markAttendance,
    addLeaveRequest,
    acknowledgeLeaveRequest,
    createPickupPass,
    verifyPickupPass,
  } = useSaaS();
  const isParent = currentUser.role === 'parent';

  const [date, setDate] = useState('2026-12-11');
  useEffect(() => {
    const t = todayISO();
    setDate(t);
    setLeaveFromDate(t);
    setLeaveToDate(t);
  }, []);

  const [batchId, setBatchId] = useState(batches[0]?.id || '');
  const [viewMode, setViewMode] = useState<'daily' | 'monthly'>('daily');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus | 'unmarked'>('all');
  const activeBatchId = batchId || batches[0]?.id || '';
  const dayDoc = attendance.find(
    (a) => a.date === date && a.batchId === activeBatchId
  );

  const linkedIds = currentUser.linkedStudentIds || [];
  const batchStudents = isParent
    ? students.filter(
        (s) => linkedIds.includes(s.id) || s.parentUid === currentUser.uid
      )
    : students.filter((s) => s.batchId === activeBatchId);

  const q = searchQuery.trim().toLowerCase();
  const visibleStudents = batchStudents.filter((s) => {
    const rec = dayDoc?.records[s.id];
    const matchSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      (s.admissionNo || '').toLowerCase().includes(q);
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'unmarked' ? !rec : rec?.status === statusFilter);
    return matchSearch && matchStatus;
  });

  const presentCount = batchStudents.filter(
    (s) => dayDoc?.records[s.id]?.status === 'present'
  ).length;
  const lateCount = batchStudents.filter(
    (s) => dayDoc?.records[s.id]?.status === 'late'
  ).length;
  const absentCount = batchStudents.filter(
    (s) => dayDoc?.records[s.id]?.status === 'absent'
  ).length;
  const unmarkedCount = batchStudents.length - presentCount - lateCount - absentCount;

  const handleMarkAllPresent = async () => {
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    await Promise.all(
      batchStudents.map((s) => {
        const existing = dayDoc?.records[s.id];
        return markAttendance(date, activeBatchId, s.id, {
          studentId: s.id,
          status: 'present',
          checkInTime: existing?.checkInTime || nowTime,
          ...(existing?.checkOutTime ? { checkOutTime: existing.checkOutTime } : {}),
          ...(existing?.pickedUpBy ? { pickedUpBy: existing.pickedUpBy } : {}),
        });
      })
    );
  };

  // Leave / Medicine request state (Parent)
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveStudentId, setLeaveStudentId] = useState(
    visibleStudents[0]?.id || ''
  );
  const [leaveType, setLeaveType] = useState<'leave' | 'medicine'>('leave');
  const [leaveFromDate, setLeaveFromDate] = useState('2026-12-12');
  const [leaveToDate, setLeaveToDate] = useState('2026-12-12');
  const [leaveNotes, setLeaveNotes] = useState('');

  // Pickup PIN Pass state
  const [passStudentId, setPassStudentId] = useState(
    visibleStudents[0]?.id || ''
  );
  const [passPerson, setPassPerson] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinMsg, setPinMsg] = useState('');

  const handleMark = async (
    studentId: string,
    status: AttendanceStatus,
    existingCheckIn?: string
  ) => {
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    await markAttendance(date, activeBatchId, studentId, {
      studentId,
      status,
      checkInTime:
        status === 'present' || status === 'late'
          ? existingCheckIn || nowTime
          : undefined,
    });
  };

  const handleCheckOut = async (studentId: string, pickedUpBy: string) => {
    const existing = dayDoc?.records[studentId];
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    await markAttendance(date, activeBatchId, studentId, {
      studentId,
      status: existing?.status || 'present',
      checkInTime: existing?.checkInTime || nowTime,
      checkOutTime: nowTime,
      pickedUpBy,
    });
  };

  const handleCreatePass = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = visibleStudents.find(
      (s) => s.id === (passStudentId || visibleStudents[0]?.id)
    );
    if (!stu || !passPerson.trim()) return;
    try {
      const pass = await createPickupPass({
        studentId: stu.id,
        studentName: stu.name,
        authorizedPerson: passPerson.trim(),
        validDate: date,
      });
      setPassPerson('');
      setPinMsg(`Generated 4-digit Pickup PIN: ${pass.pin} for ${stu.name}`);
    } catch (err) {
      setPinMsg(err instanceof Error ? err.message : 'Pickup PIN already generated for today.');
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg('');
    const matched = pickupPasses.find(
      (p) => p.pin === pinInput.trim() && !p.used && p.validDate === date
    );
    if (!matched) {
      setPinMsg('Invalid or already used PIN for today.');
      return;
    }
    await verifyPickupPass(matched.id);
    const stu = students.find((s) => s.id === matched.studentId);
    if (stu) {
      await markAttendance(date, stu.batchId, stu.id, {
        studentId: stu.id,
        status: 'present',
        checkInTime:
          attendance.find((a) => a.date === date && a.batchId === stu.batchId)
            ?.records[stu.id]?.checkInTime || '09:00 AM',
        checkOutTime: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        pickedUpBy: `${matched.authorizedPerson} (PIN Verified)`,
      });
    }
    setPinInput('');
    setPinMsg(
      `PIN verified! ${matched.studentName} checked out to ${matched.authorizedPerson}.`
    );
  };

  const leaveSummary = countSchoolLeaveDays(
    leaveFromDate,
    leaveToDate,
    events
  );

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = visibleStudents.find(
      (s) => s.id === (leaveStudentId || visibleStudents[0]?.id)
    );
    if (!stu || !leaveNotes.trim()) return;
    await addLeaveRequest({
      studentId: stu.id,
      studentName: stu.name,
      parentName: currentUser.name,
      date: leaveFromDate,
      fromDate: leaveFromDate,
      toDate: leaveToDate >= leaveFromDate ? leaveToDate : leaveFromDate,
      totalDays: leaveSummary.schoolDays,
      type: leaveType,
      notes: leaveNotes.trim(),
    });
    setLeaveNotes('');
    setShowLeaveForm(false);
  };

  const visibleRequests = isParent
    ? leaveRequests.filter((r) =>
        visibleStudents.some((s) => s.id === r.studentId)
      )
    : leaveRequests;

  const visiblePasses = isParent
    ? pickupPasses.filter((p) =>
        visibleStudents.some((s) => s.id === p.studentId)
      )
    : pickupPasses;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Attendance, Safe Pickup PIN & Requests
          </h2>
          <p className="text-xs text-slate-500">
            Track daily check-in, 4-digit Pickup PIN verification, and parent
            leave/medicine notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium"
          />
          {!isParent && (
            <>
              <select
                value={activeBatchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <div className="flex rounded-2xl border border-slate-200/90 bg-white p-0.5">
                <button
                  onClick={() => setViewMode('daily')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    viewMode === 'daily'
                      ? 'bg-amber-500 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Daily
                </button>
                <button
                  onClick={() => setViewMode('monthly')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    viewMode === 'monthly'
                      ? 'bg-amber-500 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Monthly Register
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {!isParent && (
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg bg-emerald-50 text-emerald-700 px-2.5 py-1 font-semibold">
              Present: {presentCount}
            </span>
            <span className="rounded-lg bg-amber-50 text-amber-700 px-2.5 py-1 font-semibold">
              Late: {lateCount}
            </span>
            <span className="rounded-lg bg-rose-50 text-rose-700 px-2.5 py-1 font-semibold">
              Absent: {absentCount}
            </span>
            <span className="rounded-lg bg-slate-100 text-slate-600 px-2.5 py-1 font-semibold">
              Unmarked: {unmarkedCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              placeholder="Search student..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-1.5 text-xs"
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'all' | AttendanceStatus | 'unmarked'
                )
              }
              className="rounded-2xl border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Status</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="unmarked">Unmarked</option>
            </select>
            {viewMode === 'daily' && batchStudents.length > 0 && (
              <button
                onClick={handleMarkAllPresent}
                className="rounded-xl bg-[#00bbae] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009f94]"
              >
                Mark All Present
              </button>
            )}
          </div>
        </div>
      )}

      {viewMode === 'monthly' && !isParent ? (
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Present</th>
                <th className="px-4 py-3 font-semibold">Late</th>
                <th className="px-4 py-3 font-semibold">Absent</th>
                <th className="px-4 py-3 font-semibold">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batchStudents.map((stu) => {
                const monthPrefix = date.slice(0, 7);
                const monthDocs = attendance.filter(
                  (a) =>
                    a.batchId === activeBatchId &&
                    a.date.startsWith(monthPrefix) &&
                    a.records[stu.id]
                );
                const p = monthDocs.filter(
                  (d) => d.records[stu.id]?.status === 'present'
                ).length;
                const l = monthDocs.filter(
                  (d) => d.records[stu.id]?.status === 'late'
                ).length;
                const ab = monthDocs.filter(
                  (d) => d.records[stu.id]?.status === 'absent'
                ).length;
                const pct =
                  monthDocs.length > 0
                    ? Math.round(((p + l) / monthDocs.length) * 100)
                    : 0;
                return (
                  <tr key={stu.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {stu.name}
                    </td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">{p}</td>
                    <td className="px-4 py-3 text-amber-700 font-medium">{l}</td>
                    <td className="px-4 py-3 text-rose-700 font-medium">{ab}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
      <div className="space-y-3">
        {visibleStudents.map((stu) => {
          const stuDayDoc = isParent
            ? attendance.find((a) => a.date === date && a.batchId === stu.batchId)
            : dayDoc;
          const rec = stuDayDoc?.records[stu.id];
          const status = rec?.status;

          return (
            <div
              key={stu.id}
              className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    {stu.name}
                  </h3>
                  {status && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        status === 'present'
                          ? 'bg-emerald-100 text-emerald-700'
                          : status === 'late'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {status}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {rec?.checkInTime ? `In: ${rec.checkInTime}` : 'Not checked in'}
                  {rec?.checkOutTime
                    ? ` • Out: ${rec.checkOutTime} (Picked up by ${rec.pickedUpBy})`
                    : ''}
                </p>
              </div>

              {!isParent && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      handleMark(stu.id, 'present', rec?.checkInTime)
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                      status === 'present'
                        ? 'bg-[#00bbae] text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Present
                  </button>
                  <button
                    onClick={() => handleMark(stu.id, 'late', rec?.checkInTime)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                      status === 'late'
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Late
                  </button>
                  <button
                    onClick={() => handleMark(stu.id, 'absent')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                      status === 'absent'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                    Absent
                  </button>

                  {(status === 'present' || status === 'late') &&
                    !rec?.checkOutTime && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            handleCheckOut(stu.id, e.target.value);
                          }
                        }}
                        className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-800"
                      >
                        <option value="" disabled>
                          Check-out Pickup...
                        </option>
                        {stu.authorizedPickups.map((p, idx) => (
                          <option key={idx} value={`${p.name} (${p.relation})`}>
                            {p.name} ({p.relation})
                          </option>
                        ))}
                      </select>
                    )}
                  {rec?.checkOutTime && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700">
                      <LogOut className="h-3.5 w-3.5" />
                      Checked out
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}

      {/* Safe Pickup 4-Digit PIN + Leave/Medicine Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pickup PIN Pass */}
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Safe Pickup 4-Digit PIN Pass
            </h3>
          </div>

          {pinMsg && (
            <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-medium text-amber-900">
              {pinMsg}
            </p>
          )}

          {isParent ? (
            (() => {
              const targetStudentId = passStudentId || visibleStudents[0]?.id || '';
              const existingPass = pickupPasses.find(
                (p) => p.studentId === targetStudentId && p.validDate === date
              );
              return (
                <div className="space-y-3">
                  {visibleStudents.length > 1 && (
                    <select
                      value={targetStudentId}
                      onChange={(e) => setPassStudentId(e.target.value)}
                      className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
                    >
                      {visibleStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {existingPass ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-emerald-900">
                          Today&apos;s Pickup PIN Already Generated
                        </p>
                        <p className="text-[11px] text-emerald-700 mt-0.5">
                          For {existingPass.authorizedPerson} •{' '}
                          {existingPass.used ? 'Already Verified / Used' : 'Active at Gate'}
                        </p>
                      </div>
                      <span className="font-mono text-lg font-extrabold tracking-widest text-emerald-800 bg-white px-3 py-1 rounded-xl border border-emerald-200">
                        {existingPass.pin}
                      </span>
                    </div>
                  ) : (
                    <form onSubmit={handleCreatePass} className="flex flex-wrap gap-2">
                      <input
                        required
                        placeholder="Pickup Person (e.g. Grandfather)"
                        value={passPerson}
                        onChange={(e) => setPassPerson(e.target.value)}
                        className="flex-1 rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-[#ff9b24] px-3 py-2 text-xs font-semibold text-white"
                      >
                        Generate PIN
                      </button>
                    </form>
                  )}
                </div>
              );
            })()
          ) : (
            <form onSubmit={handleVerifyPin} className="flex gap-2">
              <input
                required
                maxLength={4}
                placeholder="Enter 4-digit Parent PIN..."
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="flex-1 rounded-2xl border border-slate-200/90 px-3 py-2 text-xs font-mono"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#00bbae] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009f94]"
              >
                Verify & Check Out
              </button>
            </form>
          )}

          <div className="space-y-2">
            {visiblePasses.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl bg-[#f8faff] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-800">
                    {p.studentName}
                  </span>{' '}
                  • {p.authorizedPerson}
                </div>
                <span
                  className={`font-mono font-bold ${
                    p.used ? 'text-slate-400 line-through' : 'text-amber-700'
                  }`}
                >
                  {isParent ? p.pin : p.used ? 'USED' : 'ACTIVE'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Leave & Medicine Requests */}
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Pill className="h-4 w-4 text-rose-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Leave & Medicine Requests
              </h3>
            </div>
            {isParent && (
              <button
                onClick={() => setShowLeaveForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                New Request
              </button>
            )}
          </div>

          {showLeaveForm && isParent && (
            <form onSubmit={handleLeaveSubmit} className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={leaveStudentId || visibleStudents[0]?.id || ''}
                  onChange={(e) => setLeaveStudentId(e.target.value)}
                  className="rounded-2xl border border-slate-200/90 px-3 py-1.5 text-xs"
                >
                  {visibleStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={leaveType}
                  onChange={(e) =>
                    setLeaveType(e.target.value as 'leave' | 'medicine')
                  }
                  className="rounded-2xl border border-slate-200/90 px-3 py-1.5 text-xs"
                >
                  <option value="leave">Absence / Leave</option>
                  <option value="medicine">Medicine Note</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={leaveFromDate}
                    onChange={(e) => {
                      setLeaveFromDate(e.target.value);
                      if (e.target.value > leaveToDate) {
                        setLeaveToDate(e.target.value);
                      }
                    }}
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    To Date
                  </label>
                  <input
                    type="date"
                    min={leaveFromDate}
                    value={leaveToDate}
                    onChange={(e) => setLeaveToDate(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
                {leaveSummary.schoolDays} school day(s)
                {leaveSummary.sundaysExcluded > 0
                  ? ` • ${leaveSummary.sundaysExcluded} Sunday(s) excluded`
                  : ''}
                {leaveSummary.holidaysExcluded > 0
                  ? ` • ${leaveSummary.holidaysExcluded} Holiday(s) excluded (${leaveSummary.holidayNames.join(', ')})`
                  : ''}
              </div>
              <input
                required
                placeholder="Details (e.g. Fever, give 5ml syrup at 1 PM)"
                value={leaveNotes}
                onChange={(e) => setLeaveNotes(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-full bg-[#ff9b24] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Submit Request
              </button>
            </form>
          )}

          <div className="space-y-2">
            {visibleRequests.slice(0, 5).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#f8faff] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-800">
                    {r.studentName}{' '}
                    <span className="uppercase text-[10px] text-rose-700">
                      ({r.type})
                    </span>
                  </p>
                  <p className="text-slate-600">
                    {r.notes} •{' '}
                    {r.fromDate && r.toDate && r.toDate !== r.fromDate
                      ? `${formatDate(r.fromDate)} → ${formatDate(r.toDate)}`
                      : formatDate(r.date)}
                    {r.totalDays !== undefined ? ` (${r.totalDays} school day${r.totalDays === 1 ? '' : 's'})` : ''}
                  </p>
                </div>
                {r.status === 'acknowledged' ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Acknowledged
                  </span>
                ) : !isParent ? (
                  <button
                    onClick={() => acknowledgeLeaveRequest(r.id)}
                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Acknowledge
                  </button>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                    Pending
                  </span>
                )}
              </div>
            ))}
            {visibleRequests.length === 0 && (
              <p className="text-xs text-slate-400">
                No leave or medicine requests.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
