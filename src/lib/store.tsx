'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  collection,
  doc,
  documentId,
  getDoc,
  onSnapshot,
  query,
  setDoc as rawSetDoc,
  updateDoc as rawUpdateDoc,
  deleteDoc,
  where,
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  auth,
  createSecondaryAuthUser,
  db,
  isFirebaseConfigured,
} from './firebase/config';
import {
  DEMO_ATTENDANCE,
  DEMO_BATCHES,
  DEMO_DAILY_LOGS,
  DEMO_ENQUIRIES,
  DEMO_FEE_PLANS,
  DEMO_INVOICES,
  DEMO_NOTICES,
  DEMO_SCHOOLS,
  DEMO_STUDENTS,
  DEMO_USERS,
} from './demo-data';
import { generateId } from './format';
import {
  AppModuleKey,
  AppNotification,
  AppUser,
  AttendanceRecord,
  Batch,
  Certificate,
  DailyAttendance,
  DailyLog,
  DailyStaffAttendance,
  Enquiry,
  EnquiryStage,
  Expense,
  FeePlan,
  GalleryItem,
  InventoryIssue,
  InventoryItem,
  Invoice,
  LeaveRequest,
  LedgerExtraItem,
  MessageItem,
  MilestoneAssessment,
  ModulePermission,
  Notice,
  PickupPass,
  RoleDefinition,
  School,
  SchoolEvent,
  SchoolPaymentConfig,
  SchoolPlan,
  SchoolReceiptConfig,
  SchoolStatus,
  SchoolWebsiteConfig,
  StaffAttendanceRecord,
  StaffPayroll,
  Student,
  StudentLedgerMonth,
  UserRole,
  VisitorPass,
} from '@/types/saas';
import {
  build12MonthLedgerForStudent,
  computeLedgerWithCarryForward,
  formatDobPassword,
  getDefaultRoleTemplates,
  normalizeLoginIdentifier,
  resolveModulePermission,
} from '@/lib/permissions';

const STORAGE_KEY = 'playschool_saas_demo_v1';

function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj !== null && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return obj;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const setDoc = ((ref: any, data: any, options?: any) =>
  options
    ? rawSetDoc(ref, stripUndefined(data), options)
    : rawSetDoc(ref, stripUndefined(data))) as typeof rawSetDoc;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const updateDoc = ((ref: any, data: any) =>
  rawUpdateDoc(ref, stripUndefined(data))) as typeof rawUpdateDoc;

interface PersistedDemoState {
  schools: School[];
  users: AppUser[];
  batches: Batch[];
  students: Student[];
  enquiries: Enquiry[];
  attendance: DailyAttendance[];
  dailyLogs: DailyLog[];
  feePlans: FeePlan[];
  invoices: Invoice[];
  notices: Notice[];
  milestones: MilestoneAssessment[];
  leaveRequests: LeaveRequest[];
  pickupPasses: PickupPass[];
  messages: MessageItem[];
  events: SchoolEvent[];
  expenses: Expense[];
  staffAttendance: DailyStaffAttendance[];
  staffPayroll: StaffPayroll[];
  certificates: Certificate[];
  roles: RoleDefinition[];
  studentLedger: StudentLedgerMonth[];
  visitors: VisitorPass[];
  gallery: GalleryItem[];
  inventory: InventoryItem[];
  inventoryIssues: InventoryIssue[];
  notifications: AppNotification[];
  activeRole: UserRole;
  activeSchoolId: string;
}

interface SaaSContextValue {
  mode: 'demo' | 'firebase';
  loading: boolean;
  isAuthenticated: boolean;
  currentUser: AppUser;
  activeSchool: School;
  activeSession: string;
  setActiveSession: (session: string) => Promise<void>;
  schools: School[];
  users: AppUser[];
  batches: Batch[];
  students: Student[];
  enquiries: Enquiry[];
  attendance: DailyAttendance[];
  dailyLogs: DailyLog[];
  feePlans: FeePlan[];
  invoices: Invoice[];
  notices: Notice[];
  milestones: MilestoneAssessment[];
  leaveRequests: LeaveRequest[];
  pickupPasses: PickupPass[];
  messages: MessageItem[];
  events: SchoolEvent[];
  expenses: Expense[];
  staffAttendance: DailyStaffAttendance[];
  staffPayroll: StaffPayroll[];
  certificates: Certificate[];
  roles: RoleDefinition[];
  studentLedger: StudentLedgerMonth[];
  visitors: VisitorPass[];
  gallery: GalleryItem[];
  inventory: InventoryItem[];
  inventoryIssues: InventoryIssue[];
  notifications: AppNotification[];
  hasPermission: (
    moduleKey: AppModuleKey,
    action?: keyof ModulePermission
  ) => boolean;

  // Role & School switching (Demo / Super Admin)
  switchRole: (role: UserRole) => void;
  switchSchool: (schoolId: string) => void;
  resetDemoData: () => void;

  // Firebase Auth
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;

  // CRUD Actions
  addSchool: (school: Omit<School, 'id' | 'createdAt' | 'currency'>) => Promise<void>;
  updateSchoolPlanStatus: (
    schoolId: string,
    plan: SchoolPlan,
    status: SchoolStatus
  ) => Promise<void>;
  updateSchoolWebsite: (
    schoolId: string,
    customDomain: string,
    websiteConfig: SchoolWebsiteConfig
  ) => Promise<void>;
  updateSchoolPaymentConfig: (
    schoolId: string,
    paymentConfig: SchoolPaymentConfig
  ) => Promise<void>;
  updateSchoolReceiptConfig: (
    schoolId: string,
    receiptConfig: SchoolReceiptConfig
  ) => Promise<void>;
  createStaffOrParentUser: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    customRoleId?: string;
    subject?: string;
    phone?: string;
    assignedBatchIds?: string[];
    linkedStudentIds?: string[];
  }) => Promise<void>;
  updateUserRole: (input: {
    uid: string;
    role: UserRole;
    customRoleId?: string;
    assignedBatchIds?: string[];
    subject?: string;
  }) => Promise<void>;
  saveRole: (roleDef: Omit<RoleDefinition, 'schoolId'>) => Promise<void>;
  deleteRole: (roleId: string) => Promise<void>;
  addBatch: (batch: Omit<Batch, 'id' | 'schoolId'>) => Promise<void>;
  updateBatch: (batchId: string, updates: Partial<Batch>) => Promise<void>;
  addEnquiry: (enquiry: Omit<Enquiry, 'id' | 'schoolId' | 'createdAt'>) => Promise<void>;
  updateEnquiryStage: (id: string, stage: EnquiryStage) => Promise<void>;
  convertEnquiryToStudent: (enquiry: Enquiry, batchId: string) => Promise<void>;
  addStudent: (
    student: Omit<Student, 'id' | 'schoolId' | 'enrolledAt' | 'status'> & {
      autoCreateParentAccount?: boolean;
      admissionDate?: string;
      paidTillDate?: number;
      prevSessionDues?: number;
      initialPayment?: {
        amount: number;
        mode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay';
      };
    }
  ) => Promise<void>;
  promoteOrReadmitStudents: (input: {
    targetSession: string;
    items: {
      studentId: string;
      action: 'promote' | 'retain' | 'alumni';
      targetBatchId?: string;
      feePlanId?: string;
      carryForwardDues?: boolean;
      issueCertType?: 'graduation' | 'transfer';
    }[];
  }) => Promise<number>;
  markAttendance: (
    date: string,
    batchId: string,
    studentId: string,
    record: AttendanceRecord
  ) => Promise<void>;
  addDailyLog: (
    log: Omit<DailyLog, 'id' | 'schoolId' | 'createdAt' | 'createdBy'> & {
      id?: string;
    }
  ) => Promise<void>;
  addFeePlan: (plan: Omit<FeePlan, 'id' | 'schoolId'>) => Promise<FeePlan>;
  createInvoice: (invoice: Omit<Invoice, 'id' | 'schoolId' | 'status'>) => Promise<void>;
  bulkCreateInvoices: (input: {
    batchId: string;
    planId: string;
    dueDate: string;
  }) => Promise<number>;
  markInvoicePaid: (
    invoiceId: string,
    paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay',
    paymentRef?: string
  ) => Promise<void>;
  collectFeePayment: (
    invoiceId: string,
    amountPaid: number,
    paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay'
  ) => Promise<void>;
  collectAdvanceFee: (input: {
    studentId: string;
    title: string;
    amount: number;
    paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay';
  }) => Promise<Invoice | null>;
  addNotice: (notice: Omit<Notice, 'id' | 'schoolId' | 'createdAt' | 'createdBy'>) => Promise<void>;
  deleteNotice: (id: string) => Promise<void>;
  saveMilestone: (
    item: Omit<MilestoneAssessment, 'id' | 'schoolId' | 'updatedAt' | 'updatedBy'> & {
      id?: string;
    }
  ) => Promise<void>;
  addLeaveRequest: (
    req: Omit<LeaveRequest, 'id' | 'schoolId' | 'status' | 'createdAt'>
  ) => Promise<void>;
  acknowledgeLeaveRequest: (id: string) => Promise<void>;
  createPickupPass: (
    pass: Omit<PickupPass, 'id' | 'schoolId' | 'pin' | 'used' | 'createdAt'>
  ) => Promise<PickupPass>;
  verifyPickupPass: (passId: string) => Promise<void>;
  sendMessage: (input: {
    studentId: string;
    studentName: string;
    body: string;
    channelType?: 'class_broadcast' | 'subject_teacher' | 'office_helpdesk';
    channelId?: string;
    channelTitle?: string;
    batchId?: string;
    subject?: string;
  }) => Promise<void>;
  addEvent: (ev: Omit<SchoolEvent, 'id' | 'schoolId'>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  addExpense: (exp: Omit<Expense, 'id' | 'schoolId'>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  markStaffAttendance: (
    date: string,
    uid: string,
    record: StaffAttendanceRecord
  ) => Promise<void>;
  createStaffPayroll: (
    pay: Omit<StaffPayroll, 'id' | 'schoolId' | 'status'>
  ) => Promise<void>;
  markPayrollPaid: (id: string) => Promise<void>;
  issueCertificate: (
    cert: Omit<Certificate, 'id' | 'schoolId' | 'certificateNo' | 'issuedBy'>
  ) => Promise<Certificate>;
  deleteCertificate: (id: string) => Promise<void>;
  generateStudentLedger: (
    studentId: string,
    planId: string,
    session?: string
  ) => Promise<void>;
  collectLedgerPayment: (
    ledgerId: string,
    amountPaid: number,
    paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay',
    lateFee?: number,
    discount?: number
  ) => Promise<void>;
  addLedgerExtraItem: (
    ledgerId: string,
    item: Omit<LedgerExtraItem, 'id' | 'addedAt'>
  ) => Promise<void>;
  sendFeeReminder: (ledgerId: string) => Promise<void>;
  addVisitorPass: (
    pass: Omit<VisitorPass, 'id' | 'schoolId' | 'date' | 'checkInTime' | 'status'>
  ) => Promise<VisitorPass>;
  checkOutVisitor: (visitorId: string) => Promise<void>;
  addGalleryItem: (
    item: Omit<GalleryItem, 'id' | 'schoolId' | 'createdAt' | 'createdBy'>
  ) => Promise<void>;
  deleteGalleryItem: (id: string) => Promise<void>;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'schoolId'>) => Promise<void>;
  updateInventoryItem: (
    id: string,
    updates: Partial<InventoryItem>
  ) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;
  issueInventoryToStudent: (input: {
    itemId: string;
    quantity: number;
    studentId: string;
    monthKey: string;
    addToLedger: boolean;
  }) => Promise<void>;
  pushNotification: (
    notif: Omit<AppNotification, 'id' | 'schoolId' | 'readBy' | 'createdAt'>
  ) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  seedTestData: () => Promise<void>;
}

const SaaSContext = createContext<SaaSContextValue | null>(null);

function getDefaultDemoState(): PersistedDemoState {
  return {
    schools: DEMO_SCHOOLS,
    users: DEMO_USERS,
    batches: DEMO_BATCHES,
    students: DEMO_STUDENTS,
    enquiries: DEMO_ENQUIRIES,
    attendance: DEMO_ATTENDANCE,
    dailyLogs: DEMO_DAILY_LOGS,
    feePlans: DEMO_FEE_PLANS,
    invoices: DEMO_INVOICES,
    notices: DEMO_NOTICES,
    milestones: [],
    leaveRequests: [],
    pickupPasses: [],
    messages: [],
    events: [],
    expenses: [],
    staffAttendance: [],
    staffPayroll: [],
    certificates: [],
    roles: getDefaultRoleTemplates(DEMO_SCHOOLS[0].id),
    studentLedger: [],
    visitors: [],
    gallery: [],
    inventory: [],
    inventoryIssues: [],
    notifications: [],
    activeRole: 'school_admin',
    activeSchoolId: DEMO_SCHOOLS[0].id,
  };
}

