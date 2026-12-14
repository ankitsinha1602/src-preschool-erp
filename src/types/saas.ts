export type UserRole =
  | 'super_admin'
  | 'school_admin'
  | 'teacher'
  | 'accountant'
  | 'receptionist'
  | 'gatekeeper'
  | 'parent'
  | (string & {});

export type AppModuleKey =
  | 'overview'
  | 'schools'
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

export interface ModulePermission {
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
}

export interface RoleDefinition {
  id: string;
  schoolId: string;
  name: string;
  description?: string;
  isSystem?: boolean;
  permissions: Record<AppModuleKey, ModulePermission>;
}

export type SchoolPlan = 'starter' | 'growth' | 'enterprise';
export type SchoolStatus = 'active' | 'trial' | 'suspended';

export interface SchoolTestimonial {
  parent: string;
  quote: string;
}

export interface SchoolWebsiteConfig {
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  timings: string;
  programs: string[];
  accentColor: 'amber' | 'emerald' | 'indigo' | 'rose';
  published: boolean;
  principalName?: string;
  principalNote?: string;
  highlights?: string[];
  whatsapp?: string;
  contactEmail?: string;
  mapsUrl?: string;
  testimonials?: SchoolTestimonial[];
  galleryUrls?: string[];
}

export interface SchoolPaymentConfig {
  razorpayEnabled: boolean;
  razorpayKeyId?: string;
}

export interface SchoolReceiptConfig {
  schoolName?: string;
  tagline?: string;
  address?: string;
  phone?: string;
  website?: string;
  logoUrl?: string;
  footerNote?: string;
  signatoryLabel?: string;
}

export interface School {
  id: string;
  name: string;
  tagline: string;
  address: string;
  phone: string;
  plan: SchoolPlan;
  status: SchoolStatus;
  currency: 'INR';
  customDomain?: string;
  websiteConfig?: SchoolWebsiteConfig;
  paymentConfig?: SchoolPaymentConfig;
  receiptConfig?: SchoolReceiptConfig;
  activeSession?: string;
  createdAt: string;
}

export interface AppUser {
  uid: string;
  schoolId: string;
  role: UserRole;
  name: string;
  email: string;
  phone?: string;
  assignedBatchIds?: string[];
  linkedStudentIds?: string[];
  baseSalary?: number;
  customRoleId?: string;
  subject?: string;
}

export interface Batch {
  id: string;
  schoolId: string;
  name: string;
  ageGroup: string;
  teacherName: string;
  capacity: number;
  room?: string;
  timings?: string;
}

export type EnquiryStage = 'new' | 'visited' | 'follow_up' | 'enrolled' | 'closed';

export interface Enquiry {
  id: string;
  schoolId: string;
  childName: string;
  childAge: string;
  childDob?: string;
  childGender?: 'boy' | 'girl' | 'other';
  parentName: string;
  phone: string;
  email?: string;
  locality?: string;
  preferredBatch: string;
  source: string;
  stage: EnquiryStage;
  priority?: 'hot' | 'warm' | 'cold';
  transportNeeded?: boolean;
  daycareNeeded?: boolean;
  followUpDate: string;
  notes: string;
  createdAt: string;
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
  dob: string;
  gender: 'boy' | 'girl' | 'other';
  bloodGroup?: string;
  batchId: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  parentUid?: string;
  address?: string;
  emergencyContact?: string;
  transportOpted?: boolean;
  daycareOpted?: boolean;
  feePlanId?: string;
  authorizedPickups: AuthorizedPickup[];
  medicalNotes?: string;
  photoUrl?: string;
  motherName?: string;
  motherMobile?: string;
  fatherName?: string;
  fatherMobile?: string;
  nationality?: string;
  aadhaarNo?: string;
  apaarId?: string;
  allergies?: string;
  vaccinationStatus?: string;
  previousSchool?: string;
  documentUrls?: { label: string; url: string }[];
  session?: string;
  status: 'active' | 'inactive' | 'alumni';
  enrolledAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  pickedUpBy?: string;
}

export interface DailyAttendance {
  id: string; // `${date}_${batchId}`
  schoolId: string;
  date: string; // YYYY-MM-DD
  batchId: string;
  records: Record<string, AttendanceRecord>;
}

export type MoodType = 'happy' | 'calm' | 'energetic' | 'sleepy' | 'fussy';

export interface DailyLog {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  batchId: string;
  date: string;
  meals: string;
  napTime: string;
  mood: MoodType;
  activities: string;
  notes: string;
  photoUrls: string[];
  createdBy: string;
  createdAt: string;
}

export type FeeFrequency = 'monthly' | 'quarterly' | 'annual' | 'one_time';

export interface FeeLineItem {
  label: string;
  amount: number;
  billingType?: 'one_time' | 'monthly' | 'quarterly';
}

export interface FeePlan {
  id: string;
  schoolId: string;
  title: string;
  amount: number; // INR total
  frequency: FeeFrequency;
  batchId?: string;
  session?: string;
  profileType?: 'new_admission' | 're_admission';
  category?: 'Standard' | 'Daycare' | 'Residential';
  description?: string;
  isDefault?: boolean;
  items?: FeeLineItem[];
}

