import {
  AppModuleKey,
  FeePlan,
  ModulePermission,
  RoleDefinition,
  SchoolEvent,
  Student,
  StudentLedgerMonth,
  UserRole,
} from '@/types/saas';

export const ALL_MODULES: { key: AppModuleKey; label: string }[] = [
  { key: 'overview', label: 'Overview Dashboard' },
  { key: 'enquiries', label: 'Enquiries CRM' },
  { key: 'students', label: 'Admissions & Students' },
  { key: 'attendance', label: 'Attendance & Pickup' },
  { key: 'visitors', label: 'Visitor & Gate Desk' },
  { key: 'diary', label: 'Daily Diary' },
  { key: 'milestones', label: 'Reports & Certificates' },
  { key: 'fees', label: 'Fees & 12-Month Ledger' },
  { key: 'inventory', label: 'Store & Inventory' },
  { key: 'notices', label: 'Notices & Gallery' },
  { key: 'messages', label: 'Chat & Exam Calendar' },
  { key: 'website', label: 'School Website' },
  { key: 'users', label: 'Staff, Roles & Permissions' },
];

const FULL: ModulePermission = { view: true, add: true, edit: true, delete: true };
const VIEW_ADD_EDIT: ModulePermission = { view: true, add: true, edit: true, delete: false };
const VIEW_ADD: ModulePermission = { view: true, add: true, edit: false, delete: false };
const VIEW_ONLY: ModulePermission = { view: true, add: false, edit: false, delete: false };
const NONE: ModulePermission = { view: false, add: false, edit: false, delete: false };

function emptyPerms(base: ModulePermission = NONE): Record<AppModuleKey, ModulePermission> {
  return {
    overview: { ...base },
    schools: { ...base },
    enquiries: { ...base },
    students: { ...base },
    attendance: { ...base },
    visitors: { ...base },
    diary: { ...base },
    milestones: { ...base },
    fees: { ...base },
    inventory: { ...base },
    notices: { ...base },
    messages: { ...base },
    website: { ...base },
    users: { ...base },
  };
}

export function getDefaultRoleTemplates(schoolId: string): RoleDefinition[] {
  const adminPerms = emptyPerms(FULL);
  adminPerms.schools = { ...NONE };

  const teacherPerms = emptyPerms(NONE);
  teacherPerms.overview = { ...VIEW_ONLY };
  teacherPerms.enquiries = { ...VIEW_ADD };
  teacherPerms.students = { ...VIEW_ONLY };
  teacherPerms.attendance = { ...VIEW_ADD_EDIT };
  teacherPerms.visitors = { ...VIEW_ONLY };
  teacherPerms.diary = { ...VIEW_ADD_EDIT };
  teacherPerms.milestones = { ...VIEW_ADD_EDIT };
  teacherPerms.notices = { ...VIEW_ADD_EDIT };
  teacherPerms.messages = { ...VIEW_ADD_EDIT };

  const accountantPerms = emptyPerms(NONE);
  accountantPerms.overview = { ...VIEW_ONLY };
  accountantPerms.students = { ...VIEW_ONLY };
  accountantPerms.fees = { ...VIEW_ADD_EDIT };
  accountantPerms.inventory = { ...VIEW_ADD_EDIT };
  accountantPerms.notices = { ...VIEW_ONLY };

  const receptionistPerms = emptyPerms(NONE);
  receptionistPerms.overview = { ...VIEW_ONLY };
  receptionistPerms.enquiries = { ...VIEW_ADD_EDIT };
  receptionistPerms.students = { ...VIEW_ADD_EDIT };
  receptionistPerms.visitors = { ...VIEW_ADD_EDIT };
  receptionistPerms.attendance = { ...VIEW_ONLY };
  receptionistPerms.notices = { ...VIEW_ONLY };
  receptionistPerms.messages = { ...VIEW_ADD };

  const gatekeeperPerms = emptyPerms(NONE);
  gatekeeperPerms.visitors = { ...VIEW_ADD_EDIT };
  gatekeeperPerms.attendance = { ...VIEW_ONLY };

  const parentPerms = emptyPerms(NONE);
  parentPerms.overview = { ...VIEW_ONLY };
  parentPerms.students = { ...VIEW_ONLY };
  parentPerms.attendance = { ...VIEW_ADD };
  parentPerms.diary = { ...VIEW_ONLY };
  parentPerms.milestones = { ...VIEW_ONLY };
  parentPerms.fees = { ...VIEW_ONLY };
  parentPerms.notices = { ...VIEW_ONLY };
  parentPerms.messages = { ...VIEW_ADD };

  return [
    {
      id: 'role_school_admin',
      schoolId,
      name: 'School Admin',
      description: 'Full access to all school modules, staff, and settings.',
      isSystem: true,
      permissions: adminPerms,
    },
    {
      id: 'role_teacher',
      schoolId,
      name: 'Teacher',
      description: 'Attendance, Daily Diary, Reports, Gallery, and Parent Chat.',
      isSystem: true,
      permissions: teacherPerms,
    },
    {
      id: 'role_accountant',
      schoolId,
      name: 'Accountant / Fee Clerk',
      description: '12-Month Fee Ledger, Fee Profiles, Receipts, and Store Inventory.',
      isSystem: true,
      permissions: accountantPerms,
    },
    {
      id: 'role_receptionist',
      schoolId,
      name: 'Receptionist / Front Desk',
      description: 'Enquiries CRM, 5-Step Admissions, and Visitor Gate Pass.',
      isSystem: true,
      permissions: receptionistPerms,
    },
    {
      id: 'role_gatekeeper',
      schoolId,
      name: 'Gatekeeper / Security',
      description: 'Focused Gate Desk: 4-Digit Pickup PIN verification and Visitor log.',
      isSystem: true,
      permissions: gatekeeperPerms,
    },
    {
      id: 'role_parent',
      schoolId,
      name: 'Parent',
      description: 'Child 360°, Attendance, Pickup PIN, Diary, Fees, Gallery, and Chat.',
      isSystem: true,
      permissions: parentPerms,
    },
  ];
}