export function SaaSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedDemoState>(getDefaultDemoState);
  const [hydrated, setHydrated] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<AppUser | null>(null);

  const mode: 'demo' | 'firebase' = isFirebaseConfigured ? 'firebase' : 'demo';

  // Hydrate demo state from localStorage
  useEffect(() => {
    if (mode === 'demo') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedDemoState;
          if (parsed && Array.isArray(parsed.schools) && parsed.schools.length > 0) {
            setState(parsed);
          }
        }
      } catch {
        // ignore storage errors
      }
      setHydrated(true);
    }
  }, [mode]);

  // Persist demo state
  useEffect(() => {
    if (mode === 'demo' && hydrated) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore storage errors
      }
    }
  }, [mode, hydrated, state]);

  // Firebase Auth listener when configured
  useEffect(() => {
    if (mode !== 'firebase' || !auth) {
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const token = await user.getIdTokenResult();
        let role = (token.claims.role as UserRole) || 'school_admin';
        const schoolId =
          (token.claims.schoolId as string) || state.activeSchoolId;
        let name = user.displayName || user.email || 'User';
        let assignedBatchIds: string[] | undefined;
        let linkedStudentIds: string[] | undefined;
        let customRoleId: string | undefined;
        let subject: string | undefined;

        if (db) {
          try {
            const userSnap = await getDoc(
              doc(db, `schools/${schoolId}/users`, user.uid)
            );
            if (userSnap.exists()) {
              const data = userSnap.data() as Partial<AppUser>;
              if (!token.claims.role && data.role) role = data.role;
              if (data.name) name = data.name;
              if (data.assignedBatchIds) assignedBatchIds = data.assignedBatchIds;
              if (data.linkedStudentIds) linkedStudentIds = data.linkedStudentIds;
              if (data.customRoleId) customRoleId = data.customRoleId;
              if (data.subject) subject = data.subject;
            }
          } catch {
            // fallback to token claims
          }
        }

        setFirebaseUser({
          uid: user.uid,
          schoolId,
          role,
          name,
          email: user.email || '',
          assignedBatchIds,
          linkedStudentIds,
          customRoleId,
          subject,
        });
      } else {
        setFirebaseUser(null);
      }
      setHydrated(true);
    });
    return () => unsub();
  }, [mode, state.activeSchoolId]);

  // Firestore real-time listeners when Firebase is configured & signed in
  useEffect(() => {
    if (mode !== 'firebase' || !db || !firebaseUser) return;
    const sid = firebaseUser.schoolId;
    const isParentRole = firebaseUser.role === 'parent';
    const linked = (firebaseUser.linkedStudentIds || []).slice(0, 10);

    const parentStuQuery =
      linked.length > 0
        ? query(
            collection(db, `schools/${sid}/students`),
            where(documentId(), 'in', linked)
          )
        : query(
            collection(db, `schools/${sid}/students`),
            where('parentUid', '==', firebaseUser.uid)
          );

    const parentChildQuery = (col: string) =>
      linked.length > 0
        ? query(
            collection(db!, `schools/${sid}/${col}`),
            where('studentId', 'in', linked)
          )
        : query(
            collection(db!, `schools/${sid}/${col}`),
            where('parentUid', '==', firebaseUser.uid)
          );

    const unsubs = [
      onSnapshot(doc(db, 'schools', sid), (snap) => {
        if (snap.exists()) {
          const updated = { id: snap.id, ...snap.data() } as School;
          setState((prev) => ({
            ...prev,
            schools: prev.schools.some((s) => s.id === sid)
              ? prev.schools.map((s) => (s.id === sid ? updated : s))
              : [updated, ...prev.schools],
          }));
        }
      }),
      onSnapshot(collection(db, `schools/${sid}/batches`), (snap) => {
        setState((prev) => ({
          ...prev,
          batches: snap.docs.map((d) => ({ id: d.id, ...d.data() } as Batch)),
        }));
      }),
      onSnapshot(
        isParentRole ? parentStuQuery : collection(db, `schools/${sid}/students`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            students: snap.docs.map((d) => ({ id: d.id, ...d.data() } as Student)),
          }));
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/attendance`), (snap) => {
        setState((prev) => ({
          ...prev,
          attendance: snap.docs.map((d) => ({ id: d.id, ...d.data() } as DailyAttendance)),
        }));
      }),
      onSnapshot(
        isParentRole
          ? parentChildQuery('dailyLogs')
          : collection(db, `schools/${sid}/dailyLogs`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            dailyLogs: snap.docs.map((d) => ({ id: d.id, ...d.data() } as DailyLog)),
          }));
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/feePlans`), (snap) => {
        setState((prev) => ({
          ...prev,
          feePlans: snap.docs.map((d) => ({ id: d.id, ...d.data() } as FeePlan)),
        }));
      }),
      onSnapshot(
        isParentRole
          ? parentChildQuery('invoices')
          : collection(db, `schools/${sid}/invoices`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            invoices: snap.docs.map((d) => ({ id: d.id, ...d.data() } as Invoice)),
          }));
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/notices`), (snap) => {
        setState((prev) => ({
          ...prev,
          notices: snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notice)),
        }));
      }),
      onSnapshot(
        isParentRole
          ? parentChildQuery('milestones')
          : collection(db, `schools/${sid}/milestones`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            milestones: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as MilestoneAssessment)
            ),
          }));
        }
      ),
      onSnapshot(
        isParentRole
          ? parentChildQuery('leaveRequests')
          : collection(db, `schools/${sid}/leaveRequests`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            leaveRequests: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as LeaveRequest)
            ),
          }));
        }
      ),
      onSnapshot(
        isParentRole
          ? parentChildQuery('pickupPasses')
          : collection(db, `schools/${sid}/pickupPasses`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            pickupPasses: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as PickupPass)
            ),
          }));
        }
      ),
      onSnapshot(
        isParentRole
          ? parentChildQuery('messages')
          : collection(db, `schools/${sid}/messages`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            messages: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as MessageItem)
            ),
          }));
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/events`), (snap) => {
        setState((prev) => ({
          ...prev,
          events: snap.docs.map(
            (d) => ({ id: d.id, ...d.data() } as SchoolEvent)
          ),
        }));
      }),
      onSnapshot(
        isParentRole
          ? parentChildQuery('certificates')
          : collection(db, `schools/${sid}/certificates`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            certificates: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as Certificate)
            ),
          }));
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/roles`), (snap) => {
        setState((prev) => ({
          ...prev,
          roles: snap.docs.map((d) => ({ id: d.id, ...d.data() } as RoleDefinition)),
        }));
      }),
      onSnapshot(
        isParentRole
          ? parentChildQuery('studentLedger')
          : collection(db, `schools/${sid}/studentLedger`),
        (snap) => {
          setState((prev) => ({
            ...prev,
            studentLedger: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as StudentLedgerMonth)
            ),
          }));
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/visitors`), (snap) => {
        setState((prev) => ({
          ...prev,
          visitors: snap.docs.map((d) => ({ id: d.id, ...d.data() } as VisitorPass)),
        }));
      }),
      onSnapshot(collection(db, `schools/${sid}/gallery`), (snap) => {
        setState((prev) => ({
          ...prev,
          gallery: snap.docs.map((d) => ({ id: d.id, ...d.data() } as GalleryItem)),
        }));
      }),
      onSnapshot(collection(db, `schools/${sid}/inventory`), (snap) => {
        setState((prev) => ({
          ...prev,
          inventory: snap.docs.map((d) => ({ id: d.id, ...d.data() } as InventoryItem)),
        }));
      }),
      onSnapshot(collection(db, `schools/${sid}/inventoryIssues`), (snap) => {
        setState((prev) => ({
          ...prev,
          inventoryIssues: snap.docs.map(
            (d) => ({ id: d.id, ...d.data() } as InventoryIssue)
          ),
        }));
      }),
      onSnapshot(collection(db, `schools/${sid}/notifications`), (snap) => {
        setState((prev) => ({
          ...prev,
          notifications: snap.docs.map(
            (d) => ({ id: d.id, ...d.data() } as AppNotification)
          ),
        }));
      }),
    ];

    if (!isParentRole) {
      unsubs.push(
        onSnapshot(collection(db, `schools/${sid}/enquiries`), (snap) => {
          setState((prev) => ({
            ...prev,
            enquiries: snap.docs.map((d) => ({ id: d.id, ...d.data() } as Enquiry)),
          }));
        }),
        onSnapshot(collection(db, `schools/${sid}/staffAttendance`), (snap) => {
          setState((prev) => ({
            ...prev,
            staffAttendance: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as DailyStaffAttendance)
            ),
          }));
        })
      );
    }

    if (
      firebaseUser.role === 'school_admin' ||
      firebaseUser.role === 'super_admin'
    ) {
      unsubs.push(
        onSnapshot(collection(db, `schools/${sid}/users`), (snap) => {
          setState((prev) => ({
            ...prev,
            users: snap.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser)),
          }));
        }),
        onSnapshot(collection(db, `schools/${sid}/expenses`), (snap) => {
          setState((prev) => ({
            ...prev,
            expenses: snap.docs.map((d) => ({ id: d.id, ...d.data() } as Expense)),
          }));
        }),
        onSnapshot(collection(db, `schools/${sid}/staffPayroll`), (snap) => {
          setState((prev) => ({
            ...prev,
            staffPayroll: snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as StaffPayroll)
            ),
          }));
        })
      );
    }

    return () => unsubs.forEach((u) => u());
  }, [mode, firebaseUser]);

  const currentUser: AppUser = useMemo(() => {
    if (mode === 'firebase' && firebaseUser) return firebaseUser;
    const found = DEMO_USERS.find((u) => u.role === state.activeRole) || DEMO_USERS[1];
    return { ...found, schoolId: state.activeSchoolId };
  }, [mode, firebaseUser, state.activeRole, state.activeSchoolId]);

  const activeSchool: School = useMemo(() => {
    return (
      state.schools.find((s) => s.id === state.activeSchoolId) ||
      state.schools[0] ||
      DEMO_SCHOOLS[0]
    );
  }, [state.schools, state.activeSchoolId]);

  // Scoped collections for the active school
  const schoolBatches = useMemo(
    () => state.batches.filter((b) => b.schoolId === activeSchool.id),
    [state.batches, activeSchool.id]
  );
  const schoolStudents = useMemo(
    () => state.students.filter((s) => s.schoolId === activeSchool.id),
    [state.students, activeSchool.id]
  );
  const schoolEnquiries = useMemo(
    () => state.enquiries.filter((e) => e.schoolId === activeSchool.id),
    [state.enquiries, activeSchool.id]
  );
  const schoolAttendance = useMemo(
    () => state.attendance.filter((a) => a.schoolId === activeSchool.id),
    [state.attendance, activeSchool.id]
  );
  const schoolDailyLogs = useMemo(
    () => state.dailyLogs.filter((l) => l.schoolId === activeSchool.id),
    [state.dailyLogs, activeSchool.id]
  );
  const schoolFeePlans = useMemo(
    () => state.feePlans.filter((p) => p.schoolId === activeSchool.id),
    [state.feePlans, activeSchool.id]
  );
  const schoolInvoices = useMemo(
    () => state.invoices.filter((i) => i.schoolId === activeSchool.id),
    [state.invoices, activeSchool.id]
  );
  const schoolNotices = useMemo(
    () => state.notices.filter((n) => n.schoolId === activeSchool.id),
    [state.notices, activeSchool.id]
  );
  const schoolMilestones = useMemo(
    () => (state.milestones || []).filter((m) => m.schoolId === activeSchool.id),
    [state.milestones, activeSchool.id]
  );
  const schoolLeaveRequests = useMemo(
    () => (state.leaveRequests || []).filter((r) => r.schoolId === activeSchool.id),
    [state.leaveRequests, activeSchool.id]
  );
  const schoolPickupPasses = useMemo(
    () => (state.pickupPasses || []).filter((p) => p.schoolId === activeSchool.id),
    [state.pickupPasses, activeSchool.id]
  );
  const schoolMessages = useMemo(
    () => (state.messages || []).filter((m) => m.schoolId === activeSchool.id),
    [state.messages, activeSchool.id]
  );
  const schoolEvents = useMemo(
    () => (state.events || []).filter((e) => e.schoolId === activeSchool.id),
    [state.events, activeSchool.id]
  );
  const schoolExpenses = useMemo(
    () => (state.expenses || []).filter((e) => e.schoolId === activeSchool.id),
    [state.expenses, activeSchool.id]
  );
  const schoolStaffAttendance = useMemo(
    () =>
      (state.staffAttendance || []).filter((a) => a.schoolId === activeSchool.id),
    [state.staffAttendance, activeSchool.id]
  );
  const schoolStaffPayroll = useMemo(
    () =>
      (state.staffPayroll || []).filter((p) => p.schoolId === activeSchool.id),
    [state.staffPayroll, activeSchool.id]
  );
  const schoolCertificates = useMemo(
    () =>
      (state.certificates || []).filter((c) => c.schoolId === activeSchool.id),
    [state.certificates, activeSchool.id]
  );
  const schoolRoles = useMemo(() => {
    const defaults = getDefaultRoleTemplates(activeSchool.id);
    const custom = (state.roles || []).filter((r) => r.schoolId === activeSchool.id);
    const map = new Map<string, RoleDefinition>();
    defaults.forEach((r) => map.set(r.id, r));
    custom.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [state.roles, activeSchool.id]);
  const schoolStudentLedger = useMemo(
    () =>
      (state.studentLedger || []).filter((l) => l.schoolId === activeSchool.id),
    [state.studentLedger, activeSchool.id]
  );
  const schoolVisitors = useMemo(
    () => (state.visitors || []).filter((v) => v.schoolId === activeSchool.id),
    [state.visitors, activeSchool.id]
  );
  const schoolGallery = useMemo(
    () => (state.gallery || []).filter((g) => g.schoolId === activeSchool.id),
    [state.gallery, activeSchool.id]
  );
  const schoolInventory = useMemo(
    () => (state.inventory || []).filter((i) => i.schoolId === activeSchool.id),
    [state.inventory, activeSchool.id]
  );
  const schoolInventoryIssues = useMemo(
    () =>
      (state.inventoryIssues || []).filter(
        (i) => i.schoolId === activeSchool.id
      ),
    [state.inventoryIssues, activeSchool.id]
  );
  const schoolNotifications = useMemo(() => {
    const base = (state.notifications || [])
      .filter((n) => n.schoolId === activeSchool.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (currentUser.role !== 'parent') return base;
    const myIds = new Set([
      ...(currentUser.linkedStudentIds || []),
      ...schoolStudents
        .filter((s) => s.parentUid === currentUser.uid)
        .map((s) => s.id),
    ]);
    return base.filter((n) => {
      if (n.targetUid && n.targetUid !== currentUser.uid) return false;
      if (n.studentId && !myIds.has(n.studentId)) return false;
      if (n.targetRole && n.targetRole !== 'all' && n.targetRole !== 'parent') {
        return false;
      }
      return true;
    });
  }, [
    state.notifications,
    activeSchool.id,
    currentUser.role,
    currentUser.uid,
    currentUser.linkedStudentIds,
    schoolStudents,
  ]);

  const hasPermission = useCallback(
    (moduleKey: AppModuleKey, action: keyof ModulePermission = 'view') => {
      const perm = resolveModulePermission(
        currentUser.role,
        currentUser.customRoleId,
        schoolRoles,
        moduleKey
      );
      return Boolean(perm[action]);
    },
    [currentUser.role, currentUser.customRoleId, schoolRoles]
  );

  const switchRole = useCallback((role: UserRole) => {
    setState((prev) => ({ ...prev, activeRole: role }));
  }, []);

  const switchSchool = useCallback((schoolId: string) => {
    setState((prev) => ({ ...prev, activeSchoolId: schoolId }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = getDefaultDemoState();
    setState(fresh);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured');
    await signInWithEmailAndPassword(auth, normalizeLoginIdentifier(email), password);
  }, []);

  const signOut = useCallback(async () => {
    if (auth) await firebaseSignOut(auth);
  }, []);

  const addSchool = useCallback(
    async (school: Omit<School, 'id' | 'createdAt' | 'currency'>) => {
      const newSchool: School = {
        ...school,
        id: generateId('school'),
        currency: 'INR',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, 'schools', newSchool.id), newSchool);
      } else {
        setState((prev) => ({ ...prev, schools: [newSchool, ...prev.schools] }));
      }
    },
    [mode]
  );

  const updateSchoolPlanStatus = useCallback(
    async (schoolId: string, plan: SchoolPlan, status: SchoolStatus) => {
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, 'schools', schoolId), { plan, status });
      } else {
        setState((prev) => ({
          ...prev,
          schools: prev.schools.map((s) =>
            s.id === schoolId ? { ...s, plan, status } : s
          ),
        }));
      }
    },
    [mode]
  );

  const updateSchoolWebsite = useCallback(
    async (
      schoolId: string,
      customDomain: string,
      websiteConfig: SchoolWebsiteConfig
    ) => {
      const cleanDomain = customDomain.trim().toLowerCase();
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, 'schools', schoolId), {
          customDomain: cleanDomain,
          websiteConfig,
        });
      } else {
        setState((prev) => ({
          ...prev,
          schools: prev.schools.map((s) =>
            s.id === schoolId
              ? { ...s, customDomain: cleanDomain, websiteConfig }
              : s
          ),
        }));
      }
    },
    [mode]
  );

  const addBatch = useCallback(
    async (batch: Omit<Batch, 'id' | 'schoolId'>) => {
      const newBatch: Batch = {
        ...batch,
        id: generateId('batch'),
        schoolId: activeSchool.id,
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/batches`, newBatch.id), newBatch);
      } else {
        setState((prev) => ({ ...prev, batches: [...prev.batches, newBatch] }));
      }
    },
    [mode, activeSchool.id]
  );

  const updateBatch = useCallback(
    async (batchId: string, updates: Partial<Batch>) => {
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/batches`, batchId), updates);
      } else {
        setState((prev) => ({
          ...prev,
          batches: prev.batches.map((b) =>
            b.id === batchId ? { ...b, ...updates } : b
          ),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const addEnquiry = useCallback(
    async (enquiry: Omit<Enquiry, 'id' | 'schoolId' | 'createdAt'>) => {
      const newEnquiry: Enquiry = {
        ...enquiry,
        id: generateId('enq'),
        schoolId: activeSchool.id,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      if (mode === 'firebase' && db) {
        await setDoc(
          doc(db, `schools/${activeSchool.id}/enquiries`, newEnquiry.id),
          newEnquiry
        );
      } else {
        setState((prev) => ({
          ...prev,
          enquiries: [newEnquiry, ...prev.enquiries],
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const updateEnquiryStage = useCallback(
    async (id: string, stage: EnquiryStage) => {
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/enquiries`, id), { stage });
      } else {
        setState((prev) => ({
          ...prev,
          enquiries: prev.enquiries.map((e) => (e.id === id ? { ...e, stage } : e)),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const addStudent = useCallback(
    async (
      student: Omit<Student, 'id' | 'schoolId' | 'enrolledAt' | 'status'> & {
        autoCreateParentAccount?: boolean;
        admissionDate?: string;
        paidTillDate?: number;
        prevSessionDues?: number;
        initialPayment?: {
          amount: number;
          mode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay';
        };
      }
    ) => {
      const {
        autoCreateParentAccount,
        admissionDate,
        paidTillDate,
        prevSessionDues,
        initialPayment,
        ...studentFields
      } = student;
      const nextNum = String(schoolStudents.length + 1).padStart(3, '0');
      const newStudent: Student = {
        ...studentFields,
        id: generateId('stu'),
        schoolId: activeSchool.id,
        admissionNo: student.admissionNo?.trim() || `KN-${nextNum}`,
        session: student.session || activeSchool.activeSession || '2026-2027',
        status: 'active',
        enrolledAt: admissionDate || new Date().toISOString().slice(0, 10),
      };

      if (autoCreateParentAccount) {
        const rawLogin =
          student.parentEmail?.trim() ||
          (student.parentPhone?.replace(/\D/g, '').length === 10
            ? `${student.parentPhone.replace(/\D/g, '')}@parent.srcpreschool.in`
            : '');
        if (rawLogin) {
          const loginEmail = normalizeLoginIdentifier(rawLogin);
          const existingParent = (state.users || []).find(
            (u) =>
              u.schoolId === activeSchool.id &&
              u.role === 'parent' &&
              u.email.toLowerCase() === loginEmail
          );
          if (existingParent) {
            newStudent.parentUid = existingParent.uid;
            const mergedIds = Array.from(
              new Set([...(existingParent.linkedStudentIds || []), newStudent.id])
            );
            if (mode === 'firebase' && db) {
              await updateDoc(
                doc(db, `schools/${activeSchool.id}/users`, existingParent.uid),
                { linkedStudentIds: mergedIds }
              );
            } else {
              setState((prev) => ({
                ...prev,
                users: prev.users.map((u) =>
                  u.uid === existingParent.uid
                    ? { ...u, linkedStudentIds: mergedIds }
                    : u
                ),
              }));
            }
          } else if (mode === 'firebase' && db) {
            try {
              const dobPass = formatDobPassword(student.dob);
              const uid = await createSecondaryAuthUser(loginEmail, dobPass);
              newStudent.parentUid = uid;
              const parentDoc: AppUser = {
                uid,
                schoolId: activeSchool.id,
                role: 'parent',
                name: student.parentName.trim(),
                email: loginEmail,
                ...(student.parentPhone ? { phone: student.parentPhone.trim() } : {}),
                linkedStudentIds: [newStudent.id],
              };
              await setDoc(
                doc(db, `schools/${activeSchool.id}/users`, uid),
                parentDoc
              );
            } catch {
              // ignore if email already exists in Auth
            }
          } else {
            const uid = generateId('usr');
            newStudent.parentUid = uid;
            const parentDoc: AppUser = {
              uid,
              schoolId: activeSchool.id,
              role: 'parent',
              name: student.parentName.trim(),
              email: loginEmail,
              phone: student.parentPhone?.trim(),
              linkedStudentIds: [newStudent.id],
            };
            setState((prev) => ({
              ...prev,
              users: [parentDoc, ...(prev.users || [])],
            }));
          }
        }
      }

      if (mode === 'firebase' && db) {
        await setDoc(
          doc(db, `schools/${activeSchool.id}/students`, newStudent.id),
          newStudent
        );
      } else {
        setState((prev) => ({
          ...prev,
          students: [newStudent, ...prev.students],
        }));
      }

      if (student.feePlanId) {
        const plan = schoolFeePlans.find((p) => p.id === student.feePlanId);
        const batch = schoolBatches.find((b) => b.id === newStudent.batchId);
        if (plan) {
          const ledgerRows = build12MonthLedgerForStudent({
            schoolId: activeSchool.id,
            student: newStudent,
            batchName: batch?.name || 'General',
            plan,
            session: newStudent.session || activeSchool.activeSession || '2026-2027',
            startFromDate: admissionDate || newStudent.enrolledAt,
            paidTillDate: paidTillDate || 0,
            prevSessionDues: prevSessionDues || 0,
          });
          if (initialPayment && initialPayment.amount > 0 && ledgerRows.length > 0) {
            const first = ledgerRows[0];
            const firstTotal =
              first.admissionFee +
              first.transportFee +
              first.daycareFee +
              first.monthlyFee;
            const paidAmt = initialPayment.amount;
            const rcpt = `RCP-${new Date().getFullYear()}-${String(
              Math.floor(1000 + Math.random() * 9000)
            )}`;
            first.paidAmount = paidAmt;
            first.paymentMode = initialPayment.mode;
            first.paidAt = new Date().toISOString().slice(0, 10);
            first.receiptNo = rcpt;
            first.status = paidAmt >= firstTotal ? 'paid' : 'partial';
            first.payments = [
              {
                amount: paidAmt,
                date: first.paidAt,
                mode: initialPayment.mode,
                receiptNo: rcpt,
              },
            ];
          }
          if (mode === 'firebase' && db) {
            await Promise.all(
              ledgerRows.map((row) =>
                setDoc(
                  doc(db!, `schools/${activeSchool.id}/studentLedger`, row.id),
                  row
                )
              )
            );
          } else {
            setState((prev) => ({
              ...prev,
              studentLedger: [...ledgerRows, ...(prev.studentLedger || [])],
            }));
          }
        }
      }
    },
    [mode, activeSchool.id, schoolStudents.length, schoolFeePlans, schoolBatches, state.users]
  );

  const convertEnquiryToStudent = useCallback(
    async (enquiry: Enquiry, batchId: string) => {
      await updateEnquiryStage(enquiry.id, 'enrolled');
      await addStudent({
        name: enquiry.childName,
        dob: '2023-01-01',
        gender: 'other',
        batchId,
        parentName: enquiry.parentName,
        parentPhone: enquiry.phone,
        parentEmail: enquiry.email,
        authorizedPickups: [
          { name: enquiry.parentName, relation: 'Parent', phone: enquiry.phone },
        ],
        medicalNotes: enquiry.notes,
      });
    },
    [updateEnquiryStage, addStudent]
  );

  const markAttendance = useCallback(
    async (date: string, batchId: string, studentId: string, record: AttendanceRecord) => {
      const docId = `${date}_${batchId}`;
      if (mode === 'firebase' && db) {
        const existing = schoolAttendance.find((a) => a.id === docId);
        const updated: DailyAttendance = {
          id: docId,
          schoolId: activeSchool.id,
          date,
          batchId,
          records: {
            ...(existing?.records || {}),
            [studentId]: record,
          },
        };
        await setDoc(doc(db, `schools/${activeSchool.id}/attendance`, docId), updated);
      } else {
        setState((prev) => {
          const existing = prev.attendance.find(
            (a) => a.id === docId && a.schoolId === activeSchool.id
          );
          if (existing) {
            return {
              ...prev,
              attendance: prev.attendance.map((a) =>
                a.id === docId && a.schoolId === activeSchool.id
                  ? { ...a, records: { ...a.records, [studentId]: record } }
                  : a
              ),
            };
          }
          const created: DailyAttendance = {
            id: docId,
            schoolId: activeSchool.id,
            date,
            batchId,
            records: { [studentId]: record },
          };
          return { ...prev, attendance: [...prev.attendance, created] };
        });
      }
    },
    [mode, activeSchool.id, schoolAttendance]
  );

  const updateSchoolPaymentConfig = useCallback(
    async (schoolId: string, paymentConfig: SchoolPaymentConfig) => {
      const cleaned: SchoolPaymentConfig = {
        razorpayEnabled: paymentConfig.razorpayEnabled,
        ...(paymentConfig.razorpayKeyId?.trim()
          ? { razorpayKeyId: paymentConfig.razorpayKeyId.trim() }
          : {}),
      };
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, 'schools', schoolId), {
          paymentConfig: cleaned,
        });
      } else {
        setState((prev) => ({
          ...prev,
          schools: prev.schools.map((s) =>
            s.id === schoolId ? { ...s, paymentConfig: cleaned } : s
          ),
        }));
      }
    },
    [mode]
  );

  const updateSchoolReceiptConfig = useCallback(
    async (schoolId: string, receiptConfig: SchoolReceiptConfig) => {
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, 'schools', schoolId), { receiptConfig });
      } else {
        setState((prev) => ({
          ...prev,
          schools: prev.schools.map((s) =>
            s.id === schoolId ? { ...s, receiptConfig } : s
          ),
        }));
      }
    },
    [mode]
  );

  const createStaffOrParentUser = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      customRoleId?: string;
      subject?: string;
      phone?: string;
      assignedBatchIds?: string[];
      linkedStudentIds?: string[];
    }) => {
      const sid = activeSchool.id;
      const normalizedEmail = normalizeLoginIdentifier(input.email);
      if (mode === 'firebase' && db) {
        const uid = await createSecondaryAuthUser(
          normalizedEmail,
          input.password
        );
        const userDoc: AppUser = {
          uid,
          schoolId: sid,
          role: input.role,
          name: input.name.trim(),
          email: normalizedEmail,
          ...(input.customRoleId ? { customRoleId: input.customRoleId } : {}),
          ...(input.subject?.trim() ? { subject: input.subject.trim() } : {}),
          ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
          ...(input.assignedBatchIds?.length
            ? { assignedBatchIds: input.assignedBatchIds }
            : {}),
          ...(input.linkedStudentIds?.length
            ? { linkedStudentIds: input.linkedStudentIds }
            : {}),
        };
        await setDoc(doc(db, `schools/${sid}/users`, uid), userDoc);
        if (input.role === 'parent' && input.linkedStudentIds?.length) {
          await Promise.all(
            input.linkedStudentIds.map((stuId) =>
              updateDoc(doc(db!, `schools/${sid}/students`, stuId), {
                parentUid: uid,
              })
            )
          );
        }
      } else {
        const uid = generateId('usr');
        const newUser: AppUser = {
          uid,
          schoolId: sid,
          role: input.role,
          customRoleId: input.customRoleId,
          subject: input.subject?.trim(),
          name: input.name.trim(),
          email: normalizedEmail,
          phone: input.phone?.trim(),
          assignedBatchIds: input.assignedBatchIds,
          linkedStudentIds: input.linkedStudentIds,
        };
        setState((prev) => ({
          ...prev,
          users: [newUser, ...(prev.users || [])],
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const updateUserRole = useCallback(
    async (input: {
      uid: string;
      role: UserRole;
      customRoleId?: string;
      assignedBatchIds?: string[];
      subject?: string;
    }) => {
      const updates: Partial<AppUser> = {
        role: input.role,
        ...(input.customRoleId ? { customRoleId: input.customRoleId } : {}),
        ...(input.assignedBatchIds ? { assignedBatchIds: input.assignedBatchIds } : {}),
        ...(input.subject !== undefined ? { subject: input.subject } : {}),
      };
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/users`, input.uid), updates);
      } else {
        setState((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.uid === input.uid ? { ...u, ...updates } : u)),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const saveRole = useCallback(
    async (roleDef: Omit<RoleDefinition, 'schoolId'>) => {
      const record: RoleDefinition = { ...roleDef, schoolId: activeSchool.id };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/roles`, record.id), record);
      } else {
        setState((prev) => {
          const exists = (prev.roles || []).some((r) => r.id === record.id);
          return {
            ...prev,
            roles: exists
              ? (prev.roles || []).map((r) => (r.id === record.id ? record : r))
              : [...(prev.roles || []), record],
          };
        });
      }
    },
    [mode, activeSchool.id]
  );

  const deleteRole = useCallback(
    async (roleId: string) => {
      if (mode === 'firebase' && db) {
        await deleteDoc(doc(db, `schools/${activeSchool.id}/roles`, roleId));
      } else {
        setState((prev) => ({
          ...prev,
          roles: (prev.roles || []).filter((r) => r.id !== roleId),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const addDailyLog = useCallback(
    async (
      log: Omit<DailyLog, 'id' | 'schoolId' | 'createdAt' | 'createdBy'> & {
        id?: string;
      }
    ) => {
      const newLog: DailyLog = {
        ...log,
        id: log.id || generateId('log'),
        schoolId: activeSchool.id,
        createdBy: currentUser.name,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/dailyLogs`, newLog.id), newLog);
      } else {
        setState((prev) => ({ ...prev, dailyLogs: [newLog, ...prev.dailyLogs] }));
      }
    },
    [mode, activeSchool.id, currentUser.name]
  );

  const addFeePlan = useCallback(
    async (plan: Omit<FeePlan, 'id' | 'schoolId'>): Promise<FeePlan> => {
      const newPlan: FeePlan = {
        ...plan,
        id: generateId('plan'),
        schoolId: activeSchool.id,
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/feePlans`, newPlan.id), newPlan);
      } else {
        setState((prev) => ({ ...prev, feePlans: [...prev.feePlans, newPlan] }));
      }
      return newPlan;
    },
    [mode, activeSchool.id]
  );

  const activeSession = activeSchool.activeSession || '2026-2027';

  const setActiveSession = useCallback(
    async (session: string) => {
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, 'schools', activeSchool.id), { activeSession: session });
      } else {
        setState((prev) => ({
          ...prev,
          schools: prev.schools.map((s) =>
            s.id === activeSchool.id ? { ...s, activeSession: session } : s
          ),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const promoteOrReadmitStudents = useCallback(
    async (input: {
      targetSession: string;
      items: {
        studentId: string;
        action: 'promote' | 'retain' | 'alumni';
        targetBatchId?: string;
        feePlanId?: string;
        carryForwardDues?: boolean;
        issueCertType?: 'graduation' | 'transfer';
      }[];
    }) => {
      let processed = 0;
      const today = new Date().toISOString().slice(0, 10);
      for (const item of input.items) {
        const stu = schoolStudents.find((s) => s.id === item.studentId);
        if (!stu) continue;
        processed++;

        if (item.action === 'alumni') {
          const updates: Partial<Student> = { status: 'alumni' };
          if (mode === 'firebase' && db) {
            await updateDoc(doc(db, `schools/${activeSchool.id}/students`, stu.id), updates);
          } else {
            setState((prev) => ({
              ...prev,
              students: prev.students.map((s) =>
                s.id === stu.id ? { ...s, ...updates } : s
              ),
            }));
          }
          if (item.issueCertType) {
            const batch = schoolBatches.find((b) => b.id === stu.batchId);
            const certId = generateId('cert');
            const certNo = `CERT-${new Date().getFullYear()}-${String(
              schoolCertificates.length + processed
            ).padStart(3, '0')}`;
            const cert: Certificate & { parentUid?: string } = {
              id: certId,
              schoolId: activeSchool.id,
              studentId: stu.id,
              studentName: stu.name,
              admissionNo: stu.admissionNo || stu.id,
              batchName: batch?.name || 'General',
              parentName: stu.parentName,
              dob: stu.dob,
              type: item.issueCertType,
              certificateNo: certNo,
              academicYear: stu.session || activeSession,
              issueDate: today,
              remarks:
                item.issueCertType === 'graduation'
                  ? 'Successfully completed program.'
                  : 'Transfer certificate issued on session completion.',
              issuedBy: currentUser.name,
              ...(stu.parentUid ? { parentUid: stu.parentUid } : {}),
            };
            if (mode === 'firebase' && db) {
              await setDoc(doc(db, `schools/${activeSchool.id}/certificates`, certId), cert);
            } else {
              setState((prev) => ({
                ...prev,
                certificates: [cert, ...(prev.certificates || [])],
              }));
            }
          }
          continue;
        }

        // Promote or Retain -> Re-Admit into targetSession
        const nextBatchId =
          item.action === 'promote' && item.targetBatchId
            ? item.targetBatchId
            : stu.batchId;
        const nextBatch = schoolBatches.find((b) => b.id === nextBatchId);

        let oldDues = 0;
        if (item.carryForwardDues) {
          const oldRows = computeLedgerWithCarryForward(
            schoolStudentLedger.filter((l) => l.studentId === stu.id)
          );
          oldDues = oldRows.length > 0 ? oldRows[oldRows.length - 1].remainingBalance : 0;
        }

        const stuUpdates: Partial<Student> = {
          batchId: nextBatchId,
          session: input.targetSession,
          status: 'active',
          ...(item.feePlanId ? { feePlanId: item.feePlanId } : {}),
        };
        if (mode === 'firebase' && db) {
          await updateDoc(doc(db, `schools/${activeSchool.id}/students`, stu.id), stuUpdates);
        } else {
          setState((prev) => ({
            ...prev,
            students: prev.students.map((s) =>
              s.id === stu.id ? { ...s, ...stuUpdates } : s
            ),
          }));
        }

        if (item.feePlanId) {
          const plan = schoolFeePlans.find((p) => p.id === item.feePlanId);
          if (plan) {
            const newRows = build12MonthLedgerForStudent({
              schoolId: activeSchool.id,
              student: { ...stu, ...stuUpdates },
              batchName: nextBatch?.name || 'General',
              plan,
              session: input.targetSession,
              prevSessionDues: oldDues,
            });
            if (mode === 'firebase' && db) {
              await Promise.all(
                newRows.map((r) =>
                  setDoc(doc(db!, `schools/${activeSchool.id}/studentLedger`, r.id), r)
                )
              );
            } else {
              setState((prev) => ({
                ...prev,
                studentLedger: [...newRows, ...(prev.studentLedger || [])],
              }));
            }
          }
        }
      }
      await setActiveSession(input.targetSession);
      return processed;
    },
    [
      mode,
      activeSchool.id,
      activeSession,
      currentUser.name,
      schoolStudents,
      schoolBatches,
      schoolFeePlans,
      schoolStudentLedger,
      schoolCertificates.length,
      setActiveSession,
    ]
  );

  const createInvoice = useCallback(
    async (invoice: Omit<Invoice, 'id' | 'schoolId' | 'status'>) => {
      const newInv: Invoice = {
        ...invoice,
        id: generateId('inv'),
        schoolId: activeSchool.id,
        status: 'pending',
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/invoices`, newInv.id), newInv);
      } else {
        setState((prev) => ({ ...prev, invoices: [newInv, ...prev.invoices] }));
      }
    },
    [mode, activeSchool.id]
  );

  const bulkCreateInvoices = useCallback(
    async (input: { batchId: string; planId: string; dueDate: string }) => {
      const plan = schoolFeePlans.find((p) => p.id === input.planId);
      const batch = schoolBatches.find((b) => b.id === input.batchId);
      if (!plan || !batch) return 0;

      const batchStudents = schoolStudents.filter(
        (s) => s.batchId === input.batchId && s.status === 'active'
      );
      if (batchStudents.length === 0) return 0;

      const created: Invoice[] = batchStudents.map((stu) => ({
        id: generateId('inv'),
        schoolId: activeSchool.id,
        studentId: stu.id,
        studentName: stu.name,
        batchName: batch.name,
        planTitle: plan.title,
        ...(plan.items?.length ? { items: plan.items } : {}),
        ...(stu.parentUid ? { parentUid: stu.parentUid } : {}),
        amount: plan.amount,
        dueDate: input.dueDate,
        status: 'pending',
      }));

      if (mode === 'firebase' && db) {
        await Promise.all(
          created.map((inv) =>
            setDoc(doc(db!, `schools/${activeSchool.id}/invoices`, inv.id), inv)
          )
        );
      } else {
        setState((prev) => ({
          ...prev,
          invoices: [...created, ...prev.invoices],
        }));
      }
      return created.length;
    },
    [mode, activeSchool.id, schoolFeePlans, schoolBatches, schoolStudents]
  );

  const markInvoicePaid = useCallback(
    async (
      invoiceId: string,
      paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay',
      paymentRef?: string
    ) => {
      const paidAt = new Date().toISOString().slice(0, 10);
      const receiptNo = `RCP-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const existing = schoolInvoices.find((i) => i.id === invoiceId);
      const fullAmt = existing?.amount || 0;
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/invoices`, invoiceId), {
          status: 'paid',
          paidAmount: fullAmt,
          paidAt,
          paymentMode,
          receiptNo,
          ...(paymentRef ? { paymentRef } : {}),
        });
      } else {
        setState((prev) => ({
          ...prev,
          invoices: prev.invoices.map((inv) =>
            inv.id === invoiceId
              ? {
                  ...inv,
                  status: 'paid',
                  paidAmount: inv.amount,
                  paidAt,
                  paymentMode,
                  receiptNo,
                  paymentRef,
                }
              : inv
          ),
        }));
      }
    },
    [mode, activeSchool.id, schoolInvoices]
  );

  const collectAdvanceFee = useCallback(
    async (input: {
      studentId: string;
      title: string;
      amount: number;
      paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay';
    }) => {
      const stu = schoolStudents.find((s) => s.id === input.studentId);
      if (!stu || input.amount <= 0) return null;
      const batch = schoolBatches.find((b) => b.id === stu.batchId);
      const paidAt = new Date().toISOString().slice(0, 10);
      const receiptNo = `RCP-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const inv: Invoice = {
        id: generateId('inv_adv'),
        schoolId: activeSchool.id,
        studentId: stu.id,
        studentName: stu.name,
        batchName: batch?.name || 'General',
        planTitle: input.title.trim() || 'Advance Fee',
        items: [{ label: input.title.trim() || 'Advance Fee', amount: input.amount }],
        amount: input.amount,
        paidAmount: input.amount,
        dueDate: paidAt,
        status: 'paid',
        paidAt,
        paymentMode: input.paymentMode,
        receiptNo,
        payments: [
          {
            amount: input.amount,
            date: paidAt,
            mode: input.paymentMode,
            receiptNo,
          },
        ],
        ...(stu.parentUid ? { parentUid: stu.parentUid } : {}),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/invoices`, inv.id), inv);
      } else {
        setState((prev) => ({ ...prev, invoices: [inv, ...prev.invoices] }));
      }
      return inv;
    },
    [mode, activeSchool.id, schoolStudents, schoolBatches]
  );

  const collectFeePayment = useCallback(
    async (
      invoiceId: string,
      amountPaid: number,
      paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay'
    ) => {
      const existing = schoolInvoices.find((i) => i.id === invoiceId);
      if (!existing || amountPaid <= 0) return;

      const prevPaid =
        existing.paidAmount ?? (existing.status === 'paid' ? existing.amount : 0);
      const nextPaid = Math.min(existing.amount, prevPaid + amountPaid);
      const nextStatus = nextPaid >= existing.amount ? 'paid' : 'partial';
      const paidAt = new Date().toISOString().slice(0, 10);
      const receiptNo = `RCP-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const entry = {
        amount: Math.min(amountPaid, existing.amount - prevPaid),
        date: paidAt,
        mode: paymentMode,
        receiptNo,
      };
      const nextPayments = [...(existing.payments || []), entry];

      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/invoices`, invoiceId), {
          paidAmount: nextPaid,
          payments: nextPayments,
          status: nextStatus,
          paidAt,
          paymentMode,
          receiptNo,
        });
      } else {
        setState((prev) => ({
          ...prev,
          invoices: prev.invoices.map((inv) =>
            inv.id === invoiceId
              ? {
                  ...inv,
                  paidAmount: nextPaid,
                  payments: nextPayments,
                  status: nextStatus,
                  paidAt,
                  paymentMode,
                  receiptNo,
                }
              : inv
          ),
        }));
      }
    },
    [mode, activeSchool.id, schoolInvoices]
  );

  const addNotice = useCallback(
    async (notice: Omit<Notice, 'id' | 'schoolId' | 'createdAt' | 'createdBy'>) => {
      const newNotice: Notice = {
        ...notice,
        id: generateId('not'),
        schoolId: activeSchool.id,
        createdAt: new Date().toISOString().slice(0, 10),
        createdBy: currentUser.name,
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/notices`, newNotice.id), newNotice);
      } else {
        setState((prev) => ({ ...prev, notices: [newNotice, ...prev.notices] }));
      }
    },
    [mode, activeSchool.id, currentUser.name]
  );

  const deleteNotice = useCallback(
    async (id: string) => {
      if (mode === 'firebase' && db) {
        await deleteDoc(doc(db, `schools/${activeSchool.id}/notices`, id));
      } else {
        setState((prev) => ({
          ...prev,
          notices: prev.notices.filter((n) => n.id !== id),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const seedTestData = useCallback(async () => {
    const sid = activeSchool.id;
    const today = new Date().toISOString().slice(0, 10);

    const seedBatches: Batch[] = [
      { id: 'batch_prep', schoolId: sid, name: 'Prep', ageGroup: '1.8 – 2.5 yrs', teacherName: 'Priya Kulkarni', capacity: 15 },
      { id: 'batch_nursery', schoolId: sid, name: 'Nursery', ageGroup: '2.5 – 3.5 yrs', teacherName: 'Sneha Joshi', capacity: 20 },
      { id: 'batch_lkg', schoolId: sid, name: 'LKG', ageGroup: '3.5 – 4.5 yrs', teacherName: 'Meera Patil', capacity: 22 },
      { id: 'batch_ukg', schoolId: sid, name: 'UKG', ageGroup: '4.5 – 5.5 yrs', teacherName: 'Kavita Deshpande', capacity: 22 },
      { id: 'batch_class1', schoolId: sid, name: 'Class 1', ageGroup: '5.5 – 6.5 yrs', teacherName: 'Ritu Verma', capacity: 25 },
    ];

    const seedStudents: Student[] = [
      {
        id: 'stu_prep_1', schoolId: sid, admissionNo: 'KN-001', feePlanId: 'plan_prep', name: 'Aarav Sharma', dob: '2024-05-14', gender: 'boy', bloodGroup: 'O+', batchId: 'batch_prep',
        parentName: 'Rohan Sharma', parentPhone: '+91 98230 99881',
        authorizedPickups: [{ name: 'Rohan Sharma', relation: 'Father', phone: '+91 98230 99881' }, { name: 'Neha Sharma', relation: 'Mother', phone: '+91 98230 99882' }],
        medicalNotes: 'No allergies', status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_prep_2', schoolId: sid, admissionNo: 'KN-002', feePlanId: 'plan_prep', name: 'Diya Kulkarni', dob: '2024-07-03', gender: 'girl', bloodGroup: 'A+', batchId: 'batch_prep',
        parentName: 'Sagar Kulkarni', parentPhone: '+91 98810 77665',
        authorizedPickups: [{ name: 'Sagar Kulkarni', relation: 'Father', phone: '+91 98810 77665' }],
        status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_nur_1', schoolId: sid, admissionNo: 'KN-003', feePlanId: 'plan_nursery', name: 'Ananya Verma', dob: '2023-04-20', gender: 'girl', bloodGroup: 'B+', batchId: 'batch_nursery',
        parentName: 'Amit Verma', parentPhone: '+91 97650 12345',
        authorizedPickups: [{ name: 'Amit Verma', relation: 'Father', phone: '+91 97650 12345' }, { name: 'Pooja Verma', relation: 'Mother', phone: '+91 97650 12346' }],
        medicalNotes: 'Mild peanut allergy', status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_nur_2', schoolId: sid, admissionNo: 'KN-004', feePlanId: 'plan_nursery', name: 'Vivaan Joshi', dob: '2023-06-11', gender: 'boy', bloodGroup: 'AB+', batchId: 'batch_nursery',
        parentName: 'Nikhil Joshi', parentPhone: '+91 98220 44112',
        authorizedPickups: [{ name: 'Nikhil Joshi', relation: 'Father', phone: '+91 98220 44112' }],
        status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_lkg_1', schoolId: sid, admissionNo: 'KN-005', feePlanId: 'plan_lkg', name: 'Kabir Nair', dob: '2022-05-11', gender: 'boy', bloodGroup: 'O+', batchId: 'batch_lkg',
        parentName: 'Deepak Nair', parentPhone: '+91 99220 54321',
        authorizedPickups: [{ name: 'Deepak Nair', relation: 'Father', phone: '+91 99220 54321' }],
        status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_lkg_2', schoolId: sid, admissionNo: 'KN-006', feePlanId: 'plan_lkg', name: 'Sara Khan', dob: '2022-08-22', gender: 'girl', bloodGroup: 'A+', batchId: 'batch_lkg',
        parentName: 'Imran Khan', parentPhone: '+91 98901 22334',
        authorizedPickups: [{ name: 'Imran Khan', relation: 'Father', phone: '+91 98901 22334' }],
        status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_ukg_1', schoolId: sid, admissionNo: 'KN-007', feePlanId: 'plan_ukg', name: 'Ishaan Patel', dob: '2021-04-18', gender: 'boy', bloodGroup: 'B+', batchId: 'batch_ukg',
        parentName: 'Hitesh Patel', parentPhone: '+91 98225 66778',
        authorizedPickups: [{ name: 'Hitesh Patel', relation: 'Father', phone: '+91 98225 66778' }],
        status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_ukg_2', schoolId: sid, admissionNo: 'KN-008', feePlanId: 'plan_ukg', name: 'Meera Iyer', dob: '2021-09-09', gender: 'girl', bloodGroup: 'O-', batchId: 'batch_ukg',
        parentName: 'Suresh Iyer', parentPhone: '+91 97660 88990',
        authorizedPickups: [{ name: 'Suresh Iyer', relation: 'Father', phone: '+91 97660 88990' }],
        status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_c1_1', schoolId: sid, admissionNo: 'KN-009', feePlanId: 'plan_class1', name: 'Arjun Deshmukh', dob: '2020-03-15', gender: 'boy', bloodGroup: 'B+', batchId: 'batch_class1',
        parentName: 'Pravin Deshmukh', parentPhone: '+91 98231 55443',
        authorizedPickups: [{ name: 'Pravin Deshmukh', relation: 'Father', phone: '+91 98231 55443' }],
        status: 'active', enrolledAt: today,
      },
      {
        id: 'stu_c1_2', schoolId: sid, admissionNo: 'KN-010', feePlanId: 'plan_class1', name: 'Kavya Rao', dob: '2020-07-28', gender: 'girl', bloodGroup: 'A+', batchId: 'batch_class1',
        parentName: 'Ramesh Rao', parentPhone: '+91 98451 99001',
        authorizedPickups: [{ name: 'Ramesh Rao', relation: 'Father', phone: '+91 98451 99001' }],
        status: 'active', enrolledAt: today,
      },
    ];

    const seedEnquiries: Enquiry[] = [
      { id: 'enq_seed_1', schoolId: sid, childName: 'Vihaan Gupta', childAge: '2.2 yrs', parentName: 'Siddharth Gupta', phone: '+91 98900 11122', preferredBatch: 'Prep', source: 'Walk-in', stage: 'visited', followUpDate: today, notes: 'Liked outdoor play area.', createdAt: today },
      { id: 'enq_seed_2', schoolId: sid, childName: 'Myra Patel', childAge: '3.0 yrs', parentName: 'Komal Patel', phone: '+91 98221 33445', preferredBatch: 'Nursery', source: 'Instagram', stage: 'new', followUpDate: today, notes: 'Requested quarterly fee structure.', createdAt: today },
      { id: 'enq_seed_3', schoolId: sid, childName: 'Reyansh Rao', childAge: '4.0 yrs', parentName: 'Prakash Rao', phone: '+91 97640 55667', preferredBatch: 'LKG', source: 'Parent Referral', stage: 'follow_up', followUpDate: today, notes: 'Ready for admission form.', createdAt: today },
      { id: 'enq_seed_4', schoolId: sid, childName: 'Advait Menon', childAge: '5.8 yrs', parentName: 'Rajesh Menon', phone: '+91 98112 77889', preferredBatch: 'Class 1', source: 'Google', stage: 'new', followUpDate: today, notes: 'Enquired about Class 1 syllabus & transport.', createdAt: today },
    ];

    const seedAttendance: DailyAttendance[] = [
      {
        id: `${today}_batch_prep`,
        schoolId: sid,
        date: today,
        batchId: 'batch_prep',
        records: {
          stu_prep_1: { studentId: 'stu_prep_1', status: 'present', checkInTime: '09:10 AM' },
          stu_prep_2: { studentId: 'stu_prep_2', status: 'present', checkInTime: '09:18 AM' },
        },
      },
      {
        id: `${today}_batch_nursery`,
        schoolId: sid,
        date: today,
        batchId: 'batch_nursery',
        records: {
          stu_nur_1: { studentId: 'stu_nur_1', status: 'present', checkInTime: '09:05 AM' },
          stu_nur_2: { studentId: 'stu_nur_2', status: 'late', checkInTime: '09:42 AM' },
        },
      },
    ];

    const seedLogs: DailyLog[] = [
      { id: 'log_seed_1', schoolId: sid, studentId: 'stu_prep_1', studentName: 'Aarav Sharma', batchId: 'batch_prep', date: today, meals: 'Finished banana & poha bowl', napTime: '12:30 PM – 02:00 PM', mood: 'happy', activities: 'Finger painting & circle time rhymes', notes: 'Shared blocks with friends!', photoUrls: [], createdBy: currentUser.name, createdAt: today },
      { id: 'log_seed_2', schoolId: sid, studentId: 'stu_nur_1', studentName: 'Ananya Verma', batchId: 'batch_nursery', date: today, meals: 'Ate 75% lunch box', napTime: '01:00 PM – 02:15 PM', mood: 'energetic', activities: 'Alphabet tracing & sand pit play', notes: 'Very active in story time.', photoUrls: [], createdBy: currentUser.name, createdAt: today },
      { id: 'log_seed_3', schoolId: sid, studentId: 'stu_lkg_1', studentName: 'Kabir Nair', batchId: 'batch_lkg', date: today, meals: 'Finished full tiffin', napTime: 'No nap', mood: 'calm', activities: 'Phonics blending & number puzzles', notes: 'Completed worksheet neatly.', photoUrls: [], createdBy: currentUser.name, createdAt: today },
      { id: 'log_seed_4', schoolId: sid, studentId: 'stu_ukg_1', studentName: 'Ishaan Patel', batchId: 'batch_ukg', date: today, meals: 'Finished lunch & fruit', napTime: 'No nap', mood: 'happy', activities: 'Sight words reading & addition games', notes: 'Helped organize classroom books.', photoUrls: [], createdBy: currentUser.name, createdAt: today },
      { id: 'log_seed_5', schoolId: sid, studentId: 'stu_c1_1', studentName: 'Arjun Deshmukh', batchId: 'batch_class1', date: today, meals: 'Finished lunch', napTime: 'No nap', mood: 'energetic', activities: 'EVS plant project & mental math', notes: 'Great participation in quiz!', photoUrls: [], createdBy: currentUser.name, createdAt: today },
    ];

    const seedPlans: FeePlan[] = [
      {
        id: 'plan_prep', schoolId: sid, title: 'Prep Quarterly Package', amount: 11000, frequency: 'quarterly', batchId: 'batch_prep',
        items: [{ label: 'Tuition Fee', amount: 9000 }, { label: 'Activity & Craft Kit', amount: 2000 }],
      },
      {
        id: 'plan_nursery', schoolId: sid, title: 'Nursery Quarterly Package', amount: 12500, frequency: 'quarterly', batchId: 'batch_nursery',
        items: [{ label: 'Tuition Fee', amount: 10500 }, { label: 'Activity & Craft Kit', amount: 2000 }],
      },
      {
        id: 'plan_lkg', schoolId: sid, title: 'LKG Quarterly Package', amount: 14000, frequency: 'quarterly', batchId: 'batch_lkg',
        items: [{ label: 'Tuition Fee', amount: 11500 }, { label: 'Books & Workbooks', amount: 1500 }, { label: 'Activity Fee', amount: 1000 }],
      },
      {
        id: 'plan_ukg', schoolId: sid, title: 'UKG Quarterly Package', amount: 15000, frequency: 'quarterly', batchId: 'batch_ukg',
        items: [{ label: 'Tuition Fee', amount: 12500 }, { label: 'Books & Workbooks', amount: 1500 }, { label: 'Activity Fee', amount: 1000 }],
      },
      {
        id: 'plan_class1', schoolId: sid, title: 'Class 1 Quarterly Package', amount: 16500, frequency: 'quarterly', batchId: 'batch_class1',
        items: [{ label: 'Tuition Fee', amount: 13500 }, { label: 'Books & Lab Kit', amount: 2000 }, { label: 'Computer & Sports', amount: 1000 }],
      },
      {
        id: 'plan_prep_monthly', schoolId: sid, title: 'Prep Monthly Tuition', amount: 4000, frequency: 'monthly', batchId: 'batch_prep',
        items: [{ label: 'Monthly Tuition', amount: 3500 }, { label: 'Activity Fee', amount: 500 }],
      },
    ];

    const seedInvoices: Invoice[] = [
      { id: 'inv_seed_1', schoolId: sid, studentId: 'stu_prep_1', studentName: 'Aarav Sharma', batchName: 'Prep', planTitle: 'Prep Monthly Tuition (December 2026)', items: [{ label: 'Monthly Tuition', amount: 3500 }, { label: 'Activity Fee', amount: 500 }], amount: 4000, paidAmount: 4000, dueDate: '2026-12-10', status: 'paid', paidAt: '2026-12-08', paymentMode: 'UPI', receiptNo: 'RCP-2026-1001' },
      { id: 'inv_seed_1b', schoolId: sid, studentId: 'stu_prep_1', studentName: 'Aarav Sharma', batchName: 'Prep', planTitle: 'Prep Monthly Tuition (January 2027)', items: [{ label: 'Monthly Tuition', amount: 3500 }, { label: 'Activity Fee', amount: 500 }], amount: 4000, paidAmount: 2000, dueDate: '2027-01-10', status: 'partial', paidAt: today, paymentMode: 'Cash', receiptNo: 'RCP-2026-1009', payments: [{ amount: 2000, date: today, mode: 'Cash', receiptNo: 'RCP-2026-1009' }] },
      { id: 'inv_seed_1c', schoolId: sid, studentId: 'stu_prep_1', studentName: 'Aarav Sharma', batchName: 'Prep', planTitle: 'Prep Monthly Tuition (February 2027)', items: [{ label: 'Monthly Tuition', amount: 3500 }, { label: 'Activity Fee', amount: 500 }], amount: 4000, paidAmount: 0, dueDate: '2027-02-10', status: 'pending' },
      { id: 'inv_seed_2', schoolId: sid, studentId: 'stu_prep_2', studentName: 'Diya Kulkarni', batchName: 'Prep', planTitle: 'Prep Monthly Tuition (January 2027)', items: [{ label: 'Monthly Tuition', amount: 3500 }, { label: 'Activity Fee', amount: 500 }], amount: 4000, paidAmount: 0, dueDate: '2027-01-10', status: 'pending' },
      { id: 'inv_seed_3', schoolId: sid, studentId: 'stu_nur_1', studentName: 'Ananya Verma', batchName: 'Nursery', planTitle: 'Nursery Quarterly Package (Q1)', items: seedPlans[1].items, amount: 12500, paidAmount: 0, dueDate: '2027-01-10', status: 'pending' },
      { id: 'inv_seed_4', schoolId: sid, studentId: 'stu_nur_2', studentName: 'Vivaan Joshi', batchName: 'Nursery', planTitle: 'Nursery Quarterly Package (Q1)', items: seedPlans[1].items, amount: 12500, paidAmount: 12500, dueDate: '2026-10-10', status: 'paid', paidAt: '2026-10-09', paymentMode: 'UPI', receiptNo: 'RCP-2026-1003' },
      { id: 'inv_seed_5', schoolId: sid, studentId: 'stu_lkg_1', studentName: 'Kabir Nair', batchName: 'LKG', planTitle: 'LKG Quarterly Package (Q1)', items: seedPlans[2].items, amount: 14000, paidAmount: 14000, dueDate: '2026-10-10', status: 'paid', paidAt: '2026-10-10', paymentMode: 'Card', receiptNo: 'RCP-2026-1002' },
      { id: 'inv_seed_6', schoolId: sid, studentId: 'stu_lkg_2', studentName: 'Sara Khan', batchName: 'LKG', planTitle: 'LKG Quarterly Package (Q1)', items: seedPlans[2].items, amount: 14000, paidAmount: 5000, dueDate: today, status: 'partial', paidAt: today, paymentMode: 'UPI', receiptNo: 'RCP-2026-1010', payments: [{ amount: 5000, date: today, mode: 'UPI', receiptNo: 'RCP-2026-1010' }] },
      { id: 'inv_seed_7', schoolId: sid, studentId: 'stu_ukg_1', studentName: 'Ishaan Patel', batchName: 'UKG', planTitle: 'UKG Quarterly Package (Q1)', items: seedPlans[3].items, amount: 15000, paidAmount: 0, dueDate: '2026-11-15', status: 'overdue' },
      { id: 'inv_seed_8', schoolId: sid, studentId: 'stu_ukg_2', studentName: 'Meera Iyer', batchName: 'UKG', planTitle: 'UKG Quarterly Package (Q1)', items: seedPlans[3].items, amount: 15000, paidAmount: 15000, dueDate: '2026-10-10', status: 'paid', paidAt: '2026-10-07', paymentMode: 'Bank Transfer', receiptNo: 'RCP-2026-1004' },
      { id: 'inv_seed_9', schoolId: sid, studentId: 'stu_c1_1', studentName: 'Arjun Deshmukh', batchName: 'Class 1', planTitle: 'Class 1 Quarterly Package (Q1)', items: seedPlans[4].items, amount: 16500, paidAmount: 0, dueDate: today, status: 'pending' },
      { id: 'inv_seed_10', schoolId: sid, studentId: 'stu_c1_2', studentName: 'Kavya Rao', batchName: 'Class 1', planTitle: 'Class 1 Quarterly Package (Q1)', items: seedPlans[4].items, amount: 16500, paidAmount: 16500, dueDate: '2026-10-10', status: 'paid', paidAt: '2026-10-06', paymentMode: 'UPI', receiptNo: 'RCP-2026-1005' },
    ];

    const seedNotices: Notice[] = [
      { id: 'not_seed_1', schoolId: sid, title: 'Winter Story & Pajama Day', body: 'Prep to Class 1 students may come in comfortable winter attire this Friday for our storytelling & craft morning.', target: 'all', targetLabel: 'All Batches', priority: 'important', createdAt: today, createdBy: currentUser.name },
      { id: 'not_seed_2', schoolId: sid, title: 'Term 2 PTM Schedule', body: 'Parent-Teacher Meetings for Prep, Nursery, LKG, UKG, and Class 1 will be held this Saturday from 10 AM to 1 PM.', target: 'all', targetLabel: 'All Batches', priority: 'normal', createdAt: today, createdBy: currentUser.name },
    ];

    if (mode === 'firebase' && db) {
      await Promise.all([
        ...seedBatches.map((b) => setDoc(doc(db!, `schools/${sid}/batches`, b.id), b)),
        ...seedStudents.map((s) => setDoc(doc(db!, `schools/${sid}/students`, s.id), s)),
        ...seedEnquiries.map((e) => setDoc(doc(db!, `schools/${sid}/enquiries`, e.id), e)),
        ...seedAttendance.map((a) => setDoc(doc(db!, `schools/${sid}/attendance`, a.id), a)),
        ...seedLogs.map((l) => setDoc(doc(db!, `schools/${sid}/dailyLogs`, l.id), l)),
        ...seedPlans.map((p) => setDoc(doc(db!, `schools/${sid}/feePlans`, p.id), p)),
        ...seedInvoices.map((i) => setDoc(doc(db!, `schools/${sid}/invoices`, i.id), i)),
        ...seedNotices.map((n) => setDoc(doc(db!, `schools/${sid}/notices`, n.id), n)),
      ]);
    } else {
      setState((prev) => ({
        ...prev,
        batches: seedBatches,
        students: seedStudents,
        enquiries: seedEnquiries,
        attendance: seedAttendance,
        dailyLogs: seedLogs,
        feePlans: seedPlans,
        invoices: seedInvoices,
        notices: seedNotices,
      }));
    }
  }, [mode, activeSchool.id, currentUser.name]);

  const saveMilestone = useCallback(
    async (
      item: Omit<MilestoneAssessment, 'id' | 'schoolId' | 'updatedAt' | 'updatedBy'> & {
        id?: string;
      }
    ) => {
      const mId = item.id || `${item.studentId}_${item.term.replace(/\s+/g, '')}`;
      const stu = schoolStudents.find((s) => s.id === item.studentId);
      const record: MilestoneAssessment & { parentUid?: string } = {
        ...item,
        id: mId,
        schoolId: activeSchool.id,
        updatedAt: new Date().toISOString().slice(0, 10),
        updatedBy: currentUser.name,
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/milestones`, mId), record);
      } else {
        setState((prev) => ({
          ...prev,
          milestones: [
            record,
            ...(prev.milestones || []).filter((m) => m.id !== mId),
          ],
        }));
      }
    },
    [mode, activeSchool.id, currentUser.name, schoolStudents]
  );

  const addLeaveRequest = useCallback(
    async (req: Omit<LeaveRequest, 'id' | 'schoolId' | 'status' | 'createdAt'>) => {
      const id = generateId('leave');
      const stu = schoolStudents.find((s) => s.id === req.studentId);
      const record: LeaveRequest & { parentUid?: string } = {
        ...req,
        id,
        schoolId: activeSchool.id,
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/leaveRequests`, id), record);
      } else {
        setState((prev) => ({
          ...prev,
          leaveRequests: [record, ...(prev.leaveRequests || [])],
        }));
      }
    },
    [mode, activeSchool.id, schoolStudents]
  );

  const acknowledgeLeaveRequest = useCallback(
    async (id: string) => {
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/leaveRequests`, id), {
          status: 'acknowledged',
        });
      } else {
        setState((prev) => ({
          ...prev,
          leaveRequests: (prev.leaveRequests || []).map((r) =>
            r.id === id ? { ...r, status: 'acknowledged' } : r
          ),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const createPickupPass = useCallback(
    async (
      pass: Omit<PickupPass, 'id' | 'schoolId' | 'pin' | 'used' | 'createdAt'>
    ) => {
      const existing = schoolPickupPasses.find(
        (p) => p.studentId === pass.studentId && p.validDate === pass.validDate
      );
      if (existing) {
        throw new Error(
          `Pickup PIN already generated for ${pass.studentName} on ${pass.validDate} (PIN: ${existing.pin}).`
        );
      }
      const id = generateId('pass');
      const pin = String(Math.floor(1000 + Math.random() * 9000));
      const stu = schoolStudents.find((s) => s.id === pass.studentId);
      const record: PickupPass & { parentUid?: string } = {
        ...pass,
        id,
        schoolId: activeSchool.id,
        pin,
        used: false,
        createdAt: new Date().toISOString().slice(0, 10),
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/pickupPasses`, id), record);
      } else {
        setState((prev) => ({
          ...prev,
          pickupPasses: [record, ...(prev.pickupPasses || [])],
        }));
      }
      return record;
    },
    [mode, activeSchool.id, schoolStudents, schoolPickupPasses]
  );

  const verifyPickupPass = useCallback(
    async (passId: string) => {
      const pass = schoolPickupPasses.find((p) => p.id === passId);
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/pickupPasses`, passId), {
          used: true,
        });
      } else {
        setState((prev) => ({
          ...prev,
          pickupPasses: (prev.pickupPasses || []).map((p) =>
            p.id === passId ? { ...p, used: true } : p
          ),
        }));
      }
      if (pass) {
        const ntf: AppNotification = {
          id: generateId('ntf'),
          schoolId: activeSchool.id,
          title: `Safe Pickup Verified • ${pass.studentName}`,
          body: `${pass.studentName} was released at gate to ${pass.authorizedPerson} (PIN ${pass.pin}).`,
          category: 'pickup',
          targetRole: 'parent',
          studentId: pass.studentId,
          readBy: [currentUser.uid],
          createdAt: new Date().toISOString(),
        };
        if (mode === 'firebase' && db) {
          await setDoc(doc(db, `schools/${activeSchool.id}/notifications`, ntf.id), ntf);
        } else {
          setState((prev) => ({
            ...prev,
            notifications: [ntf, ...(prev.notifications || [])],
          }));
        }
      }
    },
    [mode, activeSchool.id, schoolPickupPasses, currentUser.uid]
  );

  const sendMessage = useCallback(
    async (input: {
      studentId: string;
      studentName: string;
      body: string;
      channelType?: 'class_broadcast' | 'subject_teacher' | 'office_helpdesk';
      channelId?: string;
      channelTitle?: string;
      batchId?: string;
      subject?: string;
    }) => {
      const id = generateId('msg');
      const stu = schoolStudents.find((s) => s.id === input.studentId);
      const record: MessageItem & { parentUid?: string } = {
        id,
        schoolId: activeSchool.id,
        studentId: input.studentId,
        studentName: input.studentName,
        senderUid: currentUser.uid,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        body: input.body.trim(),
        ...(input.channelType ? { channelType: input.channelType } : {}),
        ...(input.channelId ? { channelId: input.channelId } : {}),
        ...(input.channelTitle ? { channelTitle: input.channelTitle } : {}),
        ...(input.batchId ? { batchId: input.batchId } : {}),
        ...(input.subject ? { subject: input.subject } : {}),
        createdAt: new Date().toISOString(),
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/messages`, id), record);
      } else {
        setState((prev) => ({
          ...prev,
          messages: [...(prev.messages || []), record],
        }));
      }
    },
    [mode, activeSchool.id, currentUser, schoolStudents]
  );

  const addEvent = useCallback(
    async (ev: Omit<SchoolEvent, 'id' | 'schoolId'>) => {
      const id = generateId('evt');
      const record: SchoolEvent = { ...ev, id, schoolId: activeSchool.id };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/events`, id), record);
      } else {
        setState((prev) => ({
          ...prev,
          events: [...(prev.events || []), record],
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (mode === 'firebase' && db) {
        await deleteDoc(doc(db, `schools/${activeSchool.id}/events`, id));
      } else {
        setState((prev) => ({
          ...prev,
          events: (prev.events || []).filter((e) => e.id !== id),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const addExpense = useCallback(
    async (exp: Omit<Expense, 'id' | 'schoolId'>) => {
      const id = generateId('exp');
      const record: Expense = { ...exp, id, schoolId: activeSchool.id };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/expenses`, id), record);
      } else {
        setState((prev) => ({
          ...prev,
          expenses: [record, ...(prev.expenses || [])],
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      if (mode === 'firebase' && db) {
        await deleteDoc(doc(db, `schools/${activeSchool.id}/expenses`, id));
      } else {
        setState((prev) => ({
          ...prev,
          expenses: (prev.expenses || []).filter((e) => e.id !== id),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const markStaffAttendance = useCallback(
    async (date: string, uid: string, record: StaffAttendanceRecord) => {
      if (mode === 'firebase' && db) {
        const existing = schoolStaffAttendance.find((a) => a.id === date);
        const updated: DailyStaffAttendance = {
          id: date,
          schoolId: activeSchool.id,
          date,
          records: {
            ...(existing?.records || {}),
            [uid]: record,
          },
        };
        await setDoc(doc(db, `schools/${activeSchool.id}/staffAttendance`, date), updated);
      } else {
        setState((prev) => {
          const existing = (prev.staffAttendance || []).find(
            (a) => a.id === date && a.schoolId === activeSchool.id
          );
          if (existing) {
            return {
              ...prev,
              staffAttendance: prev.staffAttendance.map((a) =>
                a.id === date && a.schoolId === activeSchool.id
                  ? { ...a, records: { ...a.records, [uid]: record } }
                  : a
              ),
            };
          }
          const created: DailyStaffAttendance = {
            id: date,
            schoolId: activeSchool.id,
            date,
            records: { [uid]: record },
          };
          return {
            ...prev,
            staffAttendance: [...(prev.staffAttendance || []), created],
          };
        });
      }
    },
    [mode, activeSchool.id, schoolStaffAttendance]
  );

  const createStaffPayroll = useCallback(
    async (pay: Omit<StaffPayroll, 'id' | 'schoolId' | 'status'>) => {
      const id = generateId('pay');
      const record: StaffPayroll = {
        ...pay,
        id,
        schoolId: activeSchool.id,
        status: 'pending',
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/staffPayroll`, id), record);
      } else {
        setState((prev) => ({
          ...prev,
          staffPayroll: [record, ...(prev.staffPayroll || [])],
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const markPayrollPaid = useCallback(
    async (id: string) => {
      const paidAt = new Date().toISOString().slice(0, 10);
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/staffPayroll`, id), {
          status: 'paid',
          paidAt,
        });
      } else {
        setState((prev) => ({
          ...prev,
          staffPayroll: (prev.staffPayroll || []).map((p) =>
            p.id === id ? { ...p, status: 'paid', paidAt } : p
          ),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const issueCertificate = useCallback(
    async (
      cert: Omit<Certificate, 'id' | 'schoolId' | 'certificateNo' | 'issuedBy'>
    ) => {
      const id = generateId('cert');
      const certificateNo = `CERT-${new Date().getFullYear()}-${String(
        schoolCertificates.length + 1
      ).padStart(3, '0')}`;
      const stu = schoolStudents.find((s) => s.id === cert.studentId);
      const record: Certificate & { parentUid?: string } = {
        ...cert,
        id,
        schoolId: activeSchool.id,
        certificateNo,
        issuedBy: currentUser.name,
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      };
      if (mode === 'firebase' && db) {
        await setDoc(doc(db, `schools/${activeSchool.id}/certificates`, id), record);
      } else {
        setState((prev) => ({
          ...prev,
          certificates: [record, ...(prev.certificates || [])],
        }));
      }
      return record;
    },
    [mode, activeSchool.id, currentUser.name, schoolCertificates.length, schoolStudents]
  );

  const deleteCertificate = useCallback(
    async (id: string) => {
      if (mode === 'firebase' && db) {
        await deleteDoc(doc(db, `schools/${activeSchool.id}/certificates`, id));
      } else {
        setState((prev) => ({
          ...prev,
          certificates: (prev.certificates || []).filter((c) => c.id !== id),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const pushNotification = useCallback(
    async (
      notif: Omit<AppNotification, 'id' | 'schoolId' | 'readBy' | 'createdAt'>
    ) => {
      const record: AppNotification = {
        ...notif,
        id: generateId('ntf'),
        schoolId: activeSchool.id,
        readBy: [currentUser.uid],
        createdAt: new Date().toISOString(),
      };
      if (mode === 'firebase' && db) {
        await setDoc(
          doc(db, `schools/${activeSchool.id}/notifications`, record.id),
          record
        );
      } else {
        setState((prev) => ({
          ...prev,
          notifications: [record, ...(prev.notifications || [])],
        }));
      }
    },
    [mode, activeSchool.id, currentUser.uid]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      const target = schoolNotifications.find((n) => n.id === id);
      if (!target) return;
      const readBy = Array.from(new Set([...(target.readBy || []), currentUser.uid]));
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/notifications`, id), {
          readBy,
        });
      } else {
        setState((prev) => ({
          ...prev,
          notifications: (prev.notifications || []).map((n) =>
            n.id === id ? { ...n, readBy } : n
          ),
        }));
      }
    },
    [mode, activeSchool.id, currentUser.uid, schoolNotifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = schoolNotifications.filter(
      (n) => !(n.readBy || []).includes(currentUser.uid)
    );
    if (mode === 'firebase' && db) {
      await Promise.all(
        unread.map((n) =>
          updateDoc(doc(db!, `schools/${activeSchool.id}/notifications`, n.id), {
            readBy: Array.from(new Set([...(n.readBy || []), currentUser.uid])),
          })
        )
      );
    } else {
      setState((prev) => ({
        ...prev,
        notifications: (prev.notifications || []).map((n) => ({
          ...n,
          readBy: Array.from(new Set([...(n.readBy || []), currentUser.uid])),
        })),
      }));
    }
  }, [mode, activeSchool.id, currentUser.uid, schoolNotifications]);

  const generateStudentLedger = useCallback(
    async (studentId: string, planId: string, session = '2026-2027') => {
      const stu = schoolStudents.find((s) => s.id === studentId);
      const plan = schoolFeePlans.find((p) => p.id === planId);
      if (!stu || !plan) return;
      const batch = schoolBatches.find((b) => b.id === stu.batchId);
      const rows = build12MonthLedgerForStudent({
        schoolId: activeSchool.id,
        student: stu,
        batchName: batch?.name || 'General',
        plan,
        session,
      });
      if (mode === 'firebase' && db) {
        await Promise.all(
          rows.map((r) =>
            setDoc(doc(db!, `schools/${activeSchool.id}/studentLedger`, r.id), r)
          )
        );
      } else {
        setState((prev) => {
          const existingIds = new Set(rows.map((r) => r.id));
          return {
            ...prev,
            studentLedger: [
              ...rows,
              ...(prev.studentLedger || []).filter((l) => !existingIds.has(l.id)),
            ],
          };
        });
      }
    },
    [mode, activeSchool.id, schoolStudents, schoolFeePlans, schoolBatches]
  );

  const collectLedgerPayment = useCallback(
    async (
      ledgerId: string,
      amountPaid: number,
      paymentMode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay',
      lateFee?: number,
      discount?: number
    ) => {
      const targetRow = schoolStudentLedger.find((r) => r.id === ledgerId);
      if (!targetRow || amountPaid <= 0) return;

      const paidDate = new Date().toISOString().slice(0, 10);
      const receiptNo = `RCP-${new Date().getFullYear()}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;

      // Sort all months for this student chronologically (Apr -> Mar)
      const stuRows = schoolStudentLedger
        .filter((r) => r.studentId === targetRow.studentId)
        .slice()
        .sort((a, b) => a.monthKey.localeCompare(b.monthKey));

      let remainingToAllocate = Number(amountPaid);
      const updatedMap = new Map<string, Partial<StudentLedgerMonth>>();

      for (const r of stuRows) {
        if (remainingToAllocate <= 0) break;
        const isTarget = r.id === ledgerId;
        const nextLate = isTarget && lateFee !== undefined ? lateFee : r.lateFee;
        const nextDisc = isTarget && discount !== undefined ? discount : r.discount;
        const extras = (r.extraItems || []).reduce((s, e) => s + e.amount, 0);
        const ownCharges = Math.max(
          0,
          r.admissionFee +
            r.transportFee +
            r.daycareFee +
            r.monthlyFee +
            r.otherFee +
            extras +
            nextLate -
            nextDisc
        );
        const alreadyPaid = Number(r.paidAmount || 0);
        const ownUnpaid = Math.max(0, ownCharges - alreadyPaid);

        if (ownUnpaid <= 0 && !isTarget) continue;

        const alloc =
          r.id === stuRows[stuRows.length - 1].id
            ? remainingToAllocate
            : Math.min(remainingToAllocate, ownUnpaid);

        if (alloc <= 0 && !(isTarget && (nextLate !== r.lateFee || nextDisc !== r.discount))) {
          continue;
        }

        const nextPaid = alreadyPaid + alloc;
        const status: StudentLedgerMonth['status'] =
          nextPaid >= ownCharges ? 'paid' : nextPaid > 0 ? 'partial' : 'pending';
        const payments = [
          ...(r.payments || []),
          ...(alloc > 0
            ? [{ amount: alloc, date: paidDate, mode: paymentMode, receiptNo }]
            : []),
        ];

        updatedMap.set(r.id, {
          paidAmount: nextPaid,
          lateFee: nextLate,
          discount: nextDisc,
          status,
          receiptNo,
          paidAt: paidDate,
          paymentMode,
          payments,
        });
        remainingToAllocate -= alloc;
      }

      if (mode === 'firebase' && db) {
        await Promise.all(
          Array.from(updatedMap.entries()).map(([id, upd]) =>
            updateDoc(doc(db!, `schools/${activeSchool.id}/studentLedger`, id), upd)
          )
        );
      } else {
        setState((prev) => ({
          ...prev,
          studentLedger: (prev.studentLedger || []).map((r) => {
            const upd = updatedMap.get(r.id);
            return upd ? { ...r, ...upd } : r;
          }),
        }));
      }

      await pushNotification({
        title: `Fee Receipt ${receiptNo}`,
        body: `₹${amountPaid.toLocaleString('en-IN')} received for ${targetRow.studentName} (${targetRow.monthLabel}) via ${paymentMode}.`,
        category: 'fee',
        targetRole: 'parent',
        studentId: targetRow.studentId,
      });
    },
    [mode, activeSchool.id, schoolStudentLedger, pushNotification]
  );

  const addLedgerExtraItem = useCallback(
    async (ledgerId: string, item: Omit<LedgerExtraItem, 'id' | 'addedAt'>) => {
      const row = schoolStudentLedger.find((r) => r.id === ledgerId);
      if (!row) return;
      const entry: LedgerExtraItem = {
        ...item,
        id: generateId('ext'),
        addedAt: new Date().toISOString().slice(0, 10),
      };
      const extraItems = [...(row.extraItems || []), entry];
      if (mode === 'firebase' && db) {
        await updateDoc(
          doc(db, `schools/${activeSchool.id}/studentLedger`, ledgerId),
          { extraItems }
        );
      } else {
        setState((prev) => ({
          ...prev,
          studentLedger: (prev.studentLedger || []).map((r) =>
            r.id === ledgerId ? { ...r, extraItems } : r
          ),
        }));
      }
    },
    [mode, activeSchool.id, schoolStudentLedger]
  );

  const sendFeeReminder = useCallback(
    async (ledgerId: string) => {
      const row = schoolStudentLedger.find((r) => r.id === ledgerId);
      if (!row) return;
      await pushNotification({
        title: `Fee Reminder • ${row.monthLabel}`,
        body: `Friendly reminder: Fee for ${row.studentName} (${row.monthLabel}, due ${row.dueDate}) is pending.`,
        category: 'fee',
        targetRole: 'parent',
        studentId: row.studentId,
      });
    },
    [schoolStudentLedger, pushNotification]
  );

  const addVisitorPass = useCallback(
    async (
      pass: Omit<VisitorPass, 'id' | 'schoolId' | 'date' | 'checkInTime' | 'status'>
    ) => {
      const now = new Date();
      const record: VisitorPass = {
        ...pass,
        id: generateId('vis'),
        schoolId: activeSchool.id,
        date: now.toISOString().slice(0, 10),
        checkInTime: now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        status: 'inside',
      };
      if (mode === 'firebase' && db) {
        await setDoc(
          doc(db, `schools/${activeSchool.id}/visitors`, record.id),
          record
        );
      } else {
        setState((prev) => ({
          ...prev,
          visitors: [record, ...(prev.visitors || [])],
        }));
      }
      return record;
    },
    [mode, activeSchool.id]
  );

  const checkOutVisitor = useCallback(
    async (visitorId: string) => {
      const checkOutTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/visitors`, visitorId), {
          status: 'checked_out',
          checkOutTime,
        });
      } else {
        setState((prev) => ({
          ...prev,
          visitors: (prev.visitors || []).map((v) =>
            v.id === visitorId
              ? { ...v, status: 'checked_out', checkOutTime }
              : v
          ),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const addGalleryItem = useCallback(
    async (
      item: Omit<GalleryItem, 'id' | 'schoolId' | 'createdAt' | 'createdBy'>
    ) => {
      const record: GalleryItem = {
        ...item,
        id: generateId('gal'),
        schoolId: activeSchool.id,
        createdAt: new Date().toISOString().slice(0, 10),
        createdBy: currentUser.name,
      };
      if (mode === 'firebase' && db) {
        await setDoc(
          doc(db, `schools/${activeSchool.id}/gallery`, record.id),
          record
        );
      } else {
        setState((prev) => ({
          ...prev,
          gallery: [record, ...(prev.gallery || [])],
        }));
      }
      await pushNotification({
        title: `New Activity Photo: ${item.title}`,
        body:
          item.targetType === 'student'
            ? `Shared for ${item.studentName || 'your child'}.`
            : item.targetType === 'batch'
            ? `Shared with ${item.batchName || 'class'}.`
            : 'Shared with the entire school.',
        category: 'gallery',
        targetRole: 'parent',
        ...(item.studentId ? { studentId: item.studentId } : {}),
      });
    },
    [mode, activeSchool.id, currentUser.name, pushNotification]
  );

  const deleteGalleryItem = useCallback(
    async (id: string) => {
      if (mode === 'firebase' && db) {
        await deleteDoc(doc(db, `schools/${activeSchool.id}/gallery`, id));
      } else {
        setState((prev) => ({
          ...prev,
          gallery: (prev.gallery || []).filter((g) => g.id !== id),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const addInventoryItem = useCallback(
    async (item: Omit<InventoryItem, 'id' | 'schoolId'>) => {
      const record: InventoryItem = {
        ...item,
        id: generateId('invt'),
        schoolId: activeSchool.id,
      };
      if (mode === 'firebase' && db) {
        await setDoc(
          doc(db, `schools/${activeSchool.id}/inventory`, record.id),
          record
        );
      } else {
        setState((prev) => ({
          ...prev,
          inventory: [record, ...(prev.inventory || [])],
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const updateInventoryItem = useCallback(
    async (id: string, updates: Partial<InventoryItem>) => {
      if (mode === 'firebase' && db) {
        await updateDoc(doc(db, `schools/${activeSchool.id}/inventory`, id), updates);
      } else {
        setState((prev) => ({
          ...prev,
          inventory: (prev.inventory || []).map((i) =>
            i.id === id ? { ...i, ...updates } : i
          ),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const deleteInventoryItem = useCallback(
    async (id: string) => {
      if (mode === 'firebase' && db) {
        await deleteDoc(doc(db, `schools/${activeSchool.id}/inventory`, id));
      } else {
        setState((prev) => ({
          ...prev,
          inventory: (prev.inventory || []).filter((i) => i.id !== id),
        }));
      }
    },
    [mode, activeSchool.id]
  );

  const issueInventoryToStudent = useCallback(
    async (input: {
      itemId: string;
      quantity: number;
      studentId: string;
      monthKey: string;
      addToLedger: boolean;
    }) => {
      const item = schoolInventory.find((i) => i.id === input.itemId);
      const stu = schoolStudents.find((s) => s.id === input.studentId);
      if (!item || !stu) return;
      const totalAmount = Number(item.unitPrice) * Number(input.quantity);
      const newStock = Math.max(0, Number(item.stockQty) - Number(input.quantity));
      await updateInventoryItem(item.id, { stockQty: newStock });

      const issueRecord: InventoryIssue = {
        id: generateId('iss'),
        schoolId: activeSchool.id,
        itemId: item.id,
        itemName: item.name,
        quantity: input.quantity,
        totalAmount,
        studentId: stu.id,
        studentName: stu.name,
        monthKey: input.monthKey,
        addedToLedger: input.addToLedger,
        issuedAt: new Date().toISOString().slice(0, 10),
        issuedBy: currentUser.name,
      };
      if (mode === 'firebase' && db) {
        await setDoc(
          doc(db, `schools/${activeSchool.id}/inventoryIssues`, issueRecord.id),
          issueRecord
        );
      } else {
        setState((prev) => ({
          ...prev,
          inventoryIssues: [issueRecord, ...(prev.inventoryIssues || [])],
        }));
      }

      if (input.addToLedger) {
        const ledgerId = `${stu.id}_${input.monthKey}`;
        const existing = schoolStudentLedger.find((l) => l.id === ledgerId);
        if (existing) {
          await addLedgerExtraItem(ledgerId, {
            label: `${item.name} ×${input.quantity}`,
            category: 'inventory',
            amount: totalAmount,
          });
        }
      }
    },
    [
      mode,
      activeSchool.id,
      currentUser.name,
      schoolInventory,
      schoolStudents,
      schoolStudentLedger,
      updateInventoryItem,
      addLedgerExtraItem,
    ]
  );

  const value: SaaSContextValue = {
    mode,
    loading: !hydrated,
    isAuthenticated: mode === 'demo' || Boolean(firebaseUser),
    currentUser,
    activeSchool,
    activeSession,
    setActiveSession,
    schools: state.schools,
    users: (state.users || []).filter((u) => u.schoolId === activeSchool.id),
    batches: schoolBatches,
    students: schoolStudents,
    enquiries: schoolEnquiries,
    attendance: schoolAttendance,
    dailyLogs: schoolDailyLogs,
    feePlans: schoolFeePlans,
    invoices: schoolInvoices,
    notices: schoolNotices,
    milestones: schoolMilestones,
    leaveRequests: schoolLeaveRequests,
    pickupPasses: schoolPickupPasses,
    messages: schoolMessages,
    events: schoolEvents,
    expenses: schoolExpenses,
    staffAttendance: schoolStaffAttendance,
    staffPayroll: schoolStaffPayroll,
    certificates: schoolCertificates,
    roles: schoolRoles,
    studentLedger: schoolStudentLedger,
    visitors: schoolVisitors,
    gallery: schoolGallery,
    inventory: schoolInventory,
    inventoryIssues: schoolInventoryIssues,
    notifications: schoolNotifications,
    hasPermission,
    switchRole,
    switchSchool,
    resetDemoData,
    signIn,
    signOut,
    addSchool,
    updateSchoolPlanStatus,
    updateSchoolWebsite,
    updateSchoolPaymentConfig,
    updateSchoolReceiptConfig,
    createStaffOrParentUser,
    updateUserRole,
    saveRole,
    deleteRole,
    addBatch,
    updateBatch,
    addEnquiry,
    updateEnquiryStage,
    convertEnquiryToStudent,
    addStudent,
    promoteOrReadmitStudents,
    markAttendance,
    addDailyLog,
    addFeePlan,
    createInvoice,
    bulkCreateInvoices,
    markInvoicePaid,
    collectFeePayment,
    collectAdvanceFee,
    addNotice,
    deleteNotice,
    saveMilestone,
    addLeaveRequest,
    acknowledgeLeaveRequest,
    createPickupPass,
    verifyPickupPass,
    sendMessage,
    addEvent,
    deleteEvent,
    addExpense,
    deleteExpense,
    markStaffAttendance,
    createStaffPayroll,
    markPayrollPaid,
    issueCertificate,
    deleteCertificate,
    generateStudentLedger,
    collectLedgerPayment,
    addLedgerExtraItem,
    sendFeeReminder,
    addVisitorPass,
    checkOutVisitor,
    addGalleryItem,
    deleteGalleryItem,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    issueInventoryToStudent,
    pushNotification,
    markNotificationRead,
    markAllNotificationsRead,
    seedTestData,
  };

  return <SaaSContext.Provider value={value}>{children}</SaaSContext.Provider>;
}

export function useSaaS() {
  const ctx = useContext(SaaSContext);
  if (!ctx) throw new Error('useSaaS must be used within SaaSProvider');
  return ctx;
}