export interface LedgerExtraItem {
  id: string;
  label: string;
  category: 'meal' | 'activity' | 'inventory' | 'other';
  amount: number;
  addedAt: string;
}

export interface StudentLedgerMonth {
  id: string; // `${studentId}_${monthKey}`
  schoolId: string;
  studentId: string;
  studentName: string;
  batchName: string;
  session: string;
  monthKey: string; // YYYY-MM
  monthLabel: string; // Apr 2026
  dueDate: string; // YYYY-MM-05
  admissionFee: number;
  transportFee: number;
  daycareFee: number;
  monthlyFee: number;
  otherFee: number;
  extraItems?: LedgerExtraItem[];
  lateFee: number;
  discount: number;
  paidAmount: number;
  payments?: FeePaymentEntry[];
  status: InvoiceStatus;
  receiptNo?: string;
  paidAt?: string;
  paymentMode?: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay';
}

export type InvoiceStatus = 'pending' | 'partial' | 'paid' | 'overdue';

export interface FeePaymentEntry {
  amount: number;
  date: string;
  mode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay';
  receiptNo: string;
}

export interface Invoice {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  batchName: string;
  planTitle: string;
  amount: number; // INR billed
  paidAmount?: number; // INR paid so far
  payments?: FeePaymentEntry[];
  items?: FeeLineItem[];
  dueDate: string;
  status: InvoiceStatus;
  paidAt?: string;
  paymentMode?: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay';
  receiptNo?: string;
  paymentRef?: string;
}

export interface Notice {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  target: 'all' | string; // 'all' or batchId
  targetLabel: string;
  priority: 'normal' | 'important';
  createdAt: string;
  createdBy: string;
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
  createdAt: string;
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
  createdAt: string;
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

export type ExpenseCategory =
  | 'Rent'
  | 'Salaries'
  | 'Supplies'
  | 'Utilities'
  | 'Events'
  | 'Other';

export interface Expense {
  id: string;
  schoolId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes?: string;
}

export type StaffAttendanceStatus = 'present' | 'half_day' | 'absent' | 'on_leave';

export interface StaffAttendanceRecord {
  uid: string;
  name: string;
  status: StaffAttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
}

export interface DailyStaffAttendance {
  id: string; // date YYYY-MM-DD
  schoolId: string;
  date: string;
  records: Record<string, StaffAttendanceRecord>;
}

export interface StaffPayroll {
  id: string;
  schoolId: string;
  uid: string;
  staffName: string;
  month: string; // YYYY-MM
  baseSalary: number;
  deductions: number;
  netSalary: number;
  status: 'pending' | 'paid';
  paidAt?: string;
}

export type CertificateType = 'graduation' | 'transfer' | 'bonafide';

export interface Certificate {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  batchName: string;
  parentName: string;
  dob: string;
  type: CertificateType;
  certificateNo: string;
  academicYear: string;
  issueDate: string;
  remarks: string;
  issuedBy: string;
}

export interface VisitorPass {
  id: string;
  schoolId: string;
  phone: string;
  visitorName: string;
  visitorType: 'Parent / Guardian' | 'Vendor' | 'Guest' | 'Maintenance' | 'Official';
  accompanyingCount: number;
  addressOrCompany?: string;
  email?: string;
  photoUrl?: string;
  idProofType: 'Aadhaar Card' | 'Driving License' | 'PAN Card' | 'Voter ID' | 'Other';
  idProofNumber?: string;
  idDocUrl?: string;
  meetTargetType: 'staff' | 'student' | 'office';
  meetTargetId?: string;
  meetTargetName: string;
  purpose: string;
  gateName: string;
  vehicleType: 'No Vehicle (Walk-in)' | 'Two-Wheeler' | 'Car / Four-Wheeler' | 'Commercial';
  vehicleNumber?: string;
  belongings?: string;
  guardRemarks?: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: 'inside' | 'checked_out';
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

export interface InventoryItem {
  id: string;
  schoolId: string;
  name: string;
  category: 'Uniform' | 'Accessories' | 'Books & Kit' | 'Other';
  unitPrice: number;
  stockQty: number;
  lowStockAt: number;
}

export interface InventoryIssue {
  id: string;
  schoolId: string;
  itemId: string;
  itemName: string;
  quantity: number;
  totalAmount: number;
  studentId: string;
  studentName: string;
  monthKey: string;
  addedToLedger: boolean;
  issuedAt: string;
  issuedBy: string;
}

export interface AppNotification {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  category:
    | 'attendance'
    | 'pickup'
    | 'fee'
    | 'diary'
    | 'gallery'
    | 'notice'
    | 'chat'
    | 'calendar'
    | 'report';
  targetRole?: UserRole | 'all';
  targetUid?: string;
  studentId?: string;
  readBy: string[];
  createdAt: string;
}
