import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
} from 'firebase/auth';
import {
  collection,
  doc,
  documentId,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, DEFAULT_SCHOOL_ID } from './firebase';
import {
  AppNotification,
  AppUser,
  AttendanceRecord,
  Batch,
  Certificate,
  DailyAttendance,
  DailyLog,
  GalleryItem,
  Invoice,
  LeaveRequest,
  MessageItem,
  MilestoneAssessment,
  Notice,
  PickupPass,
  School,
  SchoolEvent,
  Student,
  StudentLedgerMonth,
  UserRole,
  VisitorPass,
} from './types';

function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function normalizeMobileLogin(input: string): string {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!trimmed.includes('@') && digits.length === 10) {
    return `${digits}@parent.srcpreschool.in`;
  }
  return `${trimmed.toLowerCase()}`;
}

export function countMobileLeaveDays(
  fromDate: string,
  toDate: string,
  events: SchoolEvent[]
): {
  schoolDays: number;
  sundaysExcluded: number;
  holidaysExcluded: number;
  holidayNames: string[];
} {
  if (!fromDate || !/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
    return { schoolDays: 0, sundaysExcluded: 0, holidaysExcluded: 0, holidayNames: [] };
  }
  const endStr =
    toDate && /^\d{4}-\d{2}-\d{2}$/.test(toDate) && toDate >= fromDate
      ? toDate
      : fromDate;
  const holidayEvents = events.filter((e) => e.type === 'holiday');
  const cur = new Date(`${fromDate}T00:00:00`);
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

export interface ComputedLedgerRow extends StudentLedgerMonth {
  prevDues: number;
  extrasTotal: number;
  totalPayable: number;
  remainingBalance: number;
}

export function computeMobileLedger(
  rows: StudentLedgerMonth[]
): ComputedLedgerRow[] {
  const sorted = rows.slice().sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  let runningPrev = 0;
  return sorted.map((r) => {
    const extrasTotal = (r.extraItems || []).reduce(
      (s, e) => s + Number(e.amount || 0),
      0
    );
    const curr =
      Number(r.admissionFee || 0) +
      Number(r.transportFee || 0) +
      Number(r.daycareFee || 0) +
      Number(r.monthlyFee || 0) +
      Number(r.otherFee || 0) +
      extrasTotal +
      Number(r.lateFee || 0) -
      Number(r.discount || 0);
    const prevDues = Math.max(0, runningPrev);
    const totalPayable = Math.max(0, prevDues + curr);
    const remainingBalance = Math.max(0, totalPayable - Number(r.paidAmount || 0));
    runningPrev = remainingBalance;
    return { ...r, prevDues, extrasTotal, totalPayable, remainingBalance };
  });
}

interface MobileContextValue {
  loading: boolean;
  user: AppUser | null;
  school: School | null;
  batches: Batch[];
  students: Student[];
  attendance: DailyAttendance[];
  dailyLogs: DailyLog[];
  invoices: Invoice[];
  studentLedger: StudentLedgerMonth[];
  notices: Notice[];
  gallery: GalleryItem[];
  pickupPasses: PickupPass[];
  visitors: VisitorPass[];
  leaveRequests: LeaveRequest[];
  messages: MessageItem[];
  certificates: Certificate[];
  milestones: MilestoneAssessment[];
  events: SchoolEvent[];
  notifications: AppNotification[];
  signIn: (emailOrPhone: string, password: string, schoolId?: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  markAttendance: (
    date: string,
    batchId: string,
    studentId: string,
    record: AttendanceRecord,
    studentName?: string
  ) => Promise<void>;
  addDailyLog: (
    log: Omit<DailyLog, 'id' | 'schoolId' | 'createdBy'>
  ) => Promise<void>;
  createPickupPass: (
    studentId: string,
    studentName: string,
    authorizedPerson: string,
    validDate: string
  ) => Promise<PickupPass>;
  verifyPickupPass: (passId: string) => Promise<void>;
  addVisitorPass: (pass: {
    phone: string;
    visitorName: string;
    visitorType: string;
    meetTargetName: string;
    purpose: string;
    gateName: string;
  }) => Promise<void>;
  checkOutVisitor: (visitorId: string) => Promise<void>;
  addLeaveRequest: (
    studentId: string,
    studentName: string,
    date: string,
    type: 'leave' | 'medicine',
    notes: string,
    fromDate?: string,
    toDate?: string,
    totalDays?: number
  ) => Promise<void>;
  acknowledgeLeave: (id: string) => Promise<void>;
  sendMessage: (
    studentId: string,
    studentName: string,
    body: string,
    channel?: {
      channelType?: 'class_broadcast' | 'subject_teacher' | 'office_helpdesk';
      channelId?: string;
      channelTitle?: string;
      batchId?: string;
      subject?: string;
    }
  ) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const MobileContext = createContext<MobileContextValue | null>(null);

export function MobileProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [schoolId, setSchoolId] = useState(DEFAULT_SCHOOL_ID);
  const [user, setUser] = useState<AppUser | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<DailyAttendance[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [studentLedger, setStudentLedger] = useState<StudentLedgerMonth[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [pickupPasses, setPickupPasses] = useState<PickupPass[]>([]);
  const [visitors, setVisitors] = useState<VisitorPass[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [milestones, setMilestones] = useState<MilestoneAssessment[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      const token = await fbUser.getIdTokenResult();
      let role = (token.claims.role as UserRole) || 'parent';
      const sid = (token.claims.schoolId as string) || schoolId;
      let name = fbUser.displayName || fbUser.email || 'User';
      let assignedBatchIds: string[] | undefined;
      let linkedStudentIds: string[] | undefined;

      try {
        const snap = await getDoc(doc(db, `schools/${sid}/users`, fbUser.uid));
        if (snap.exists()) {
          const data = snap.data() as Partial<AppUser>;
          if (!token.claims.role && data.role) role = data.role;
          if (data.name) name = data.name;
          if (data.assignedBatchIds) assignedBatchIds = data.assignedBatchIds;
          if (data.linkedStudentIds) linkedStudentIds = data.linkedStudentIds;
        }
      } catch {
        // fallback to claims
      }

      setUser({
        uid: fbUser.uid,
        schoolId: sid,
        role,
        name,
        email: fbUser.email || '',
        assignedBatchIds,
        linkedStudentIds,
      });
      setLoading(false);
    });
    return () => unsub();
  }, [schoolId]);

  useEffect(() => {
    if (!user) return;
    const sid = user.schoolId;
    const isParent = user.role === 'parent';
    const isGatekeeper = user.role === 'gatekeeper';
    const linked = (user.linkedStudentIds || []).slice(0, 10);

    const parentStuQuery =
      linked.length > 0
        ? query(
            collection(db, `schools/${sid}/students`),
            where(documentId(), 'in', linked)
          )
        : query(
            collection(db, `schools/${sid}/students`),
            where('parentUid', '==', user.uid)
          );

    const parentChildQuery = (col: string) =>
      linked.length > 0
        ? query(
            collection(db, `schools/${sid}/${col}`),
            where('studentId', 'in', linked)
          )
        : query(
            collection(db, `schools/${sid}/${col}`),
            where('parentUid', '==', user.uid)
          );

    const unsubs = [
      onSnapshot(doc(db, 'schools', sid), (snap) => {
        if (snap.exists()) {
          setSchool({ id: snap.id, ...snap.data() } as School);
        }
      }),
      onSnapshot(collection(db, `schools/${sid}/batches`), (snap) => {
        setBatches(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Batch)));
      }),
      onSnapshot(
        isParent ? parentStuQuery : collection(db, `schools/${sid}/students`),
        (snap) => {
          setStudents(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as Student))
          );
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/attendance`), (snap) => {
        setAttendance(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as DailyAttendance))
        );
      }),
      onSnapshot(
        isParent
          ? parentChildQuery('dailyLogs')
          : collection(db, `schools/${sid}/dailyLogs`),
        (snap) => {
          setDailyLogs(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as DailyLog))
          );
        }
      ),
      onSnapshot(
        isParent
          ? parentChildQuery('invoices')
          : collection(db, `schools/${sid}/invoices`),
        (snap) => {
          setInvoices(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as Invoice))
          );
        }
      ),
      onSnapshot(
        isParent
          ? parentChildQuery('studentLedger')
          : collection(db, `schools/${sid}/studentLedger`),
        (snap) => {
          setStudentLedger(
            snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as StudentLedgerMonth)
            )
          );
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/notices`), (snap) => {
        setNotices(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notice)));
      }),
      onSnapshot(collection(db, `schools/${sid}/gallery`), (snap) => {
        setGallery(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as GalleryItem))
        );
      }),
      onSnapshot(
        isParent
          ? parentChildQuery('pickupPasses')
          : collection(db, `schools/${sid}/pickupPasses`),
        (snap) => {
          setPickupPasses(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as PickupPass))
          );
        }
      ),
      onSnapshot(
        isParent
          ? parentChildQuery('leaveRequests')
          : collection(db, `schools/${sid}/leaveRequests`),
        (snap) => {
          setLeaveRequests(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as LeaveRequest))
          );
        }
      ),
      onSnapshot(
        isParent
          ? parentChildQuery('messages')
          : collection(db, `schools/${sid}/messages`),
        (snap) => {
          setMessages(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as MessageItem))
          );
        }
      ),
      onSnapshot(
        isParent
          ? parentChildQuery('certificates')
          : collection(db, `schools/${sid}/certificates`),
        (snap) => {
          setCertificates(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as Certificate))
          );
        }
      ),
      onSnapshot(
        isParent
          ? parentChildQuery('milestones')
          : collection(db, `schools/${sid}/milestones`),
        (snap) => {
          setMilestones(
            snap.docs.map(
              (d) => ({ id: d.id, ...d.data() } as MilestoneAssessment)
            )
          );
        }
      ),
      onSnapshot(collection(db, `schools/${sid}/events`), (snap) => {
        setEvents(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as SchoolEvent))
        );
      }),
      onSnapshot(collection(db, `schools/${sid}/notifications`), (snap) => {
        setNotifications(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() } as AppNotification))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      }),
    ];

    if (isGatekeeper || user.role === 'school_admin' || user.role === 'teacher') {
      unsubs.push(
        onSnapshot(collection(db, `schools/${sid}/visitors`), (snap) => {
          setVisitors(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as VisitorPass))
          );
        })
      );
    }

    return () => unsubs.forEach((u) => u());
  }, [user]);

  const signIn = useCallback(
    async (emailOrPhone: string, password: string, sid?: string) => {
      if (sid?.trim()) setSchoolId(sid.trim());
      await signInWithEmailAndPassword(
        auth,
        normalizeMobileLogin(emailOrPhone),
        password
      );
    },
    []
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const changePassword = useCallback(async (newPassword: string) => {
    if (!auth.currentUser) throw new Error('Not signed in');
    await updatePassword(auth.currentUser, newPassword);
  }, []);

  const markAttendance = useCallback(
    async (
      date: string,
      batchId: string,
      studentId: string,
      record: AttendanceRecord,
      studentName?: string
    ) => {
      if (!user) return;
      const docId = `${date}_${batchId}`;
      const existing = attendance.find((a) => a.id === docId);
      const updated: DailyAttendance = {
        id: docId,
        schoolId: user.schoolId,
        date,
        batchId,
        records: { ...(existing?.records || {}), [studentId]: record },
      };
      await setDoc(doc(db, `schools/${user.schoolId}/attendance`, docId), updated);

      if (studentName) {
        const ntfId = genId('ntf');
        await setDoc(doc(db, `schools/${user.schoolId}/notifications`, ntfId), {
          id: ntfId,
          schoolId: user.schoolId,
          title: `Attendance: ${studentName}`,
          body: `${studentName} marked ${record.status.toUpperCase()}${
            record.checkInTime ? ` at ${record.checkInTime}` : ''
          } (${date}).`,
          category: 'attendance',
          targetRole: 'parent',
          studentId,
          readBy: [user.uid],
          createdAt: new Date().toISOString(),
        });
      }
    },
    [user, attendance]
  );

  const addDailyLog = useCallback(
    async (log: Omit<DailyLog, 'id' | 'schoolId' | 'createdBy'>) => {
      if (!user) return;
      const id = genId('log');
      await setDoc(doc(db, `schools/${user.schoolId}/dailyLogs`, id), {
        ...log,
        id,
        schoolId: user.schoolId,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
      });
    },
    [user]
  );

  const createPickupPass = useCallback(
    async (
      studentId: string,
      studentName: string,
      authorizedPerson: string,
      validDate: string
    ) => {
      if (!user) throw new Error('Not signed in');
      const existing = pickupPasses.find(
        (p) => p.studentId === studentId && p.validDate === validDate
      );
      if (existing) {
        throw new Error(
          `Pickup PIN already generated for ${studentName} today (PIN: ${existing.pin}).`
        );
      }
      const id = genId('pass');
      const pin = String(Math.floor(1000 + Math.random() * 9000));
      const stu = students.find((s) => s.id === studentId);
      const pass: PickupPass & { parentUid?: string } = {
        id,
        schoolId: user.schoolId,
        studentId,
        studentName,
        pin,
        authorizedPerson,
        validDate,
        used: false,
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      };
      await setDoc(doc(db, `schools/${user.schoolId}/pickupPasses`, id), {
        ...pass,
        createdAt: new Date().toISOString(),
      });
      return pass;
    },
    [user, students, pickupPasses]
  );

  const verifyPickupPass = useCallback(
    async (passId: string) => {
      if (!user) return;
      const pass = pickupPasses.find((p) => p.id === passId);
      await updateDoc(doc(db, `schools/${user.schoolId}/pickupPasses`, passId), {
        used: true,
      });
      if (pass) {
        const ntfId = genId('ntf');
        await setDoc(doc(db, `schools/${user.schoolId}/notifications`, ntfId), {
          id: ntfId,
          schoolId: user.schoolId,
          title: `Safe Pickup Verified • ${pass.studentName}`,
          body: `${pass.studentName} released to ${pass.authorizedPerson} (PIN ${pass.pin}).`,
          category: 'pickup',
          targetRole: 'parent',
          studentId: pass.studentId,
          readBy: [user.uid],
          createdAt: new Date().toISOString(),
        });
      }
    },
    [user, pickupPasses]
  );

  const addVisitorPass = useCallback(
    async (pass: {
      phone: string;
      visitorName: string;
      visitorType: string;
      meetTargetName: string;
      purpose: string;
      gateName: string;
    }) => {
      if (!user) return;
      const now = new Date();
      const id = genId('vis');
      await setDoc(doc(db, `schools/${user.schoolId}/visitors`, id), {
        ...pass,
        id,
        schoolId: user.schoolId,
        accompanyingCount: 0,
        idProofType: 'Aadhaar Card',
        meetTargetType: 'office',
        vehicleType: 'No Vehicle (Walk-in)',
        date: now.toISOString().slice(0, 10),
        checkInTime: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'inside',
      });
    },
    [user]
  );

  const checkOutVisitor = useCallback(
    async (visitorId: string) => {
      if (!user) return;
      await updateDoc(doc(db, `schools/${user.schoolId}/visitors`, visitorId), {
        status: 'checked_out',
        checkOutTime: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    },
    [user]
  );

  const addLeaveRequest = useCallback(
    async (
      studentId: string,
      studentName: string,
      date: string,
      type: 'leave' | 'medicine',
      notes: string,
      fromDate?: string,
      toDate?: string,
      totalDays?: number
    ) => {
      if (!user) return;
      const id = genId('lv');
      const stu = students.find((s) => s.id === studentId);
      await setDoc(doc(db, `schools/${user.schoolId}/leaveRequests`, id), {
        id,
        schoolId: user.schoolId,
        studentId,
        studentName,
        parentName: user.name,
        date,
        ...(fromDate ? { fromDate } : {}),
        ...(toDate ? { toDate } : {}),
        ...(totalDays !== undefined ? { totalDays } : {}),
        type,
        notes,
        status: 'pending',
        createdAt: new Date().toISOString(),
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      });
    },
    [user, students]
  );

  const acknowledgeLeave = useCallback(
    async (id: string) => {
      if (!user) return;
      await updateDoc(doc(db, `schools/${user.schoolId}/leaveRequests`, id), {
        status: 'acknowledged',
      });
    },
    [user]
  );

  const sendMessage = useCallback(
    async (
      studentId: string,
      studentName: string,
      body: string,
      channel?: {
        channelType?: 'class_broadcast' | 'subject_teacher' | 'office_helpdesk';
        channelId?: string;
        channelTitle?: string;
        batchId?: string;
        subject?: string;
      }
    ) => {
      if (!user) return;
      const id = genId('msg');
      const stu = students.find((s) => s.id === studentId);
      await setDoc(doc(db, `schools/${user.schoolId}/messages`, id), {
        id,
        schoolId: user.schoolId,
        studentId,
        studentName,
        senderUid: user.uid,
        senderName: user.name,
        senderRole: user.role,
        body,
        ...(channel?.channelType ? { channelType: channel.channelType } : {}),
        ...(channel?.channelId ? { channelId: channel.channelId } : {}),
        ...(channel?.channelTitle ? { channelTitle: channel.channelTitle } : {}),
        ...(channel?.batchId ? { batchId: channel.batchId } : {}),
        ...(channel?.subject ? { subject: channel.subject } : {}),
        createdAt: new Date().toISOString(),
        ...(stu?.parentUid ? { parentUid: stu.parentUid } : {}),
      });
    },
    [user, students]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!user) return;
      const target = notifications.find((n) => n.id === id);
      if (!target) return;
      const readBy = Array.from(new Set([...(target.readBy || []), user.uid]));
      await updateDoc(doc(db, `schools/${user.schoolId}/notifications`, id), {
        readBy,
      });
    },
    [user, notifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    const unread = notifications.filter(
      (n) => !(n.readBy || []).includes(user.uid)
    );
    await Promise.all(
      unread.map((n) =>
        updateDoc(doc(db, `schools/${user.schoolId}/notifications`, n.id), {
          readBy: Array.from(new Set([...(n.readBy || []), user.uid])),
        })
      )
    );
  }, [user, notifications]);

  const visibleNotifications = React.useMemo(() => {
    if (!user || user.role !== 'parent') return notifications;
    const myIds = new Set([
      ...(user.linkedStudentIds || []),
      ...students.filter((s) => s.parentUid === user.uid).map((s) => s.id),
    ]);
    return notifications.filter((n) => {
      if (n.studentId && !myIds.has(n.studentId)) return false;
      if (n.targetRole && n.targetRole !== 'all' && n.targetRole !== 'parent') {
        return false;
      }
      return true;
    });
  }, [notifications, user, students]);

  return (
    <MobileContext.Provider
      value={{
        loading,
        user,
        school,
        batches,
        students,
        attendance,
        dailyLogs,
        invoices,
        studentLedger,
        notices,
        gallery,
        pickupPasses,
        visitors,
        leaveRequests,
        messages,
        certificates,
        milestones,
        events,
        notifications: visibleNotifications,
        signIn,
        signOut,
        changePassword,
        markAttendance,
        addDailyLog,
        createPickupPass,
        verifyPickupPass,
        addVisitorPass,
        checkOutVisitor,
        addLeaveRequest,
        acknowledgeLeave,
        sendMessage,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </MobileContext.Provider>
  );
}

export function useMobile() {
  const ctx = useContext(MobileContext);
  if (!ctx) throw new Error('useMobile must be used within MobileProvider');
  return ctx;
}