export function resolveModulePermission(
  role: UserRole,
  customRoleId: string | undefined,
  roles: RoleDefinition[],
  moduleKey: AppModuleKey
): ModulePermission {
  if (role === 'super_admin') return { ...FULL };
  const matched =
    (customRoleId && roles.find((r) => r.id === customRoleId)) ||
    roles.find((r) => r.id === `role_${role}`) ||
    getDefaultRoleTemplates('default').find((r) => r.id === `role_${role}`);

  if (matched?.permissions?.[moduleKey]) {
    return matched.permissions[moduleKey];
  }
  if (role === 'school_admin') return { ...FULL };
  return { ...NONE };
}

export function getAcademicYearMonths(session = '2026-2027'): {
  monthKey: string;
  monthLabel: string;
  dueDate: string;
}[] {
  const startYear = Number(session.split('-')[0]) || 2026;
  const list: { monthKey: string; monthLabel: string; dueDate: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const mZero = (3 + i) % 12; // Apr = 3 ... Mar = 2
    const y = mZero >= 3 ? startYear : startYear + 1;
    const mm = String(mZero + 1).padStart(2, '0');
    const monthKey = `${y}-${mm}`;
    const d = new Date(y, mZero, 5);
    const monthLabel = d.toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
    list.push({ monthKey, monthLabel, dueDate: `${monthKey}-05` });
  }
  return list;
}

export function build12MonthLedgerForStudent(params: {
  schoolId: string;
  student: Student;
  batchName: string;
  plan: FeePlan;
  session?: string;
  startFromDate?: string;
  paidTillDate?: number;
  prevSessionDues?: number;
}): StudentLedgerMonth[] {
  const {
    schoolId,
    student,
    batchName,
    plan,
    session = plan.session || '2026-2027',
    startFromDate,
    paidTillDate = 0,
    prevSessionDues = 0,
  } = params;
  const items =
    plan.items && plan.items.length > 0
      ? plan.items
      : [{ label: plan.title, amount: plan.amount, billingType: 'monthly' as const }];

  const oneTimeTotal = items
    .filter((it) => it.billingType === 'one_time')
    .reduce((s, it) => s + Number(it.amount || 0), 0);
  const quarterlyItems = items.filter((it) => it.billingType === 'quarterly');
  const monthlyTotal = items
    .filter((it) => it.billingType !== 'one_time' && it.billingType !== 'quarterly')
    .reduce((s, it) => s + Number(it.amount || 0), 0);

  let months = getAcademicYearMonths(session);
  if (startFromDate && /^\d{4}-\d{2}/.test(startFromDate)) {
    const startKey = startFromDate.slice(0, 7);
    const filtered = months.filter((m) => m.monthKey >= startKey);
    if (filtered.length > 0) months = filtered;
  }

  let remainingOpeningPaid = Math.max(0, Number(paidTillDate || 0));
  const today = new Date().toISOString().slice(0, 10);

  return months.map((m, idx) => {
    const adm = idx === 0 ? oneTimeTotal : 0;
    const trp = student.transportOpted ? 1200 : 0;
    const dayc = student.daycareOpted ? 1500 : 0;
    const extraItems: StudentLedgerMonth['extraItems'] = [];
    if (idx === 0 && prevSessionDues > 0) {
      extraItems.push({
        id: `prev_${session}`,
        label: 'Previous Session Dues Carried Forward',
        category: 'other',
        amount: prevSessionDues,
        addedAt: today,
      });
    }
    if (idx % 3 === 0 && quarterlyItems.length > 0) {
      quarterlyItems.forEach((qi, qIdx) => {
        if (Number(qi.amount || 0) > 0) {
          extraItems.push({
            id: `qtr_${m.monthKey}_${qIdx}`,
            label: `${qi.label} (Quarterly)`,
            category: 'other',
            amount: Number(qi.amount || 0),
            addedAt: today,
          });
        }
      });
    }
    const extrasSum = extraItems.reduce((s, e) => s + e.amount, 0);
    const monthTotal = adm + trp + dayc + monthlyTotal + extrasSum;

    let paidAmount = 0;
    const payments: StudentLedgerMonth['payments'] = [];
    if (remainingOpeningPaid > 0) {
      const alloc =
        idx === months.length - 1
          ? remainingOpeningPaid
          : Math.min(remainingOpeningPaid, monthTotal);
      if (alloc > 0) {
        paidAmount = alloc;
        remainingOpeningPaid -= alloc;
        payments.push({
          amount: alloc,
          date: today,
          mode: 'Cash',
          receiptNo: 'OPENING-IMPORT',
        });
      }
    }

    const status: StudentLedgerMonth['status'] =
      paidAmount >= monthTotal ? 'paid' : paidAmount > 0 ? 'partial' : 'pending';

    return {
      id: `${student.id}_${m.monthKey}`,
      schoolId,
      studentId: student.id,
      studentName: student.name,
      batchName,
      session,
      monthKey: m.monthKey,
      monthLabel: m.monthLabel,
      dueDate: m.dueDate,
      admissionFee: adm,
      transportFee: trp,
      daycareFee: dayc,
      monthlyFee: monthlyTotal,
      otherFee: 0,
      extraItems,
      lateFee: 0,
      discount: 0,
      paidAmount,
      payments,
      status,
      ...(payments.length > 0
        ? { receiptNo: 'OPENING-IMPORT', paidAt: today, paymentMode: 'Cash' as const }
        : {}),
    };
  });
}

