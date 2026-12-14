export type UserRole =
  | 'super_admin'
  | 'school_admin'
  | 'teacher'
  | 'accountant'
  | 'receptionist'
  | 'gatekeeper'
  | 'parent'
  | (string & {});

export interface AppUser {
  uid: string;
  schoolId: string;
  role: UserRole;
  name: string;
  email: string;
  phone?: string;
  assignedBatchIds?: string[];
  linkedStudentIds?: string[];
  subject?: string;
}

export interface School {
  id: string;
  name: string;
  tagline: string;
  address: string;
  phone: string;
  receiptConfig?: {
    schoolName?: string;
    tagline?: string;
    address?: string;
    phone?: string;
    website?: string;
    logoUrl?: string;
    footerNote?: string;
    signatoryLabel?: string;
  };
}

export interface Batch {
  id: string;
  schoolId: string;
  name: string;
  ageGroup: string;
  teacherName: string;
}

export interface AuthorizedPickup {
  name: string;
  relation: string;
  phone: string;
}

export interface Student {
  id: string;
  schoolId: string;
  admissionNo?: string;
  name: string;
  dob?: string;
  gender?: 'boy' | 'girl' | 'other';
  bloodGroup?: string;
  batchId: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  parentUid?: string;
  fatherName?: string;
  fatherMobile?: string;
  motherName?: string;
  motherMobile?: string;
  address?: string;
  emergencyContact?: string;
  transportOpted?: boolean;
  daycareOpted?: boolean;
  authorizedPickups?: AuthorizedPickup[];
  allergies?: string;
  vaccinationStatus?: string;
  medicalNotes?: string;
  photoUrl?: string;
}

export interface AttendanceRecord {
  studentId: string;
  status: 'present' | 'absent' | 'late';
  checkInTime?: string;
  checkOutTime?: string;
  pickedUpBy?: string;
}

export interface DailyAttendance {
  id: string;
  schoolId: string;
  date: string;
  batchId: string;
  records: Record<string, AttendanceRecord>;
}

export interface DailyLog {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  batchId: string;
  date: string;
  meals: string;
  napTime: string;
  mood: 'happy' | 'calm' | 'energetic' | 'sleepy' | 'fussy';
  activities: string;
  notes: string;
  photoUrls?: string[];
  createdBy: string;
}

export interface FeeLineItem {
  label: string;
  amount: number;
  billingType?: 'one_time' | 'monthly';
}

export interface Invoice {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  batchName: string;
  planTitle: string;
  amount: number;
  paidAmount?: number;
  items?: FeeLineItem[];
  dueDate: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  paidAt?: string;
  paymentMode?: string;
  receiptNo?: string;
}

export interface LedgerExtraItem {
  id: string;
  label: string;
  category: 'meal' | 'activity' | 'inventory' | 'other';
  amount: number;
  addedAt: string;
}

export interface StudentLedgerMonth {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  batchName: string;
  session: string;
  monthKey: string;
  monthLabel: string;
  dueDate: string;
  admissionFee: number;
  transportFee: number;
  daycareFee: number;
  monthlyFee: number;
  otherFee: number;
  extraItems?: LedgerExtraItem[];
  lateFee: number;
  discount: number;
  paidAmount: number;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  receiptNo?: string;
  paidAt?: string;
  paymentMode?: string;
}

export interface Notice {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  targetLabel: string;
  priority: 'normal' | 'important';
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  schoolId: string;
  title: string;
  caption?: string;
  category: 'activity' | 'art' | 'celebration' | 'sports' | 'classroom';
  imageUrl: string;
  targetType: 'all' | 'batch' | 'student';
  batchId?: string;
  batchName?: string;
  studentId?: string;
  studentName?: string;
  createdAt: string;
  createdBy: string;
}

export interface PickupPass {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  pin: string;
  authorizedPerson: string;
  validDate: string;
  used: boolean;
}

export interface VisitorPass {
  id: string;
  schoolId: string;
  phone: string;
  visitorName: string;
  visitorType: string;
  meetTargetName: string;
  purpose: string;
  gateName: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: 'inside' | 'checked_out';
}

export interface LeaveRequest {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  parentName: string;
  date: string;
  fromDate?: string;
  toDate?: string;
  totalDays?: number;
  type: 'leave' | 'medicine';
  notes: string;
  status: 'pending' | 'acknowledged';
}

export interface MessageItem {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  channelType?: 'class_broadcast' | 'subject_teacher' | 'office_helpdesk';
  channelId?: string;
  channelTitle?: string;
  batchId?: string;
  subject?: string;
  createdAt: string;
}

export interface Certificate {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  batchName: string;
  type: 'graduation' | 'transfer' | 'bonafide';
  certificateNo: string;
  academicYear: string;
  issueDate: string;
}

export type SkillLevel = 'Emerging' | 'Developing' | 'Proficient';

export interface MilestoneAssessment {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  batchName: string;
  term: 'Term 1' | 'Term 2' | 'Term 3';
  motorSkills: SkillLevel;
  languageSkills: SkillLevel;
  socialSkills: SkillLevel;
  numeracySkills: SkillLevel;
  teacherRemarks: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SchoolEvent {
  id: string;
  schoolId: string;
  title: string;
  date: string;
  endDate?: string;
  time?: string;
  type: 'celebration' | 'holiday' | 'ptm' | 'activity' | 'exam';
  targetBatch?: string;
  venueOrDressCode?: string;
  subject?: string;
  syllabus?: string;
  description: string;
}

export interface AppNotification {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  category: string;
  targetRole?: UserRole | 'all';
  studentId?: string;
  readBy: string[];
  createdAt: string;
}
