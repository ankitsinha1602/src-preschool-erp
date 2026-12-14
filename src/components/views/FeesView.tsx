'use client';

import React, { useEffect, useState } from 'react';
import {
  Baby,
  CheckCircle2,
  CreditCard,
  Download,
  Layers,
  Plus,
  Printer,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate, formatINR, getAdmissionNo, studentLabel, todayISO } from '@/lib/format';
import { ExpenseCategory, FeeFrequency, FeeLineItem, Invoice } from '@/types/saas';
import { StudentLedgerPanel } from './StudentLedgerPanel';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function FeesView() {
  const {
    currentUser,
    activeSchool,
    batches,
    students,
    feePlans,
    invoices,
    studentLedger,
    expenses,
    addFeePlan,
    createInvoice,
    bulkCreateInvoices,
    markInvoicePaid,
    collectFeePayment,
    collectAdvanceFee,
    updateSchoolPaymentConfig,
    addExpense,
    deleteExpense,
  } = useSaaS();

  const isParent = currentUser.role === 'parent';
  const isAdmin =
    currentUser.role === 'school_admin' || currentUser.role === 'super_admin';

  const razorpayActive = Boolean(
    activeSchool.paymentConfig?.razorpayEnabled &&
      activeSchool.paymentConfig?.razorpayKeyId
  );

  const [showPlanForm, setShowPlanForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [showGatewayForm, setShowGatewayForm] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [feeTab, setFeeTab] = useState<
    'yearly_ledger' | 'collect' | 'invoices' | 'ledger' | 'expenses'
  >('yearly_ledger');
  const [collectBatchId, setCollectBatchId] = useState('all');
  const [collectMonth, setCollectMonth] = useState('all');
  const [collectStatus, setCollectStatus] = useState<'all' | 'due' | 'paid' | 'overdue'>('all');
  const [collectAllStudentsPending, setCollectAllStudentsPending] = useState(false);
  const [collectStudentId, setCollectStudentId] = useState(students[0]?.id || '');
  const [collectPayMode, setCollectPayMode] = useState<
    'UPI' | 'Cash' | 'Card' | 'Bank Transfer'
  >('UPI');
  const [partialAmounts, setPartialAmounts] = useState<Record<string, string>>({});
  const [showAdvanceForm, setShowAdvanceForm] = useState(false);
  const [advStudentId, setAdvStudentId] = useState(students[0]?.id || '');
  const [advMonth, setAdvMonth] = useState('January');
  const [advYear, setAdvYear] = useState('2027');
  const [advTitle, setAdvTitle] = useState('Advance Monthly Tuition');
  const [advAmount, setAdvAmount] = useState('');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerBatch, setLedgerBatch] = useState('all');
  const [ledgerMode, setLedgerMode] = useState('all');
  const [ledgerStudentId, setLedgerStudentId] = useState<string | null>(null);

  // Multi-type Fee Plan state
  const [planTitle, setPlanTitle] = useState('');
  const [planFreq, setPlanFreq] = useState<FeeFrequency>('quarterly');
  const [planItems, setPlanItems] = useState<FeeLineItem[]>([
    { label: 'Admission Fee', amount: 2000, billingType: 'one_time' },
    { label: 'Tuition Fee', amount: 2500, billingType: 'monthly' },
    { label: 'Activity & Craft Kit', amount: 1500, billingType: 'quarterly' },
  ]);

  const [invStudentId, setInvStudentId] = useState(students[0]?.id || '');
  const [invPlanId, setInvPlanId] = useState(feePlans[0]?.id || '');
  const [invDueDate, setInvDueDate] = useState('2026-12-11');

  const [bulkBatchId, setBulkBatchId] = useState(batches[0]?.id || '');
  const [bulkPlanId, setBulkPlanId] = useState(feePlans[0]?.id || '');
  const [bulkDueDate, setBulkDueDate] = useState('2026-12-11');

  const [rpEnabled, setRpEnabled] = useState(
    Boolean(activeSchool.paymentConfig?.razorpayEnabled)
  );
  const [rpKeyId, setRpKeyId] = useState(
    activeSchool.paymentConfig?.razorpayKeyId || ''
  );

  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Supplies');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState('2026-12-11');

  useEffect(() => {
    const today = todayISO();
    setInvDueDate(today);
    setBulkDueDate(today);
    setExpDate(today);
  }, []);

  useEffect(() => {
    setRpEnabled(Boolean(activeSchool.paymentConfig?.razorpayEnabled));
    setRpKeyId(activeSchool.paymentConfig?.razorpayKeyId || '');
  }, [activeSchool]);

  const linkedIds = currentUser.linkedStudentIds || [];
  const visibleInvoices = isParent
    ? invoices.filter(
        (i) =>
          linkedIds.includes(i.studentId) ||
          students.some(
            (s) => s.id === i.studentId && s.parentUid === currentUser.uid
          )
      )
    : invoices;

  const visibleLedger = isParent
    ? studentLedger.filter(
        (l) =>
          linkedIds.includes(l.studentId) ||
          students.some(
            (s) => s.id === l.studentId && s.parentUid === currentUser.uid
          )
      )
    : studentLedger;

  const getPaidAmt = (inv: Invoice) =>
    inv.paidAmount ?? (inv.status === 'paid' ? inv.amount : 0);

  const invoiceCollected = visibleInvoices.reduce(
    (sum, i) => sum + getPaidAmt(i),
    0
  );
  const ledgerCollected = visibleLedger.reduce(
    (sum, l) => sum + Number(l.paidAmount || 0),
    0
  );
  const totalCollected = invoiceCollected + ledgerCollected;

  const invoicePending = visibleInvoices.reduce(
    (sum, i) => sum + Math.max(0, i.amount - getPaidAmt(i)),
    0
  );
  const ledgerPending = visibleLedger.reduce((sum, l) => {
    const extras = (l.extraItems || []).reduce((s, e) => s + Number(e.amount || 0), 0);
    const gross =
      Number(l.admissionFee || 0) +
      Number(l.transportFee || 0) +
      Number(l.daycareFee || 0) +
      Number(l.monthlyFee || 0) +
      Number(l.otherFee || 0) +
      extras +
      Number(l.lateFee || 0) -
      Number(l.discount || 0);
    return sum + Math.max(0, gross - Number(l.paidAmount || 0));
  }, 0);
  const totalPending = invoicePending + ledgerPending;
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netCashFlow = totalCollected - totalExpenses;

  const planTotalAmount = planItems.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  // Payment mode totals for Collection Register
  const paidInvoices = visibleInvoices.filter((i) => i.status === 'paid');
  const modeTotals = {
    UPI: paidInvoices.filter((i) => i.paymentMode === 'UPI').reduce((s, i) => s + i.amount, 0),
    Cash: paidInvoices.filter((i) => i.paymentMode === 'Cash').reduce((s, i) => s + i.amount, 0),
    Card: paidInvoices.filter((i) => i.paymentMode === 'Card').reduce((s, i) => s + i.amount, 0),
    Bank: paidInvoices.filter((i) => i.paymentMode === 'Bank Transfer').reduce((s, i) => s + i.amount, 0),
    Razorpay: paidInvoices.filter((i) => i.paymentMode === 'Razorpay').reduce((s, i) => s + i.amount, 0),
  };

  const collectStudent =
    students.find((s) => s.id === collectStudentId) ||
    students.find((s) => collectBatchId === 'all' || s.batchId === collectBatchId) ||
    students[0];
  const collectStudentBatch = batches.find(
    (b) => b.id === collectStudent?.batchId
  );
  const matchCollectFilters = (i: Invoice) => {
    if (collectMonth !== 'all') {
      const mName = new Date(i.dueDate).toLocaleDateString('en-IN', {
        month: 'long',
      });
      if (mName.toLowerCase() !== collectMonth.toLowerCase()) return false;
    }
    const rem = Math.max(0, i.amount - getPaidAmt(i));
    if (collectStatus === 'due') return rem > 0;
    if (collectStatus === 'paid') return rem === 0;
    if (collectStatus === 'overdue') return i.status === 'overdue' && rem > 0;
    return true;
  };

  const collectStudentInvoices = collectAllStudentsPending
    ? visibleInvoices.filter((i) => {
        if (collectBatchId !== 'all') {
          const bName = batches.find((b) => b.id === collectBatchId)?.name;
          if (bName && i.batchName !== bName) return false;
        }
        const rem = Math.max(0, i.amount - getPaidAmt(i));
        if (rem <= 0) return false;
        return matchCollectFilters(i);
      })
    : collectStudent
    ? visibleInvoices.filter(
        (i) => i.studentId === collectStudent.id && matchCollectFilters(i)
      )
    : [];
  const allStudentInvoices = collectStudent
    ? visibleInvoices.filter((i) => i.studentId === collectStudent.id)
    : [];
  const collectBilled = collectAllStudentsPending
    ? collectStudentInvoices.reduce((s, i) => s + i.amount, 0)
    : allStudentInvoices.reduce((s, i) => s + i.amount, 0);
  const collectPaid = collectAllStudentsPending
    ? collectStudentInvoices.reduce((s, i) => s + getPaidAmt(i), 0)
    : allStudentInvoices.reduce((s, i) => s + getPaidAmt(i), 0);
  const collectRemaining = collectBilled - collectPaid;

  const advTargetStudentId = advStudentId || collectStudent?.id || students[0]?.id || '';
  const ALL_MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const paidMonthsForAdvStudent = new Set(
    visibleInvoices
      .filter(
        (i) =>
          i.studentId === advTargetStudentId &&
          Math.max(0, i.amount - getPaidAmt(i)) === 0
      )
      .flatMap((i) => {
        const matched: string[] = [];
        const d = new Date(i.dueDate);
        if (!Number.isNaN(d.getTime()) && String(d.getFullYear()) === advYear) {
          matched.push(d.toLocaleDateString('en-IN', { month: 'long' }));
        }
        ALL_MONTHS.forEach((m) => {
          if (i.planTitle.toLowerCase().includes(`${m.toLowerCase()} ${advYear}`)) {
            matched.push(m);
          }
        });
        return matched;
      })
  );
  const availableAdvanceMonths = ALL_MONTHS.filter(
    (m) => !paidMonthsForAdvStudent.has(m)
  );

  useEffect(() => {
    if (
      availableAdvanceMonths.length > 0 &&
      !availableAdvanceMonths.includes(advMonth)
    ) {
      setAdvMonth(availableAdvanceMonths[0]);
    }
  }, [advTargetStudentId, advYear, availableAdvanceMonths, advMonth]);

  const lq = ledgerSearch.trim().toLowerCase();
  const studentLedgerRows = students
    .filter((s) => {
      if (isParent && !linkedIds.includes(s.id) && s.parentUid !== currentUser.uid) {
        return false;
      }
      const batchName = batches.find((b) => b.id === s.batchId)?.name || '';
      const matchBatch = ledgerBatch === 'all' || s.batchId === ledgerBatch;
      const matchSearch =
        !lq ||
        s.name.toLowerCase().includes(lq) ||
        (s.admissionNo || '').toLowerCase().includes(lq) ||
        batchName.toLowerCase().includes(lq);
      return matchBatch && matchSearch;
    })
    .map((s, idx) => {
      const stuInvs = visibleInvoices.filter((i) => i.studentId === s.id);
      const billed = stuInvs.reduce((sum, i) => sum + i.amount, 0);
      const paid = stuInvs
        .filter((i) => i.status === 'paid')
        .reduce((sum, i) => sum + i.amount, 0);
      const due = billed - paid;
      const lastPaid = stuInvs.find((i) => i.status === 'paid');
      const batchName = batches.find((b) => b.id === s.batchId)?.name || 'General';
      return {
        student: s,
        admNo: getAdmissionNo(s, idx),
        batchName,
        billed,
        paid,
        due,
        invoiceCount: stuInvs.length,
        lastPaid,
        invoices: stuInvs,
      };
    });

  const filteredCollectionRegister = paidInvoices.filter((inv) => {
    const matchMode = ledgerMode === 'all' || inv.paymentMode === ledgerMode;
    const matchBatch =
      ledgerBatch === 'all' ||
      inv.batchName === (batches.find((b) => b.id === ledgerBatch)?.name || '');
    const matchSearch =
      !lq ||
      inv.studentName.toLowerCase().includes(lq) ||
      (inv.receiptNo || '').toLowerCase().includes(lq) ||
      inv.planTitle.toLowerCase().includes(lq);
    return matchMode && matchBatch && matchSearch;
  });

  const handleExportCSV = () => {
    const rows = [
      ['Type', 'Title / Student', 'Category / Batch', 'Amount (INR)', 'Date', 'Status'],
      ...visibleInvoices.map((i) => [
        'Invoice',
        i.studentName,
        i.batchName,
        String(i.amount),
        i.paidAt || i.dueDate,
        i.status,
      ]),
      ...expenses.map((e) => [
        'Expense',
        e.title,
        e.category,
        String(-e.amount),
        e.date,
        'recorded',
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSchool.name.replace(/\s+/g, '_')}_finance.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expAmount) return;
    await addExpense({
      title: expTitle.trim(),
      category: expCategory,
      amount: Number(expAmount),
      date: expDate,
    });
    setExpTitle('');
    setExpAmount('');
    setShowExpenseForm(false);
  };

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedItems = planItems
      .filter((it) => it.label.trim() && Number(it.amount) >= 0)
      .map((it) => ({ label: it.label.trim(), amount: Number(it.amount) || 0 }));
    if (!planTitle.trim() || cleanedItems.length === 0) return;
    const total = cleanedItems.reduce((s, i) => s + i.amount, 0);
    await addFeePlan({
      title: planTitle.trim(),
      amount: total,
      frequency: planFreq,
      items: cleanedItems,
    });
    setPlanTitle('');
    setPlanItems([
      { label: 'Tuition Fee', amount: 10000 },
      { label: 'Activity & Craft Kit', amount: 1500 },
    ]);
    setShowPlanForm(false);
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === (invStudentId || students[0]?.id));
    const plan = feePlans.find((p) => p.id === (invPlanId || feePlans[0]?.id));
    if (!stu || !plan) return;
    const batch = batches.find((b) => b.id === stu.batchId);
    await createInvoice({
      studentId: stu.id,
      studentName: stu.name,
      batchName: batch?.name || 'General',
      planTitle: plan.title,
      ...(plan.items?.length ? { items: plan.items } : {}),
      amount: plan.amount,
      dueDate: invDueDate,
    });
    setShowInvoiceForm(false);
  };

  const handleBulkCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const bId = bulkBatchId || batches[0]?.id;
    const pId = bulkPlanId || feePlans[0]?.id;
    if (!bId || !pId) return;
    const count = await bulkCreateInvoices({
      batchId: bId,
      planId: pId,
      dueDate: bulkDueDate,
    });
    setStatusMsg(`Generated ${count} invoice(s) for batch.`);
    setShowBulkForm(false);
  };

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSchoolPaymentConfig(activeSchool.id, {
      razorpayEnabled: rpEnabled,
      razorpayKeyId: rpKeyId.trim(),
    });
    setStatusMsg(
      rpEnabled && rpKeyId.trim()
        ? 'Online payment gateway enabled for this school.'
        : 'Online payment gateway hidden for this school.'
    );
    setShowGatewayForm(false);
  };

  const handleRazorpayPay = async (inv: Invoice) => {
    const key = activeSchool.paymentConfig?.razorpayKeyId;
    if (!key) return;
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setStatusMsg('Could not load Razorpay Checkout. Check internet connection.');
      return;
    }
    const rzp = new window.Razorpay({
      key,
      amount: inv.amount * 100,
      currency: 'INR',
      name: activeSchool.name,
      description: `${inv.planTitle} — ${inv.studentName}`,
      handler: async (response: { razorpay_payment_id?: string }) => {
        await markInvoicePaid(
          inv.id,
          'Razorpay',
          response.razorpay_payment_id || 'rzp_live'
        );
        setStatusMsg(`Payment received for ${inv.studentName}!`);
      },
      prefill: {
        name: currentUser.name,
        email: currentUser.email,
      },
      theme: { color: '#f59e0b' },
    });
    rzp.open();
  };

  const receiptStudent = receiptInvoice
    ? students.find((s) => s.id === receiptInvoice.studentId)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Fees & Billing (INR ₹)
          </h2>
          <p className="text-xs text-slate-500">
            Multi-type fee plans, bulk batch invoicing, optional Razorpay
            gateway, and printable official receipts.
          </p>
        </div>
        {!isParent && (
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <>
                <button
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
                <button
                  onClick={() => setShowGatewayForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Settings className="h-4 w-4" />
                  Payment Gateway
                </button>
              </>
            )}
            <button
              onClick={() => setShowPlanForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              Fee Plan
            </button>
            <button
              onClick={() => setShowBulkForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <Layers className="h-4 w-4" />
              Bulk Batch Invoice
            </button>
            <button
              onClick={() => setShowInvoiceForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
            >
              <Plus className="h-4 w-4" />
              Single Invoice
            </button>
          </div>
        )}
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 print:hidden">
          {statusMsg}
        </div>
      )}

      {/* Summary Cards */}
      <div
        className={`grid grid-cols-1 ${
          isAdmin ? 'sm:grid-cols-4' : 'sm:grid-cols-2'
        } gap-4 print:hidden`}
      >
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4">
          <span className="text-xs font-medium text-slate-500">
            {isParent ? 'Total Paid' : 'Collected Revenue'}
          </span>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {formatINR(totalCollected)}
          </p>
        </div>
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4">
          <span className="text-xs font-medium text-slate-500">
            {isParent ? 'Pending Dues' : 'Outstanding Dues'}
          </span>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            {formatINR(totalPending)}
          </p>
        </div>
        {isAdmin && (
          <>
            <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4">
              <span className="text-xs font-medium text-slate-500">
                School Expenses
              </span>
              <p className="mt-1 text-2xl font-bold text-rose-600">
                {formatINR(totalExpenses)}
              </p>
            </div>
            <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4">
              <span className="text-xs font-medium text-slate-500">
                Net Cash Flow
              </span>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatINR(netCashFlow)}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Sub-Tabs: 12-Month Ledger | Collect Fee | Invoices | Complete Fee Ledger | Expense Ledger */}
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div className="flex flex-wrap rounded-full border border-slate-200 bg-white p-1">
          <button
            onClick={() => setFeeTab('yearly_ledger')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              feeTab === 'yearly_ledger'
                ? 'bg-[#00bbae] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            12-Month Ledger &amp; Profiles
          </button>
          {!isParent && (
            <button
              onClick={() => setFeeTab('collect')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                feeTab === 'collect'
                  ? 'bg-[#00bbae] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Collect Fee
            </button>
          )}
          <button
            onClick={() => setFeeTab('invoices')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              feeTab === 'invoices'
                ? 'bg-[#ff9b24] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Invoices ({visibleInvoices.length})
          </button>
          <button
            onClick={() => setFeeTab('ledger')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              feeTab === 'ledger'
                ? 'bg-[#ff9b24] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Complete Fee Ledger
          </button>
          {isAdmin && (
            <button
              onClick={() => setFeeTab('expenses')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                feeTab === 'expenses'
                  ? 'bg-[#ff9b24] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Expense Ledger ({expenses.length})
            </button>
          )}
        </div>
      </div>

      {feeTab === 'yearly_ledger' && <StudentLedgerPanel />}

      {/* Per-School Razorpay Gateway Config */}
      {showGatewayForm && isAdmin && (
        <form
          onSubmit={handleSaveGateway}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Optional Payment Gateway (Razorpay)
          </h3>
          <p className="text-xs text-slate-500">
            Enable this only for schools that want online fee payments. When
            disabled or left blank, the online payment button stays hidden.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={rpEnabled}
                onChange={(e) => setRpEnabled(e.target.checked)}
                className="rounded border-slate-300 text-amber-500"
              />
              Enable Online Fee Payment (Razorpay)
            </label>
            <input
              placeholder="Razorpay Key ID (e.g. rzp_test_...)"
              value={rpKeyId}
              onChange={(e) => setRpKeyId(e.target.value)}
              disabled={!rpEnabled}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowGatewayForm(false)}
              className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Gateway Settings
            </button>
          </div>
        </form>
      )}

      {/* Multi-Type Fee Plan Form */}
      {showPlanForm && !isParent && (
        <form
          onSubmit={handleAddPlan}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Create Multi-Type Fee Plan
            </h3>
            <span className="text-xs font-bold text-amber-700">
              Total: {formatINR(planTotalAmount)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Plan Title *
              </label>
              <input
                required
                placeholder="e.g. Prep Term 1 Package"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Billing Frequency
              </label>
              <select
                value={planFreq}
                onChange={(e) => setPlanFreq(e.target.value as FeeFrequency)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annual">Annual</option>
                <option value="one_time">One-Time</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Fee Types / Line Items
              </span>
              <button
                type="button"
                onClick={() =>
                  setPlanItems((prev) => [
                    ...prev,
                    { label: '', amount: 0, billingType: 'monthly' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Fee Type
              </button>
            </div>
            {planItems.map((item, idx) => (
              <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  required
                  placeholder="Fee Type (e.g. Tuition, Admission, Transport, Kit)"
                  value={item.label}
                  onChange={(e) =>
                    setPlanItems((prev) =>
                      prev.map((it, i) =>
                        i === idx ? { ...it, label: e.target.value } : it
                      )
                    )
                  }
                  className="flex-1 min-w-[160px] rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
                />
                <select
                  value={item.billingType || 'monthly'}
                  onChange={(e) =>
                    setPlanItems((prev) =>
                      prev.map((it, i) =>
                        i === idx
                          ? {
                              ...it,
                              billingType: e.target.value as
                                | 'one_time'
                                | 'monthly'
                                | 'quarterly',
                            }
                          : it
                      )
                    )
                  }
                  className="w-36 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <option value="one_time">One-Time</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                </select>
                <input
                  required
                  type="number"
                  placeholder="Amount (₹)"
                  value={item.amount || ''}
                  onChange={(e) =>
                    setPlanItems((prev) =>
                      prev.map((it, i) =>
                        i === idx
                          ? { ...it, amount: Number(e.target.value) || 0 }
                          : it
                      )
                    )
                  }
                  className="w-32 rounded-2xl border border-slate-200/90 px-3 py-2 text-xs"
                />
                {planItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPlanItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPlanForm(false)}
              className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Plan ({formatINR(planTotalAmount)})
            </button>
          </div>
        </form>
      )}

      {showBulkForm && !isParent && (
        <form
          onSubmit={handleBulkCreate}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Bulk Generate Invoices for Entire Batch
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={bulkBatchId || batches[0]?.id || ''}
              onChange={(e) => setBulkBatchId(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  Batch: {b.name} (
                  {students.filter((s) => s.batchId === b.id).length} students)
                </option>
              ))}
            </select>
            <select
              value={bulkPlanId || feePlans[0]?.id || ''}
              onChange={(e) => setBulkPlanId(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              {feePlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({formatINR(p.amount)})
                </option>
              ))}
            </select>
            <input
              type="date"
              value={bulkDueDate}
              onChange={(e) => setBulkDueDate(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBulkForm(false)}
              className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
            >
              Generate Batch Invoices
            </button>
          </div>
        </form>
      )}

      {showInvoiceForm && !isParent && (
        <form
          onSubmit={handleCreateInvoice}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Generate Single Invoice
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={invStudentId || students[0]?.id || ''}
              onChange={(e) => setInvStudentId(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              {students.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  {studentLabel(s, batches, idx)}
                </option>
              ))}
            </select>
            <select
              value={invPlanId || feePlans[0]?.id || ''}
              onChange={(e) => setInvPlanId(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              {feePlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({formatINR(p.amount)})
                </option>
              ))}
            </select>
            <input
              type="date"
              value={invDueDate}
              onChange={(e) => setInvDueDate(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowInvoiceForm(false)}
              className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
            >
              Create Invoice
            </button>
          </div>
        </form>
      )}

      {/* Collect Fee Counter (Student Select -> Complete Student Ledger & Remaining) */}
      {!isParent && feeTab === 'collect' && (
        <div className="space-y-5 print:hidden">
          <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  1. Filter by Class / Batch
                </label>
                <select
                  value={collectBatchId}
                  onChange={(e) => {
                    const bId = e.target.value;
                    setCollectBatchId(bId);
                    const first = students.find(
                      (s) => bId === 'all' || s.batchId === bId
                    );
                    if (first) setCollectStudentId(first.id);
                  }}
                  className="w-full rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All Classes</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  2. Select Student *
                </label>
                <select
                  value={collectStudent?.id || ''}
                  onChange={(e) => setCollectStudentId(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-sm font-medium"
                >
                  {students
                    .filter(
                      (s) =>
                        collectBatchId === 'all' || s.batchId === collectBatchId
                    )
                    .map((s, idx) => (
                      <option key={s.id} value={s.id}>
                        {studentLabel(s, batches, idx)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  3. Filter by Month
                </label>
                <select
                  value={collectMonth}
                  onChange={(e) => setCollectMonth(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-sm font-medium"
                >
                  <option value="all">All Months</option>
                  {[
                    'January',
                    'February',
                    'March',
                    'April',
                    'May',
                    'June',
                    'July',
                    'August',
                    'September',
                    'October',
                    'November',
                    'December',
                  ].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  4. Collection Payment Mode
                </label>
                <select
                  value={collectPayMode}
                  onChange={(e) =>
                    setCollectPayMode(
                      e.target.value as 'UPI' | 'Cash' | 'Card' | 'Bank Transfer'
                    )
                  }
                  className="w-full rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-sm font-medium"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>

            {/* Fee Status & All Pending Fees Filter Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Fee Status:
                </span>
                {(
                  [
                    ['all', 'All Fees'],
                    ['due', 'Pending / Due Only'],
                    ['overdue', 'Overdue Only'],
                    ['paid', 'Paid Only'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCollectStatus(val)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                      collectStatus === val
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !collectAllStudentsPending;
                  setCollectAllStudentsPending(next);
                  if (next) {
                    setCollectMonth('all');
                    setCollectStatus('due');
                  }
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                  collectAllStudentsPending
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                }`}
              >
                {collectAllStudentsPending
                  ? 'Showing All Pending Fees (Click for Single Student)'
                  : 'View All Pending Fees (All Students)'}
              </button>
            </div>

            {collectAllStudentsPending ? (
              <div className="rounded-2xl bg-gradient-to-r from-[#fff0f3] via-[#fff8e6] to-[#f8faff] border border-rose-200/80 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    All Pending Fees Across Students
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {collectStudentInvoices.length} unpaid / partial fee record(s)
                    {collectMonth !== 'all' ? ` in ${collectMonth}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Total Remaining Due</span>
                    <span className="text-lg font-extrabold text-rose-600">
                      {formatINR(collectRemaining)}
                    </span>
                  </div>
                </div>
              </div>
            ) : collectStudent ? (
              <div className="rounded-2xl bg-gradient-to-r from-[#fff6e5] via-[#f8faff] to-[#eefaf2] border border-amber-200/70 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {collectStudent.name}
                    </h3>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 border border-slate-200">
                      {getAdmissionNo(collectStudent)}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      {collectStudentBatch?.name || 'General'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Parent: {collectStudent.parentName} ({collectStudent.parentPhone})
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Total Billed</span>
                    <span className="text-base font-bold text-slate-900">
                      {formatINR(collectBilled)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Total Paid</span>
                    <span className="text-base font-bold text-emerald-700">
                      {formatINR(collectPaid)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Remaining Due</span>
                    <span className="text-base font-extrabold text-rose-600">
                      {formatINR(collectRemaining)}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Complete Ledger for Selected Student */}
          {(collectAllStudentsPending || collectStudent) && (
            <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {collectAllStudentsPending
                      ? 'All Pending Fees (All Students)'
                      : `Complete Fee Ledger — ${collectStudent.name}`}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {collectStudentInvoices.length} fee record(s)
                  </span>
                </div>
                <button
                  onClick={() => setShowAdvanceForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#ff9b24] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#ea8814]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Collect Advance Fee
                </button>
              </div>

              {showAdvanceForm && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const targetStuId =
                      advStudentId || collectStudent?.id || students[0]?.id;
                    const targetStu = students.find((s) => s.id === targetStuId);
                    const amt = Number(advAmount) || 0;
                    if (!targetStu || amt <= 0) return;
                    const fullTitle = `${advTitle.trim() || 'Advance Fee'} (${advMonth} ${advYear})`;
                    const created = await collectAdvanceFee({
                      studentId: targetStu.id,
                      title: fullTitle,
                      amount: amt,
                      paymentMode: collectPayMode,
                    });
                    setAdvAmount('');
                    setShowAdvanceForm(false);
                    if (created) {
                      setStatusMsg(
                        `Collected Advance Fee ${formatINR(amt)} for ${advMonth} ${advYear} (${collectPayMode}) from ${targetStu.name}`
                      );
                      setReceiptInvoice(created);
                    }
                  }}
                  className="p-4 bg-[#fff9e8] border-b border-amber-100 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                >
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Student *
                    </label>
                    <select
                      value={advStudentId || collectStudent?.id || students[0]?.id || ''}
                      onChange={(e) => {
                        const sid = e.target.value;
                        setAdvStudentId(sid);
                        const stu = students.find((s) => s.id === sid);
                        const plan = feePlans.find((p) => p.id === stu?.feePlanId);
                        if (plan) {
                          setAdvAmount(String(plan.amount));
                        }
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
                    >
                      {students.map((s, idx) => (
                        <option key={s.id} value={s.id}>
                          {studentLabel(s, batches, idx)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Month *
                      </label>
                      <select
                        value={advMonth}
                        onChange={(e) => setAdvMonth(e.target.value)}
                        disabled={availableAdvanceMonths.length === 0}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-2 py-1.5 text-xs disabled:bg-slate-100"
                      >
                        {availableAdvanceMonths.length === 0 ? (
                          <option value="">All Paid</option>
                        ) : (
                          availableAdvanceMonths.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Year
                      </label>
                      <select
                        value={advYear}
                        onChange={(e) => setAdvYear(e.target.value)}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="2026">2026</option>
                        <option value="2027">2027</option>
                        <option value="2028">2028</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Fee Description
                    </label>
                    <input
                      required
                      value={advTitle}
                      onChange={(e) => setAdvTitle(e.target.value)}
                      placeholder="e.g. Advance Monthly Tuition"
                      className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Advance Amount (₹) *
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={advAmount}
                      onChange={(e) => setAdvAmount(e.target.value)}
                      placeholder="e.g. 5000"
                      className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={availableAdvanceMonths.length === 0}
                      className="flex-1 rounded-full bg-[#00bbae] px-3 py-2 text-xs font-bold text-white hover:bg-[#009f94] disabled:opacity-50"
                    >
                      Collect &amp; Receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAdvanceForm(false)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Month / Due Date</th>
                      <th className="px-4 py-3 font-semibold">Class</th>
                      <th className="px-4 py-3 font-semibold">Fee Plan & Types</th>
                      <th className="px-4 py-3 font-semibold">Billed</th>
                      <th className="px-4 py-3 font-semibold">Paid</th>
                      <th className="px-4 py-3 font-semibold">Remaining</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Collect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {collectStudentInvoices.map((inv) => {
                      const paidAmt = getPaidAmt(inv);
                      const remAmt = Math.max(0, inv.amount - paidAmt);
                      const isPaid = remAmt === 0;
                      const inputVal =
                        partialAmounts[inv.id] ?? String(remAmt);
                      const monthLabel = new Date(inv.dueDate).toLocaleDateString(
                        'en-IN',
                        { month: 'long', year: 'numeric' }
                      );
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">
                              {collectAllStudentsPending
                                ? `${inv.studentName} • ${monthLabel}`
                                : monthLabel}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Due {formatDate(inv.dueDate)}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {inv.batchName}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">
                              {inv.planTitle}
                            </p>
                            {inv.items && inv.items.length > 0 && (
                              <p className="text-[10px] text-slate-500">
                                {inv.items
                                  .map((it) => `${it.label}: ${formatINR(it.amount)}`)
                                  .join(' • ')}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {formatINR(inv.amount)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-emerald-700">
                            {formatINR(paidAmt)}
                          </td>
                          <td className="px-4 py-3 font-bold text-rose-600">
                            {formatINR(remAmt)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                                isPaid
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : inv.status === 'partial'
                                  ? 'bg-sky-100 text-sky-700'
                                  : inv.status === 'overdue'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {isPaid ? (
                              <button
                                onClick={() => setReceiptInvoice(inv)}
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Receipt
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={1}
                                  max={remAmt}
                                  value={inputVal}
                                  onChange={(e) =>
                                    setPartialAmounts((prev) => ({
                                      ...prev,
                                      [inv.id]: e.target.value,
                                    }))
                                  }
                                  className="w-20 rounded-xl border border-slate-200 px-2 py-1 text-xs font-semibold text-right"
                                  aria-label="Amount to collect"
                                />
                                <button
                                  onClick={async () => {
                                    const amt = Math.min(
                                      remAmt,
                                      Math.max(0, Number(inputVal) || 0)
                                    );
                                    if (amt <= 0) return;
                                    await collectFeePayment(
                                      inv.id,
                                      amt,
                                      collectPayMode
                                    );
                                    setPartialAmounts((prev) => {
                                      const next = { ...prev };
                                      delete next[inv.id];
                                      return next;
                                    });
                                    setStatusMsg(
                                      `Collected ${formatINR(amt)} (${collectPayMode}) from ${collectStudent.name}`
                                    );
                                  }}
                                  className="rounded-full bg-[#00bbae] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#009f94]"
                                >
                                  Collect
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {collectStudentInvoices.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          {collectAllStudentsPending
                            ? 'No pending fees match the current Class/Month filter.'
                            : `No fee invoices match for ${collectStudent.name}.`}{' '}
                          {(collectMonth !== 'all' || collectStatus !== 'all') && (
                            <button
                              type="button"
                              onClick={() => {
                                setCollectMonth('all');
                                setCollectStatus('all');
                              }}
                              className="text-amber-600 font-semibold underline ml-1"
                            >
                              Show All Months &amp; Statuses
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Invoices List */}
      {feeTab === 'invoices' && (
      <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs overflow-hidden print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Fee Plan</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Due Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {inv.studentName}
                    </p>
                    <p className="text-[11px] text-slate-500">{inv.batchName}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <p>{inv.planTitle}</p>
                    {inv.items && inv.items.length > 0 && (
                      <p className="text-[10px] text-slate-400">
                        {inv.items.map((it) => it.label).join(' + ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {formatINR(inv.amount)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {formatDate(inv.dueDate)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        inv.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : inv.status === 'overdue'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {inv.status === 'paid' ? (
                      <button
                        onClick={() => setReceiptInvoice(inv)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Receipt
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-2">
                        {razorpayActive && (
                          <button
                            onClick={() => handleRazorpayPay(inv)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Pay Online
                          </button>
                        )}
                        {!isParent ? (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                markInvoicePaid(
                                  inv.id,
                                  e.target.value as
                                    | 'UPI'
                                    | 'Cash'
                                    | 'Card'
                                    | 'Bank Transfer'
                                );
                              }
                            }}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                          >
                            <option value="" disabled>
                              Record Payment...
                            </option>
                            <option value="UPI">Mark Paid (UPI)</option>
                            <option value="Cash">Mark Paid (Cash)</option>
                            <option value="Card">Mark Paid (Card)</option>
                            <option value="Bank Transfer">Mark Paid (Bank)</option>
                          </select>
                        ) : !razorpayActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                            <CreditCard className="h-3.5 w-3.5" />
                            Pay at School
                          </span>
                        ) : null}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Complete Fee Ledger Tab */}
      {feeTab === 'ledger' && (
        <div className="space-y-6 print:hidden">
          {/* Payment Mode Tally Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              ['UPI', modeTotals.UPI, 'bg-[#eefaf2] border-[#ccebd7] text-emerald-800'],
              ['Cash', modeTotals.Cash, 'bg-[#fff9e8] border-[#f9e1a8] text-amber-800'],
              ['Card', modeTotals.Card, 'bg-[#eef6ff] border-[#cde0fa] text-sky-800'],
              ['Bank', modeTotals.Bank, 'bg-[#f5f0ff] border-[#dcd0f7] text-violet-800'],
              ['Razorpay', modeTotals.Razorpay, 'bg-[#fff0f3] border-[#ffd0da] text-rose-800'],
            ].map(([label, amt, cls]) => (
              <div key={String(label)} className={`rounded-2xl border p-3 ${cls}`}>
                <span className="text-[11px] font-semibold uppercase opacity-80">
                  {label}
                </span>
                <p className="text-base font-extrabold mt-0.5">
                  {formatINR(Number(amt))}
                </p>
              </div>
            ))}
          </div>

          {/* Ledger Filters */}
          <div className="rounded-3xl bg-white/95 border border-amber-100/90 p-3.5 flex flex-wrap items-center gap-3">
            <input
              placeholder="Search student, Admission No., or Receipt No..."
              value={ledgerSearch}
              onChange={(e) => setLedgerSearch(e.target.value)}
              className="flex-1 min-w-[200px] rounded-2xl border border-slate-200 px-3 py-1.5 text-xs"
            />
            {!isParent && (
              <select
                value={ledgerBatch}
                onChange={(e) => setLedgerBatch(e.target.value)}
                className="rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
              >
                <option value="all">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <select
              value={ledgerMode}
              onChange={(e) => setLedgerMode(e.target.value)}
              className="rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
            >
              <option value="all">All Payment Modes</option>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Razorpay">Razorpay</option>
            </select>
          </div>

          {/* Student-Wise Fee Ledger */}
          <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Student-Wise Fee Ledger
              </h3>
              <span className="text-xs text-slate-500">
                {studentLedgerRows.length} students
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Class</th>
                    <th className="px-4 py-3 font-semibold">Total Billed</th>
                    <th className="px-4 py-3 font-semibold">Total Paid</th>
                    <th className="px-4 py-3 font-semibold">Balance Due</th>
                    <th className="px-4 py-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentLedgerRows.map((row) => (
                    <React.Fragment key={row.student.id}>
                      <tr className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-slate-900">
                            {row.student.name}
                          </span>{' '}
                          <span className="font-mono text-[10px] text-slate-500">
                            ({row.admNo})
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{row.batchName}</td>
                        <td className="px-4 py-3 font-medium">{formatINR(row.billed)}</td>
                        <td className="px-4 py-3 font-semibold text-emerald-700">
                          {formatINR(row.paid)}
                        </td>
                        <td className="px-4 py-3 font-bold text-amber-700">
                          {formatINR(row.due)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() =>
                              setLedgerStudentId(
                                ledgerStudentId === row.student.id
                                  ? null
                                  : row.student.id
                              )
                            }
                            className="rounded-full border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {ledgerStudentId === row.student.id
                              ? 'Hide'
                              : `Ledger (${row.invoiceCount})`}
                          </button>
                        </td>
                      </tr>
                      {ledgerStudentId === row.student.id && (
                        <tr>
                          <td colSpan={6} className="bg-[#f8faff] px-5 py-3">
                            <div className="space-y-1.5">
                              {row.invoices.map((inv) => (
                                <div
                                  key={inv.id}
                                  className="flex items-center justify-between rounded-xl bg-white border border-slate-200/70 px-3 py-2 text-xs"
                                >
                                  <span>
                                    <span className="font-semibold">{inv.planTitle}</span>
                                    {inv.receiptNo ? ` • ${inv.receiptNo}` : ''}
                                    {inv.paymentMode ? ` • ${inv.paymentMode}` : ''}
                                  </span>
                                  <span className="flex items-center gap-3">
                                    <span className="font-bold">{formatINR(inv.amount)}</span>
                                    <span className="uppercase text-[10px] font-semibold">
                                      {inv.status}
                                    </span>
                                    {inv.status === 'paid' && (
                                      <button
                                        onClick={() => setReceiptInvoice(inv)}
                                        className="text-amber-700 font-semibold underline"
                                      >
                                        Receipt
                                      </button>
                                    )}
                                  </span>
                                </div>
                              ))}
                              {row.invoices.length === 0 && (
                                <p className="text-xs text-slate-400">No invoices for this student.</p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Chronological Fee Collection Register */}
          <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Fee Collection Register (Receipts)
              </h3>
              <span className="text-xs font-bold text-emerald-700">
                {filteredCollectionRegister.length} receipts •{' '}
                {formatINR(
                  filteredCollectionRegister.reduce((s, i) => s + i.amount, 0)
                )}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Paid Date</th>
                    <th className="px-4 py-3 font-semibold">Receipt No</th>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Fee Plan</th>
                    <th className="px-4 py-3 font-semibold">Mode</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCollectionRegister.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-slate-600">
                        {formatDate(inv.paidAt || '')}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                        {inv.receiptNo || '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {inv.studentName} ({inv.batchName})
                      </td>
                      <td className="px-4 py-3 text-slate-700">{inv.planTitle}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {inv.paymentMode || 'UPI'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">
                        {formatINR(inv.amount)}
                      </td>
                    </tr>
                  ))}
                  {filteredCollectionRegister.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                        No fee collections match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Expense Ledger (Admin Only) */}
      {isAdmin && feeTab === 'expenses' && (
        <div className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                School Expense Ledger
              </h3>
              <p className="text-xs text-slate-500">
                Track rent, teacher salaries, toys/supplies, and utilities.
              </p>
            </div>
            <button
              onClick={() => setShowExpenseForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-2xl border border-slate-200/90 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Expense
            </button>
          </div>

          {showExpenseForm && (
            <form
              onSubmit={handleAddExpense}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 rounded-xl p-3"
            >
              <input
                required
                placeholder="Expense Title"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs"
              />
              <select
                value={expCategory}
                onChange={(e) =>
                  setExpCategory(e.target.value as ExpenseCategory)
                }
                className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs"
              >
                <option value="Supplies">Supplies</option>
                <option value="Rent">Rent</option>
                <option value="Salaries">Salaries</option>
                <option value="Utilities">Utilities</option>
                <option value="Events">Events</option>
                <option value="Other">Other</option>
              </select>
              <input
                required
                type="number"
                placeholder="Amount (₹)"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className="rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="flex-1 rounded-2xl border border-slate-200/90 bg-white px-2 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#ff9b24] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Add
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between rounded-2xl bg-[#f8faff] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {exp.title}
                  </span>{' '}
                  <span className="text-slate-500">
                    • {exp.category} • {formatDate(exp.date)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-rose-600">
                    -{formatINR(exp.amount)}
                  </span>
                  <button
                    onClick={() => deleteExpense(exp.id)}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {expenses.length === 0 && (
              <p className="text-xs text-slate-400">
                No expenses logged yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Premium Printable Official Fee Receipt Modal */}
      {receiptInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-transparent print:p-0">
          <div className="print-container w-full max-w-2xl rounded-3xl bg-white border-2 border-amber-200 overflow-hidden shadow-2xl print:rounded-none">
            {/* Branded School Receipt Header */}
            <div className="bg-gradient-to-r from-[#fff3dc] via-[#ffecd2] to-[#e6f9f6] border-b-2 border-amber-200 px-6 py-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff9b24] text-white shadow-sm">
                  <Baby className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight text-slate-900">
                    {activeSchool.name}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-600">
                    {activeSchool.tagline}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {activeSchool.address} • {activeSchool.phone}
                  </p>
                </div>
              </div>
              <div className="text-right space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold uppercase text-white shadow-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  PAID
                </span>
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-800">
                  Official Fee Receipt
                </p>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Official Fee Receipt
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {receiptInvoice.receiptNo || 'RCP-2026'}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-slate-500">Paid Date</p>
                  <p className="font-semibold text-slate-900">
                    {formatDate(receiptInvoice.paidAt || '')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 rounded-2xl p-4">
                <div>
                  <span className="text-slate-500 block">Student</span>
                  <span className="font-bold text-slate-900">
                    {receiptInvoice.studentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Admission No.</span>
                  <span className="font-mono font-bold text-slate-900">
                    {receiptStudent ? getAdmissionNo(receiptStudent) : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Class</span>
                  <span className="font-bold text-slate-900">
                    {receiptInvoice.batchName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Payment Mode</span>
                  <span className="font-bold text-slate-900">
                    {receiptInvoice.paymentMode || 'UPI'}
                  </span>
                </div>
              </div>

              {/* Itemized Fee Table */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Fee Description</th>
                      <th className="px-4 py-2.5 font-semibold text-right">
                        Amount (₹)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {receiptInvoice.items && receiptInvoice.items.length > 0 ? (
                      receiptInvoice.items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 text-slate-800">{it.label}</td>
                          <td className="px-4 py-2.5 text-right font-medium text-slate-900">
                            {formatINR(it.amount)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="px-4 py-2.5 text-slate-800">
                          {receiptInvoice.planTitle}
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium text-slate-900">
                          {formatINR(receiptInvoice.amount)}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-emerald-50/70 font-bold text-sm">
                      <td className="px-4 py-3 text-slate-900">Total Paid</td>
                      <td className="px-4 py-3 text-right text-emerald-700">
                        {formatINR(receiptInvoice.amount)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {receiptInvoice.paymentRef && (
                <p className="text-[11px] text-slate-500">
                  Transaction Reference:{' '}
                  <span className="font-mono text-slate-800">
                    {receiptInvoice.paymentRef}
                  </span>
                </p>
              )}

              {/* Branded Receipt Footer */}
              <div className="mt-6 rounded-2xl bg-[#f8faff] border border-slate-200/80 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs">
                  <div className="space-y-1 text-slate-500 max-w-xs">
                    <p className="font-semibold text-slate-700">
                      Thank you for your payment!
                    </p>
                    <p className="text-[11px] leading-relaxed">
                      Fees once paid are non-refundable. This is a
                      computer-generated official receipt from{' '}
                      <span className="font-semibold text-slate-700">
                        {activeSchool.name}
                      </span>
                      .
                    </p>
                    {activeSchool.customDomain && (
                      <p className="text-[11px] text-amber-700 font-medium">
                        {activeSchool.customDomain} • {activeSchool.phone}
                      </p>
                    )}
                  </div>

                  <div className="flex items-end gap-6 text-center shrink-0">
                    <div>
                      <div className="h-8" />
                      <div className="border-t border-slate-300 pt-1 px-3 text-[11px] font-semibold text-slate-600">
                        Cashier / Receiver
                      </div>
                    </div>
                    <div>
                      <div className="h-8" />
                      <div className="border-t border-slate-300 pt-1 px-3 text-[11px] font-semibold text-slate-700">
                        Authorized Signatory
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 print:hidden">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
                <button
                  onClick={() => setReceiptInvoice(null)}
                  className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="h-2 bg-gradient-to-r from-[#ff9b24] via-amber-400 to-[#00bbae]" />
          </div>
        </div>
      )}
    </div>
  );
}
