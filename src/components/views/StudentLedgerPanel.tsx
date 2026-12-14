'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Globe,
  Layers,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatINR, studentLabel } from '@/lib/format';
import { uploadSchoolImage } from '@/lib/image-upload';
import {
  computeLedgerWithCarryForward,
  ComputedLedgerRow,
} from '@/lib/permissions';
import { FeeFrequency, FeeLineItem } from '@/types/saas';
import { FeeProfileImportModal } from './FeeProfileImportModal';

export function StudentLedgerPanel() {
  const {
    currentUser,
    activeSchool,
    batches,
    students,
    feePlans,
    studentLedger,
    addFeePlan,
    generateStudentLedger,
    collectLedgerPayment,
    addLedgerExtraItem,
    sendFeeReminder,
    updateSchoolReceiptConfig,
    hasPermission,
  } = useSaaS();

  const isParent = currentUser.role === 'parent';
  const canAdd = hasPermission('fees', 'add');
  const canEdit = hasPermission('fees', 'edit');

  const [subMode, setSubMode] = useState<'ledger' | 'profiles'>('ledger');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id || ''
  );
  const [assignPlanId, setAssignPlanId] = useState<string>(feePlans[0]?.id || '');
  const [session, setSession] = useState('2026-2027');
  const [banner, setBanner] = useState('');

  // Pay Modal
  const [payRow, setPayRow] = useState<ComputedLedgerRow | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<
    'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay'
  >('UPI');
  const [payLateFee, setPayLateFee] = useState('0');
  const [payDiscount, setPayDiscount] = useState('0');

  // Add Extra Item Modal (Meals / Activities / Books / Other)
  const [extraRow, setExtraRow] = useState<ComputedLedgerRow | null>(null);
  const [extraLabel, setExtraLabel] = useState('');
  const [extraCat, setExtraCat] = useState<'meal' | 'activity' | 'other'>('meal');
  const [extraAmt, setExtraAmt] = useState('');

  // Receipt Modal & Editable Header
  const [receiptRow, setReceiptRow] = useState<ComputedLedgerRow | null>(null);
  const [editingHeader, setEditingHeader] = useState(false);
  const rc = activeSchool.receiptConfig;
  const [rcName, setRcName] = useState(rc?.schoolName || activeSchool.name);
  const [rcTagline, setRcTagline] = useState(
    rc?.tagline || activeSchool.tagline || 'Play • Learn • Grow'
  );
  const [rcAddress, setRcAddress] = useState(rc?.address || activeSchool.address);
  const [rcPhone, setRcPhone] = useState(rc?.phone || activeSchool.phone);
  const [rcWebsite, setRcWebsite] = useState(
    rc?.website || activeSchool.customDomain || 'www.srcpreschool.com'
  );
  const [rcLogoUrl, setRcLogoUrl] = useState(rc?.logoUrl || '');
  const [rcFooterNote, setRcFooterNote] = useState(
    rc?.footerNote || 'Thank you for being a part of our Play School family!'
  );
  const [rcSignatory, setRcSignatory] = useState(
    rc?.signatoryLabel || 'Authorized Signatory'
  );

  // Fee Profile Builder
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [showProfileImport, setShowProfileImport] = useState(false);
  const [profTitle, setProfTitle] = useState('');
  const [profSession, setProfSession] = useState('2026-2027');
  const [profType, setProfType] = useState<'new_admission' | 're_admission'>('new_admission');
  const [profCategory, setProfCategory] = useState<'Standard' | 'Daycare' | 'Residential'>('Standard');
  const [profFreq, setProfFreq] = useState<FeeFrequency>('monthly');
  const [profDesc, setProfDesc] = useState('');
  const [profDefault, setProfDefault] = useState(false);
  const [profItems, setProfItems] = useState<FeeLineItem[]>([
    { label: 'Registration Fee', amount: 1000, billingType: 'one_time' },
    { label: 'Admission Fee', amount: 2000, billingType: 'one_time' },
    { label: 'Monthly Tuition Fee', amount: 2500, billingType: 'monthly' },
  ]);

  const activeStuId = selectedStudentId || students[0]?.id || '';
  const activeStudent = students.find((s) => s.id === activeStuId);

  const computedRows = useMemo(() => {
    const rows = studentLedger.filter((l) => l.studentId === activeStuId);
    return computeLedgerWithCarryForward(rows);
  }, [studentLedger, activeStuId]);

  const profileTotal = useMemo(
    () => profItems.reduce((s, it) => s + Number(it.amount || 0), 0),
    [profItems]
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profTitle.trim()) return;
    await addFeePlan({
      title: profTitle.trim(),
      amount: profileTotal,
      frequency: profFreq,
      session: profSession,
      profileType: profType,
      category: profCategory,
      description: profDesc.trim(),
      isDefault: profDefault,
      items: profItems.filter((i) => i.label.trim() && Number(i.amount) > 0),
    });
    setProfTitle('');
    setProfDesc('');
    setShowProfileForm(false);
    setBanner('Fee Profile saved with One-Time & Monthly breakdown.');
  };

  return (
    <div className="space-y-4">
      <div className={receiptRow ? 'space-y-4 print:hidden' : 'space-y-4'}>
      {banner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setSubMode('ledger')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              subMode === 'ledger'
                ? 'bg-[#00bbae] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            12-Month Student Ledger (Apr–Mar)
          </button>
          {!isParent && (
            <button
              onClick={() => setSubMode('profiles')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                subMode === 'profiles'
                  ? 'bg-[#ff9b24] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> Fee Profiles ({feePlans.length})
            </button>
          )}
        </div>
      </div>

      {subMode === 'ledger' ? (
        <div className="space-y-4">
          {/* Student Selector & Generate Ledger Bar */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Select Student
              </label>
              <select
                value={activeStuId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {studentLabel(s, batches)}
                  </option>
                ))}
              </select>
            </div>

            {!isParent && canAdd && (
              <>
                <div className="min-w-[200px]">
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Fee Profile
                  </label>
                  <select
                    value={assignPlanId || feePlans[0]?.id || ''}
                    onChange={(e) => setAssignPlanId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800"
                  >
                    {feePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({formatINR(p.amount)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Session
                  </label>
                  <select
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800"
                  >
                    <option value="2026-2027">2026-2027</option>
                    <option value="2025-2026">2025-2026</option>
                  </select>
                </div>
                <button
                  onClick={async () => {
                    const pid = assignPlanId || feePlans[0]?.id;
                    if (!activeStuId || !pid) return;
                    await generateStudentLedger(activeStuId, pid, session);
                    setBanner(`Generated 12-month Apr–Mar ledger for ${activeStudent?.name}.`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff9b24] px-4 py-2 text-xs font-bold text-white hover:bg-[#e5891b]"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Generate / Reset 12-Month Ledger
                </button>
              </>
            )}
          </div>

          {/* 12-Month Matrix Table */}
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
            {computedRows.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No 12-month ledger generated for this student yet. Select a Fee Profile above and click{' '}
                <strong className="text-slate-700">Generate 12-Month Ledger</strong>.
              </div>
            ) : (
              <table className="w-full min-w-[1050px] text-left text-xs">
                <thead className="bg-amber-50/70 text-[10px] font-extrabold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3">Month</th>
                    <th className="px-3 py-3">Prev. Dues</th>
                    <th className="px-3 py-3">Admission / Kit</th>
                    <th className="px-3 py-3">Transport</th>
                    <th className="px-3 py-3">Daycare / Meals</th>
                    <th className="px-3 py-3">Extras (Meals/Act.)</th>
                    <th className="px-3 py-3">Monthly Fee</th>
                    <th className="px-3 py-3">Late / Disc</th>
                    <th className="px-3 py-3">Total Payable</th>
                    <th className="px-3 py-3">Paid / Bal</th>
                    <th className="px-3 py-3">Receipt / Remind</th>
                    <th className="px-3 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {computedRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3">
                        <div className="font-bold text-slate-800">{row.monthLabel}</div>
                        <div className="text-[10px] text-slate-400">DUE: {row.dueDate}</div>
                      </td>
                      <td className="px-3 py-3 font-bold text-amber-600">
                        {row.prevDues > 0 ? formatINR(row.prevDues) : '—'}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {row.admissionFee > 0 ? formatINR(row.admissionFee) : '—'}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {row.transportFee > 0 ? formatINR(row.transportFee) : '—'}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {row.daycareFee > 0 ? formatINR(row.daycareFee) : '—'}
                      </td>
                      <td className="px-3 py-3">
                        {row.extrasTotal > 0 ? (
                          <div>
                            <div className="font-semibold text-indigo-700">
                              {formatINR(row.extrasTotal)}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[120px]">
                              {(row.extraItems || []).map((e) => e.label).join(', ')}
                            </div>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-800">
                        {formatINR(row.monthlyFee)}
                      </td>
                      <td className="px-3 py-3">
                        {row.lateFee > 0 && (
                          <span className="text-rose-600 font-semibold">
                            +{formatINR(row.lateFee)}{' '}
                          </span>
                        )}
                        {row.discount > 0 && (
                          <span className="text-emerald-600 font-semibold">
                            -{formatINR(row.discount)}
                          </span>
                        )}
                        {row.lateFee === 0 && row.discount === 0 && '—'}
                      </td>
                      <td className="px-3 py-3 font-extrabold text-slate-900">
                        {formatINR(row.totalPayable)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-emerald-600 font-bold">
                          {formatINR(row.paidAmount)}
                        </div>
                        <div
                          className={`text-[10px] font-bold ${
                            row.remainingBalance > 0 ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        >
                          Bal: {formatINR(row.remainingBalance)}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setReceiptRow(row)}
                            title="View Receipt"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          {!isParent && row.remainingBalance > 0 && (
                            <button
                              onClick={async () => {
                                await sendFeeReminder(row.id);
                                setBanner(`Fee reminder sent to parent for ${row.monthLabel}.`);
                              }}
                              title="Send Fee Reminder"
                              className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                            >
                              <Bell className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isParent && canEdit && (
                            <button
                              onClick={() => {
                                setExtraRow(row);
                                setExtraLabel('');
                                setExtraAmt('');
                              }}
                              title="Add Meals / Activity / Charge"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                            >
                              + Item
                            </button>
                          )}
                          {row.remainingBalance === 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> PAID
                            </span>
                          ) : !isParent && canEdit ? (
                            <button
                              onClick={() => {
                                setPayRow(row);
                                setPayAmount(String(row.remainingBalance));
                                setPayLateFee(String(row.lateFee || 0));
                                setPayDiscount(String(row.discount || 0));
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#00bbae] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#009e93]"
                            >
                              <CreditCard className="h-3 w-3" /> PAY
                            </button>
                          ) : (
                            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                              DUE
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        /* Fee Profiles List & Builder */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Fee Profiles (One-Time + Recurring Templates)
              </h3>
              <p className="text-xs text-slate-500">
                Tag items as One-Time (charged in joining month) or Monthly (charged Apr–Mar).
              </p>
            </div>
            {canAdd && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowProfileImport(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <FileSpreadsheet className="h-4 w-4" /> Import Excel
                </button>
                <button
                  onClick={() => setShowProfileForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff9b24] px-4 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" /> Add Fee Profile
                </button>
              </div>
            )}
          </div>
          {showProfileImport && (
            <FeeProfileImportModal
              onClose={() => setShowProfileImport(false)}
              onSuccess={(m) => {
                setShowProfileImport(false);
                setBanner(m);
              }}
            />
          )}

          {showProfileForm && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl border border-amber-200 bg-amber-50/40 p-5 space-y-4"
            >
              <div className="grid gap-3 md:grid-cols-4">
                <input
                  value={profTitle}
                  onChange={(e) => setProfTitle(e.target.value)}
                  placeholder="Profile Name (e.g. Nursery Re-Admission 2027-28)"
                  className="md:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  required
                />
                <select
                  value={profType}
                  onChange={(e) =>
                    setProfType(e.target.value as 'new_admission' | 're_admission')
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
                >
                  <option value="new_admission">New Admission</option>
                  <option value="re_admission">Re-Admission (Returning)</option>
                </select>
                <select
                  value={profSession}
                  onChange={(e) => setProfSession(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="2026-2027">2026-2027</option>
                  <option value="2027-2028">2027-2028</option>
                  <option value="2025-2026">2025-2026</option>
                </select>
              </div>

              <div className="grid gap-3 md:grid-cols-4">
                <select
                  value={profCategory}
                  onChange={(e) =>
                    setProfCategory(e.target.value as 'Standard' | 'Daycare' | 'Residential')
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="Standard">Standard</option>
                  <option value="Daycare">Daycare</option>
                  <option value="Residential">Residential</option>
                </select>
                <input
                  value={profDesc}
                  onChange={(e) => setProfDesc(e.target.value)}
                  placeholder="Description (e.g. One-time re-registration + monthly tuition)"
                  className="md:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white rounded-xl border border-slate-200 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={profDefault}
                    onChange={(e) => setProfDefault(e.target.checked)}
                  />
                  Default Profile
                </label>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-slate-600">
                    Fee Breakdown (Total: {formatINR(profileTotal)})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setProfItems((prev) => [
                        ...prev,
                        { label: '', amount: 0, billingType: 'monthly' },
                      ])
                    }
                    className="text-xs font-bold text-[#00bbae] hover:underline"
                  >
                    + Add Fee Type
                  </button>
                </div>
                {profItems.map((it, idx) => (
                  <div key={idx} className="grid gap-2 md:grid-cols-12 items-center">
                    <input
                      value={it.label}
                      onChange={(e) =>
                        setProfItems((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, label: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Fee Type (e.g. Registration, Uniform, Monthly Tuition)"
                      className="md:col-span-5 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <select
                      value={it.billingType || 'monthly'}
                      onChange={(e) =>
                        setProfItems((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  billingType: e.target.value as 'one_time' | 'monthly' | 'quarterly',
                                }
                              : x
                          )
                        )
                      }
                      className="md:col-span-3 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                    >
                      <option value="one_time">One-Time (Joining)</option>
                      <option value="monthly">Recurring (Monthly)</option>
                      <option value="quarterly">Quarterly (Every 3 Months)</option>
                    </select>
                    <input
                      type="number"
                      value={it.amount}
                      onChange={(e) =>
                        setProfItems((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, amount: Number(e.target.value) } : x
                          )
                        )
                      }
                      placeholder="Amount ₹"
                      className="md:col-span-3 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setProfItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="md:col-span-1 flex justify-center text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProfileForm(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#00bbae] px-5 py-2 text-xs font-bold text-white"
                >
                  Save Fee Profile
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {feePlans.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-extrabold text-slate-900 text-sm">{p.title}</h4>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.profileType === 're_admission'
                            ? 'bg-sky-100 text-sky-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.profileType === 're_admission'
                          ? 'RE-ADMISSION'
                          : 'NEW ADMISSION'}
                      </span>
                      {p.isDefault && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          DEFAULT
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Session: {p.session || '2026-2027'} • {p.category || 'Standard'} •{' '}
                      {(p.items || []).length} item(s)
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-[#ff9b24] text-sm">
                      {formatINR(p.amount)}
                    </div>
                    {p.profileType !== 're_admission' && canAdd && (
                      <button
                        type="button"
                        onClick={() => {
                          const recurring = (p.items || []).filter(
                            (it) => it.billingType !== 'one_time'
                          );
                          setProfTitle(`${p.title} (Re-Admission)`);
                          setProfType('re_admission');
                          setProfSession('2027-2028');
                          setProfItems([
                            {
                              label: 'Annual Re-Registration Fee',
                              amount: 1500,
                              billingType: 'one_time',
                            },
                            ...(recurring.length > 0
                              ? recurring
                              : [
                                  {
                                    label: 'Monthly Tuition Fee',
                                    amount: p.amount,
                                    billingType: 'monthly' as const,
                                  },
                                ]),
                          ]);
                          setShowProfileForm(true);
                        }}
                        className="mt-1 text-[10px] font-bold text-[#008f84] hover:underline"
                      >
                        + Clone as Re-Admission
                      </button>
                    )}
                  </div>
                </div>
                {p.items && p.items.length > 0 && (
                  <div className="mt-3 space-y-1 border-t border-slate-100 pt-2">
                    {p.items.map((it, i) => (
                      <div key={i} className="flex justify-between text-xs text-slate-600">
                        <span>
                          {it.label}{' '}
                          <span className="text-[10px] text-slate-400">
                            ({it.billingType === 'one_time'
                              ? 'One-Time'
                              : it.billingType === 'quarterly'
                              ? 'Quarterly'
                              : 'Monthly'})
                          </span>
                        </span>
                        <span className="font-semibold text-slate-800">
                          {formatINR(it.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pay Month Modal */}
      {payRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Collect Fee • {payRow.monthLabel}
              </h3>
              <button onClick={() => setPayRow(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {payRow.studentName} • Total Payable: {formatINR(payRow.totalPayable)} • Remaining:{' '}
              {formatINR(payRow.remainingBalance)}
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Amount Collecting (₹)
                </label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Late Fee (₹)
                  </label>
                  <input
                    type="number"
                    value={payLateFee}
                    onChange={(e) => setPayLateFee(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    value={payDiscount}
                    onChange={(e) => setPayDiscount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Payment Mode
                </label>
                <select
                  value={payMode}
                  onChange={(e) =>
                    setPayMode(
                      e.target.value as
                        | 'UPI'
                        | 'Cash'
                        | 'Card'
                        | 'Bank Transfer'
                        | 'Razorpay'
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Razorpay">Razorpay</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setPayRow(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await collectLedgerPayment(
                    payRow.id,
                    Number(payAmount || 0),
                    payMode,
                    Number(payLateFee || 0),
                    Number(payDiscount || 0)
                  );
                  setPayRow(null);
                  setBanner(`Payment recorded for ${payRow.monthLabel} & receipt generated.`);
                }}
                className="rounded-xl bg-[#00bbae] px-5 py-2 text-xs font-bold text-white"
              >
                Confirm & Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Extra Item Modal */}
      {extraRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Add Item to {extraRow.monthLabel}
              </h3>
              <button onClick={() => setExtraRow(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3">
              <select
                value={extraCat}
                onChange={(e) =>
                  setExtraCat(e.target.value as 'meal' | 'activity' | 'other')
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="meal">Meals / Snacks</option>
                <option value="activity">Activity / Field Trip</option>
                <option value="other">Other Charge</option>
              </select>
              <input
                value={extraLabel}
                onChange={(e) => setExtraLabel(e.target.value)}
                placeholder="Item description (e.g. Zoo Trip / Monthly Milk & Snacks)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={extraAmt}
                onChange={(e) => setExtraAmt(e.target.value)}
                placeholder="Amount (₹)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setExtraRow(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!extraLabel.trim() || !Number(extraAmt)) return;
                  await addLedgerExtraItem(extraRow.id, {
                    label: extraLabel.trim(),
                    category: extraCat,
                    amount: Number(extraAmt),
                  });
                  setExtraRow(null);
                  setBanner(`Added "${extraLabel.trim()}" to ${extraRow.monthLabel}.`);
                }}
                className="rounded-xl bg-[#ff9b24] px-5 py-2 text-xs font-bold text-white"
              >
                Add to Ledger
              </button>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Official Ledger Receipt Modal (Toddlers Train / Navy Style + Editable Header) */}
      {receiptRow && (() => {
        const groupedRows = receiptRow.receiptNo
          ? computedRows.filter(
              (r) =>
                r.receiptNo === receiptRow.receiptNo ||
                (r.payments || []).some((p) => p.receiptNo === receiptRow.receiptNo)
            )
          : [receiptRow];
        const isConsolidated = groupedRows.length > 1;
        const consolidatedPaid = isConsolidated
          ? groupedRows.reduce((sum, r) => {
              const matching = (r.payments || []).filter(
                (p) => p.receiptNo === receiptRow.receiptNo
              );
              return (
                sum +
                (matching.length > 0
                  ? matching.reduce((s, p) => s + p.amount, 0)
                  : Number(r.paidAmount || 0))
              );
            }, 0)
          : receiptRow.paidAmount;
        const coveredLabel = isConsolidated
          ? `${groupedRows[0].monthLabel} – ${
              groupedRows[groupedRows.length - 1].monthLabel
            } (${groupedRows.length} months)`
          : receiptRow.monthLabel;

        const stuObj = students.find((s) => s.id === receiptRow.studentId);
        const hdrName = rc?.schoolName || activeSchool.name;
        const hdrTagline = rc?.tagline || activeSchool.tagline || 'Play • Learn • Grow';
        const hdrAddress = rc?.address || activeSchool.address;
        const hdrPhone = rc?.phone || activeSchool.phone;
        const hdrWebsite = rc?.website || activeSchool.customDomain || 'www.srcpreschool.com';
        const hdrLogo = rc?.logoUrl || '';
        const hdrFooter =
          rc?.footerNote || 'Thank you for being a part of our Play School family!';
        const hdrSignatory = rc?.signatoryLabel || 'Authorized Signatory';

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-6 overflow-y-auto print:static print:inset-auto print:bg-transparent print:p-0 print:block">
            <style>{`
              @media print {
                @page { size: A4 portrait; margin: 12mm; }
                * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              }
            `}</style>
            <div
              style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
              className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl overflow-hidden my-auto border border-slate-200 print:max-w-none print:rounded-2xl print:shadow-none print:border-slate-300"
            >
              {/* Top Action Bar (hidden when printing) */}
              <div className="flex items-center justify-between bg-slate-50 border-b border-slate-200 px-5 py-3 print:hidden">
                <div className="flex items-center gap-2">
                  {!isParent && (
                    <button
                      onClick={() => {
                        setRcName(hdrName);
                        setRcTagline(hdrTagline);
                        setRcAddress(hdrAddress);
                        setRcPhone(hdrPhone);
                        setRcWebsite(hdrWebsite);
                        setRcLogoUrl(hdrLogo);
                        setRcFooterNote(hdrFooter);
                        setRcSignatory(hdrSignatory);
                        setEditingHeader((v) => !v);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#0f3b6e]" />
                      {editingHeader ? 'Close Editor' : 'Edit Receipt Header'}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f3b6e] px-4 py-1.5 text-xs font-bold text-white"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                  </button>
                  <button
                    onClick={() => {
                      setEditingHeader(false);
                      setReceiptRow(null);
                    }}
                    className="rounded-full p-1.5 text-slate-500 hover:bg-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Editable Receipt Header Form */}
              {editingHeader && (
                <div className="bg-sky-50/60 border-b border-sky-200 p-4 space-y-2.5 print:hidden">
                  <div className="text-xs font-extrabold text-[#0f3b6e]">
                    Customize School Receipt Header &amp; Footer
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      value={rcName}
                      onChange={(e) => setRcName(e.target.value)}
                      placeholder="School Name"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={rcTagline}
                      onChange={(e) => setRcTagline(e.target.value)}
                      placeholder="Tagline (e.g. Play • Learn • Grow)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={rcAddress}
                      onChange={(e) => setRcAddress(e.target.value)}
                      placeholder="Address"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={rcPhone}
                      onChange={(e) => setRcPhone(e.target.value)}
                      placeholder="Phone"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={rcWebsite}
                      onChange={(e) => setRcWebsite(e.target.value)}
                      placeholder="Website"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={rcFooterNote}
                      onChange={(e) => setRcFooterNote(e.target.value)}
                      placeholder="Thank-you footer note"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={rcSignatory}
                      onChange={(e) => setRcSignatory(e.target.value)}
                      placeholder="Signatory Label"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <label className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 text-center">
                      {rcLogoUrl ? 'Logo Uploaded ✓ (Replace)' : 'Upload School Logo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadSchoolImage(
                            activeSchool.id,
                            f,
                            'receipt-logo'
                          );
                          setRcLogoUrl(url);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={async () => {
                        await updateSchoolReceiptConfig(activeSchool.id, {
                          schoolName: rcName.trim(),
                          tagline: rcTagline.trim(),
                          address: rcAddress.trim(),
                          phone: rcPhone.trim(),
                          website: rcWebsite.trim(),
                          logoUrl: rcLogoUrl,
                          footerNote: rcFooterNote.trim(),
                          signatoryLabel: rcSignatory.trim(),
                        });
                        setEditingHeader(false);
                        setBanner('Receipt header updated for all receipts.');
                      }}
                      className="rounded-xl bg-[#00bbae] px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Save Header Settings
                    </button>
                  </div>
                </div>
              )}

              {/* Printable Navy/Blue Official Receipt */}
              <div className="p-6 sm:p-8 space-y-5 relative bg-white">
                {/* School Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {hdrLogo ? (
                      <img
                        src={hdrLogo}
                        alt={hdrName}
                        className="h-14 w-14 rounded-2xl object-contain"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-2xl bg-[#0f3b6e] text-white flex items-center justify-center font-black text-xl">
                        {hdrName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="text-xl font-black text-[#0f3b6e] leading-tight">
                        {hdrName}
                      </h3>
                      <p className="text-xs font-bold text-sky-600">{hdrTagline}</p>
                    </div>
                  </div>
                  <div className="border-l-2 border-sky-200 pl-4 space-y-1 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#0f3b6e]" />
                      <span>{hdrAddress}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#0f3b6e]" />
                      <span>{hdrPhone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-[#0f3b6e]" />
                      <span>{hdrWebsite}</span>
                    </div>
                  </div>
                </div>

                {/* Divider + Center Pill */}
                <div className="relative flex items-center justify-center py-1">
                  <div className="absolute inset-x-0 h-0.5 bg-[#0f3b6e]" />
                  <span className="relative rounded-full bg-[#0f3b6e] px-6 py-1 text-sm font-extrabold text-white tracking-wide">
                    Fee Receipt
                  </span>
                </div>

                {/* Receipt No & Date */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Receipt No. :</span>
                    <span className="rounded-lg bg-sky-100 px-3 py-1 font-extrabold text-[#0f3b6e]">
                      {receiptRow.receiptNo || `LEDGER-${receiptRow.monthKey}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Date :</span>
                    <span className="rounded-lg bg-sky-100 px-3 py-1 font-extrabold text-[#0f3b6e]">
                      {receiptRow.paidAt || receiptRow.dueDate}
                    </span>
                  </div>
                </div>

                {/* Student Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-1">
                    <span className="font-bold text-slate-600 whitespace-nowrap">
                      Student Name :
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {receiptRow.studentName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-1">
                    <span className="font-bold text-slate-600 whitespace-nowrap">
                      Class :
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {receiptRow.batchName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-1">
                    <span className="font-bold text-slate-600 whitespace-nowrap">
                      Parent Name :
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {stuObj?.parentName || 'Parent'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 border-b border-slate-300 pb-1">
                    <span className="font-bold text-slate-600 whitespace-nowrap">
                      Admission No. :
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {stuObj?.admissionNo || '—'}
                    </span>
                  </div>
                </div>

                {/* Particulars Table */}
                <div className="rounded-2xl border border-[#0f3b6e] overflow-hidden text-xs">
                  <div className="grid grid-cols-3 bg-[#0f3b6e] text-white font-extrabold">
                    <div className="col-span-2 px-4 py-2.5">
                      Particulars ({coveredLabel})
                    </div>
                    <div className="px-4 py-2.5 text-right border-l border-sky-800">
                      Amount (₹)
                    </div>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {isConsolidated ? (
                      groupedRows.map((gr) => {
                        const matching = (gr.payments || []).filter(
                          (p) => p.receiptNo === receiptRow.receiptNo
                        );
                        const rowAmt =
                          matching.length > 0
                            ? matching.reduce((s, p) => s + p.amount, 0)
                            : gr.paidAmount;
                        return (
                          <div key={gr.id} className="grid grid-cols-3">
                            <div className="col-span-2 px-4 py-2 font-medium text-slate-800">
                              Fee Payment — {gr.monthLabel}
                            </div>
                            <div className="px-4 py-2 text-right font-bold border-l border-slate-200">
                              {formatINR(rowAmt)}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <>
                        {receiptRow.prevDues > 0 && (
                          <div className="grid grid-cols-3">
                            <div className="col-span-2 px-4 py-2">Previous Dues</div>
                            <div className="px-4 py-2 text-right font-bold border-l border-slate-200">
                              {formatINR(receiptRow.prevDues)}
                            </div>
                          </div>
                        )}
                        {receiptRow.admissionFee > 0 && (
                          <div className="grid grid-cols-3">
                            <div className="col-span-2 px-4 py-2">
                              Admission / One-Time Fees
                            </div>
                            <div className="px-4 py-2 text-right font-bold border-l border-slate-200">
                              {formatINR(receiptRow.admissionFee)}
                            </div>
                          </div>
                        )}
                        <div className="grid grid-cols-3">
                          <div className="col-span-2 px-4 py-2">
                            Tuition Fee / School Fee
                          </div>
                          <div className="px-4 py-2 text-right font-bold border-l border-slate-200">
                            {formatINR(receiptRow.monthlyFee)}
                          </div>
                        </div>
                        {receiptRow.transportFee > 0 && (
                          <div className="grid grid-cols-3">
                            <div className="col-span-2 px-4 py-2">Transport Fee</div>
                            <div className="px-4 py-2 text-right font-bold border-l border-slate-200">
                              {formatINR(receiptRow.transportFee)}
                            </div>
                          </div>
                        )}
                        {receiptRow.daycareFee > 0 && (
                          <div className="grid grid-cols-3">
                            <div className="col-span-2 px-4 py-2">
                              Daycare / Meals
                            </div>
                            <div className="px-4 py-2 text-right font-bold border-l border-slate-200">
                              {formatINR(receiptRow.daycareFee)}
                            </div>
                          </div>
                        )}
                        {(receiptRow.extraItems || []).map((e) => (
                          <div key={e.id} className="grid grid-cols-3">
                            <div className="col-span-2 px-4 py-2">{e.label}</div>
                            <div className="px-4 py-2 text-right font-bold border-l border-slate-200">
                              {formatINR(e.amount)}
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                    <div className="grid grid-cols-3 bg-sky-100 font-extrabold text-slate-900">
                      <div className="col-span-2 px-4 py-2.5 text-center">
                        Total Amount Paid
                      </div>
                      <div className="px-4 py-2.5 text-right border-l border-sky-200 text-[#0f3b6e]">
                        {formatINR(consolidatedPaid)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Mode + Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Payment Mode :</span>
                    <span className="rounded-lg bg-sky-100 px-3 py-1 font-bold text-[#0f3b6e]">
                      {receiptRow.paymentMode || 'Pending'}
                    </span>
                  </div>
                  {!isConsolidated && receiptRow.remainingBalance > 0 && (
                    <div className="font-bold text-rose-600">
                      Balance Due: {formatINR(receiptRow.remainingBalance)}
                    </div>
                  )}
                </div>

                <p className="text-center text-xs italic font-semibold text-[#0f3b6e]">
                  {hdrFooter}
                </p>

                <div className="flex justify-between pt-6 text-xs font-extrabold text-[#0f3b6e]">
                  <div className="border-t border-[#0f3b6e] pt-1 px-6">
                    Received By
                  </div>
                  <div className="border-t border-[#0f3b6e] pt-1 px-4">
                    {hdrSignatory}
                  </div>
                </div>
              </div>
              {/* Bottom SVG Wave matching official template */}
              <svg
                viewBox="0 0 800 44"
                preserveAspectRatio="none"
                className="w-full h-9 block"
              >
                <path
                  d="M0,22 C180,46 340,0 540,22 C660,36 740,16 800,10 L800,44 L0,44 Z"
                  fill="#7dd3fc"
                />
                <path
                  d="M0,30 C200,10 380,46 580,26 C690,14 750,24 800,20 L800,44 L0,44 Z"
                  fill="#0f3b6e"
                />
              </svg>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