export interface ComputedLedgerRow extends StudentLedgerMonth {
  prevDues: number;
  extrasTotal: number;
  currentMonthCharges: number;
  totalPayable: number;
  remainingBalance: number;
}

export function computeLedgerWithCarryForward(
  rows: StudentLedgerMonth[]
): ComputedLedgerRow[] {
  const sorted = rows.slice().sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  let runningPrevDues = 0;
  return sorted.map((r) => {
    const extrasTotal = (r.extraItems || []).reduce((s, e) => s + Number(e.amount || 0), 0);
    const currentMonthCharges =
      Number(r.admissionFee || 0) +
      Number(r.transportFee || 0) +
      Number(r.daycareFee || 0) +
      Number(r.monthlyFee || 0) +
      Number(r.otherFee || 0) +
      extrasTotal +
      Number(r.lateFee || 0) -
      Number(r.discount || 0);

    const prevDues = Math.max(0, runningPrevDues);
    const totalPayable = Math.max(0, prevDues + currentMonthCharges);
    const paid = Number(r.paidAmount || 0);
    const remainingBalance = Math.max(0, totalPayable - paid);
    // Carry forward unpaid current-month charges minus any excess paid above prevDues
    runningPrevDues = remainingBalance;

    return {
      ...r,
      prevDues,
      extrasTotal,
      currentMonthCharges,
      totalPayable,
      remainingBalance,
    };
  });
}

export function formatDobPassword(dob: string): string {
  // Converts YYYY-MM-DD -> DDMMYYYY (8 chars)
  const parts = dob.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2].padStart(2, '0')}${parts[1].padStart(2, '0')}${parts[0]}`;
  }
  const digits = dob.replace(/\D/g, '');
  return digits.length >= 6 ? digits.slice(0, 8) : '12345678';
}

export function normalizeLoginIdentifier(input: string): string {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');
  // If user entered a 10-digit Indian mobile number, map to parent synthetic email
  if (!trimmed.includes('@') && digits.length === 10) {
    return `${digits}@parent.srcpreschool.in`;
  }
  return trimmed.toLowerCase();
}

export function countSchoolLeaveDays(
  fromDate: string,
  toDate: string,
  events: SchoolEvent[]
): {
  schoolDays: number;
  sundaysExcluded: number;
  holidaysExcluded: number;
  holidayNames: string[];
} {
  if (!fromDate) {
    return { schoolDays: 0, sundaysExcluded: 0, holidaysExcluded: 0, holidayNames: [] };
  }
  const endStr = toDate && toDate >= fromDate ? toDate : fromDate;
  const holidayEvents = events.filter((e) => e.type === 'holiday');

  let cur = new Date(`${fromDate}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  let schoolDays = 0;
  let sundaysExcluded = 0;
  let holidaysExcluded = 0;
  const holidaySet = new Set<string>();

  for (let guard = 0; guard < 180 && cur <= end; guard++) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const isSunday = cur.getDay() === 0;
    const matchedHoliday = holidayEvents.find(
      (ev) => iso >= ev.date && iso <= (ev.endDate || ev.date)
    );

    if (isSunday) {
      sundaysExcluded++;
    } else if (matchedHoliday) {
      holidaysExcluded++;
      holidaySet.add(matchedHoliday.title);
    } else {
      schoolDays++;
    }
    cur.setDate(cur.getDate() + 1);
  }

  return {
    schoolDays,
    sundaysExcluded,
    holidaysExcluded,
    holidayNames: Array.from(holidaySet),
  };
}
