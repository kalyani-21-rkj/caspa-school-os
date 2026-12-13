import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserProfile,
  RoleType,
  TeacherClass,
  TeacherStudent,
  TeacherTask,
  ParentMessage,
  StudentPeriod,
  StudentTaskItem,
  StudyMaterialItem,
  StudentAchievement,
  AttendanceDayRecord,
  StudentDateAttendanceEntry,
  PublishedAttendanceBatch,
  Student,
  AttendanceRecord,
  SafetyIncident,
  ApprovalTask,
  BusVehicle,
  AuditLogItem,
  TimetableSlot,
  MasterTimetableSlot,
  IncidentStatus,
  AdminStaffMember,
  FeeInvoiceItem,
  ClassSectionDetail,
  PrincipalAgendaItem,
  PrincipalCriticalAlert,
  PrincipalStaffLeaveItem,
  StaffPayrollRecord,
  PrincipalSafeguardingCase,
  PrincipalExecutiveApproval,
  PrincipalOperationModule,
  VicePrincipalSchedulingConflict,
  VicePrincipalLessonPlan,
  VicePrincipalExamSession,
  VicePrincipalPublicationQueueItem,
  VicePrincipalTeacherItem,
  ParentChildProfile,
  ParentFeeItem,
  ParentNoticeItem,
  ParentCertificateItem,
  ParentTransportTelemetry,
  ParentLeaveRequest,
  ParentPtmBooking,
  HostelBedRecord,
  HostelMovementRecord,
  HostelVisitorRecord,
  LibraryBookRecord,
  InventoryAssetRecord,
  AdmissionLeadRecord,
  AlumniProfileRecord,
  CampusEventClubRecord,
  StudentTeacherApprovalRequest,
  BankHolidayItem,
} from '../types';
import {
  USERS,
  INITIAL_TEACHER_CLASSES,
  INITIAL_TEACHER_STUDENTS,
  INITIAL_TEACHER_TASKS,
  INITIAL_PARENT_MESSAGES,
  INITIAL_STUDENT_PERIODS,
  INITIAL_STUDENT_TASKS,
  INITIAL_STUDY_MATERIALS,
  INITIAL_STUDENT_ACHIEVEMENTS,
  INITIAL_ATTENDANCE_HEATMAP,
  INITIAL_ADMIN_STUDENTS,
  INITIAL_STAFF_MEMBERS,
  INITIAL_FEE_INVOICES,
  INITIAL_CLASS_SECTIONS,
  INITIAL_SAFETY_INCIDENTS,
  INITIAL_APPROVALS,
  INITIAL_PRINCIPAL_AGENDA,
  INITIAL_PRINCIPAL_CRITICAL_ALERTS,
  INITIAL_PRINCIPAL_STAFF_LEAVES,
  INITIAL_STAFF_PAYROLL_RECORDS,
  INITIAL_PRINCIPAL_SAFEGUARDING_CASES,
  INITIAL_PRINCIPAL_EXECUTIVE_APPROVALS,
  INITIAL_PRINCIPAL_OPERATIONS_MODULES,
  INITIAL_STUDENT_TEACHER_APPROVALS,
  db,
} from '../services/db';

export interface AbsenceExcuseItem {
  id: string;
  studentName: string;
  gradeSection: string;
  rollNo?: string;
  date: string;
  reason: string;
  attachmentName?: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  teacherNote?: string;
}

interface AppContextType {
  // Authentication & Authorization
  isAuthenticated: boolean;
  currentUser: UserProfile | null;
  authenticatedUser: UserProfile | null;
  canAccessAllModules: boolean;
  currentRole: RoleType;
  setRole: (role: RoleType) => void;
  login: (emailOrUsername: string, password?: string, preferredRole?: RoleType) => void;
  register: (username: string, designation: string, email: string, password?: string, roleOverride?: RoleType) => void;
  logout: () => void;
  authView: 'login' | 'register' | 'portal';
  setAuthView: (view: 'login' | 'register' | 'portal') => void;
  hasPermission: (module: string, action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export') => boolean;

  // Navigation
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isMobileSimulatorOpen: boolean;
  setIsMobileSimulatorOpen: (open: boolean) => void;
  simulatorRole: RoleType;
  setSimulatorRole: (role: RoleType) => void;

  // Student Module Entities & Actions
  studentPeriods: StudentPeriod[];
  studentTasks: StudentTaskItem[];
  studyMaterials: StudyMaterialItem[];
  studentAchievements: StudentAchievement[];
  attendanceHeatmap: AttendanceDayRecord[];
  studentAttendanceLedger: StudentDateAttendanceEntry[];
  publishedAttendanceBatches: PublishedAttendanceBatch[];
  activeAttendanceDate: string;
  setActiveAttendanceDate: (dateStr: string) => void;
  selectedStudentForAttendanceView: string;
  setSelectedStudentForAttendanceView: (studentName: string) => void;
  absenceExcuses: AbsenceExcuseItem[];
  submitStudentTask: (
    taskId: string,
    submissionData?: {
      fileName?: string;
      fileSize?: string;
      fileUrl?: string;
      note?: string;
    }
  ) => void;
  submitAbsenceExcuse: (date: string, reason: string, attachmentName?: string) => void;
  reviewStudentAbsenceExcuse: (excuseId: string, decision: 'APPROVED' | 'REJECTED', teacherNote?: string) => void;

  // Teacher Module Entities & Actions
  teacherClasses: TeacherClass[];
  teacherStudents: TeacherStudent[];
  teacherTasks: TeacherTask[];
  parentMessages: ParentMessage[];
  setStudentAttendance: (
    studentId: string,
    status: 'PRESENT' | 'ABSENT' | 'LATE',
    dateStr?: string,
    periodSubject?: string
  ) => void;
  publishGradeAttendance: (
    gradeLabel: string,
    entries: Array<{ studentId: string; status: 'PRESENT' | 'ABSENT' | 'LATE' }>,
    dateStr?: string,
    periodSubject?: string
  ) => { batch: PublishedAttendanceBatch; updatedCount: number; studentNames: string[] };
  markAllStudentsPresent: (dateStr?: string, sectionFilter?: string, periodSubject?: string) => void;
  updateStudentGrade: (studentId: string, score: number | null, note?: string) => void;
  createTask: (title: string, type: 'HOMEWORK' | 'ASSIGNMENT', gradeSection: string, dueDate: string, description?: string) => void;
  gradeStudentTaskSubmission: (teacherTaskId: string, score: number, feedback: string) => void;
  submitTeacherLeaveRequest: (data: {
    leaveType: 'Casual' | 'Medical' | 'Duty';
    startDate?: string;
    endDate?: string;
    durationDates?: string;
    note: string;
  }) => void;
  sendParentMessage: (parentId: string, replyText: string) => void;

  // Admin & School-wide Enterprise data
  students: Student[];
  staffMembers: AdminStaffMember[];
  feeInvoices: FeeInvoiceItem[];
  classSections: ClassSectionDetail[];
  attendance: AttendanceRecord[];
  safetyIncidents: SafetyIncident[];
  approvals: ApprovalTask[];
  buses: BusVehicle[];
  auditLogs: AuditLogItem[];
  timetable: TimetableSlot[];
  masterTimetable: MasterTimetableSlot[];
  availableTimetableWeeks: string[];
  activeTimetableWeek: string;
  setActiveTimetableWeek: (week: string) => void;
  activeScheduleDay: MasterTimetableSlot['day'];
  setActiveScheduleDay: (day: MasterTimetableSlot['day']) => void;
  addTimetableWeek: (weekLabel: string) => void;
  addOrUpdateTimetableSlot: (
    slotData: Omit<MasterTimetableSlot, 'id'> & { id?: string; applyToAllWeekdays?: boolean }
  ) => void;
  deleteTimetableSlot: (slotId: string) => void;
  generateWeeklyTimetable: (options: {
    weekLabel: string;
    gradeSection: string;
    days?: MasterTimetableSlot['day'][];
    periodsPerDay?: number;
    autoPublish?: boolean;
  }) => void;
  publishMasterTimetable: (weekLabel: string, gradeSection?: string) => void;
  togglePeriodCompletion: (slotOrClassId: string, teacherName?: string, lectureNote?: string) => void;
  setPeriodLiveStatus: (slotId: string, status: 'LIVE_NOW' | 'UPCOMING' | 'COMPLETED') => void;

  // Admin Actions
  admitStudent: (data: {
    fullName: string;
    grade: string;
    section: string;
    gender: 'MALE' | 'FEMALE' | 'OTHER';
    parentName: string;
    parentPhone: string;
    parentEmail: string;
    busRoute?: string;
  }) => void;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  archiveStudent: (id: string) => void;
  addStaffMember: (data: {
    fullName: string;
    designation: string;
    department: AdminStaffMember['department'];
    email: string;
    phone: string;
    qualification: string;
    classesAssigned: string[];
    workloadPeriods: number;
  }) => void;
  updateStaffMember: (id: string, updates: Partial<AdminStaffMember>) => void;
  deleteStaffMember: (id: string) => void;
  recordFeePayment: (invoiceId: string, amount: number, paymentMethod: string) => void;
  updateSafetyIncident: (id: string, status: SafetyIncident['status'], note?: string) => void;
  createIncident: (data: Partial<SafetyIncident>) => void;
  updateIncidentStatus: (id: string, status: IncidentStatus, actionTaken?: string) => void;
  markAttendance: (studentId: string, status: AttendanceRecord['status']) => void;
  batchMarkAttendance: (status: AttendanceRecord['status'], grade?: string, section?: string) => void;
  processApproval: (id: string, action: 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED', comment?: string) => void;
  updateRbacPermission: (role: RoleType, moduleId: string, field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' | 'canApprove' | 'canExport', value: boolean) => void;

  // Principal Module Entities & Actions
  principalAgenda: PrincipalAgendaItem[];
  principalCriticalAlerts: PrincipalCriticalAlert[];
  principalStaffLeaves: PrincipalStaffLeaveItem[];
  bankHolidays: BankHolidayItem[];
  addBankHoliday: (holiday: BankHolidayItem) => void;
  removeBankHoliday: (date: string) => void;
  staffPayrollRecords: StaffPayrollRecord[];
  principalSafeguardingCases: PrincipalSafeguardingCase[];
  principalExecutiveApprovals: PrincipalExecutiveApproval[];
  principalOperationsModules: PrincipalOperationModule[];
  principalDefaulters: { id: string; studentName: string; gradeSection: string; overdueDays: number; amount: string; status: string; noticeLevel: string }[];
  dispatchCriticalAlert: (alertId: string, actionType: string) => void;
  processPrincipalStaffLeave: (leaveId: string, action: 'APPROVED' | 'REJECTED', remark?: string) => void;
  disburseStaffPayroll: (payrollId: string) => void;
  disburseAllStaffPayroll: () => void;
  createSafeguardingCase: (data: {
    title: string;
    category: PrincipalSafeguardingCase['category'];
    severity: PrincipalSafeguardingCase['severity'];
    studentMaskedId?: string;
    details?: string;
  }) => void;
  updateSafeguardingCaseStep: (caseId: string, step: number) => void;
  processExecutiveApprovalAction: (approvalId: string, action: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED', note?: string) => void;
  submitExecutiveApprovalRequest: (data: {
    title: string;
    categoryBadge: string;
    description: string;
    amount?: string;
    isEmergency?: boolean;
  }) => void;
  studentTeacherApprovals: StudentTeacherApprovalRequest[];
  submitStudentTeacherApprovalRequest: (data: {
    studentName?: string;
    gradeSection?: string;
    gradeLabel?: string;
    rollNo?: number;
    targetTeacherName?: string;
    categoryBadge: string;
    title: string;
    description: string;
    attachmentOrDetail?: string;
    isUrgent?: boolean;
  }) => void;
  reviewStudentTeacherApproval: (
    requestId: string,
    action: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED',
    teacherNote?: string
  ) => void;
  triggerEmergencyProtocol: (protocol: 'LOCKDOWN' | 'BROADCAST' | 'EVACUATE', details?: string) => void;
  sendFeeReminder: (defaulterId: string) => void;
  addStaffObservationNote: (staffId: string, noteData: { author: string; rating: number; cycle: string; notes: string; commendation?: string }) => void;
  updateStaffWorkload: (staffId: string, workloadPeriods: number, classesAssigned: string[]) => void;
  updateStaffLiveStatus: (staffId: string, liveStatusText: string, roomLocation: string) => void;
  issueStaffCommendation: (staffId: string, commendationTitle: string, note: string) => void;
  updateSafeguardingCaseDetails: (caseId: string, note: string) => void;
  closeSafeguardingCase: (caseId: string, resolutionSummary: string) => void;
  recordCohortIntervention: (cohortName: string, intervention: { targetFloor: number; remediationAction: string; assignedMentor: string; parentNoticeDispatched: boolean }) => void;
  recordFeeConcession: (studentId: string, waiverPercent: number, reason: string) => void;
  recordFeeNoticeDispatch: (studentId: string, channel: string, customNotice?: string) => void;
  dispatchSubsystemAction: (subsystemId: string, actionName: string, detail: string) => void;

  // Vice Principal Module State & Actions (Images 1-7)
  vpConflicts: VicePrincipalSchedulingConflict[];
  vpLessonPlans: VicePrincipalLessonPlan[];
  vpExams: VicePrincipalExamSession[];
  vpPublicationQueue: VicePrincipalPublicationQueueItem[];
  vpTeachers: VicePrincipalTeacherItem[];
  resolveVpConflict: (conflictId: string, resolutionAction: string) => void;
  updateVpLessonPlanStatus: (planId: string, status: 'APPROVED' | 'NEEDS_REVISION' | 'REJECTED', note?: string) => void;
  publishVpExamResult: (queueItemId: string) => void;
  pingTeacherReminder: (teacherId: string, customMessage?: string) => void;
  addPeriodOverride: (data: {
    period: string;
    class: string;
    room: string;
    teacher: string;
    subject?: string;
    unitTopic?: string;
    day?: MasterTimetableSlot['day'];
    timeRange?: string;
  }) => void;

  // Parent Module State & Actions (Images 1-7)
  activeChildId: string;
  activeChild: ParentChildProfile;
  parentChildren: ParentChildProfile[];
  parentFees: ParentFeeItem[];
  parentNotices: ParentNoticeItem[];
  parentCertificates: ParentCertificateItem[];
  parentTransport: ParentTransportTelemetry;
  parentLeaves: ParentLeaveRequest[];
  parentPtms: ParentPtmBooking[];
  switchActiveChild: (childId: string) => void;
  payParentFee: (feeId: string, paymentMethod?: string) => void;
  payAllPendingFees: (childId: string, paymentMethod?: string) => void;
  acknowledgeParentNotice: (noticeId: string) => void;
  registerParentNoticeEvent: (noticeId: string) => void;
  requestParentCertificate: (data: {
    childId?: string;
    studentName?: string;
    type: ParentCertificateItem['type'];
    purpose: string;
    signedBy?: string;
  }) => ParentCertificateItem;
  verifyCertificateByCode: (code: string) => {
    verified: boolean;
    certificate: ParentCertificateItem | null;
    message: string;
  };
  applyParentStudentLeave: (data: { childId: string; startDate: string; endDate: string; reason: string; type: ParentLeaveRequest['type'] }) => void;
  bookParentPtmSlot: (data: { childId: string; timeSlot: string; teacherName: string; subject: string; venue?: string }) => void;
  linkNewChild: (data: { fullName: string; grade: string; section: string; rollNo: number; curriculum: 'CBSE' | 'IB' | 'ICSE' }) => void;

  // Enterprise ERP Shared Modules (Hostel, Library, Inventory, Admissions CRM, Alumni, Events/Clubs)
  hostelBeds: HostelBedRecord[];
  hostelMovements: HostelMovementRecord[];
  hostelVisitors: HostelVisitorRecord[];
  libraryBooks: LibraryBookRecord[];
  inventoryAssets: InventoryAssetRecord[];
  admissionLeads: AdmissionLeadRecord[];
  alumniProfiles: AlumniProfileRecord[];
  campusEventsAndClubs: CampusEventClubRecord[];
  allocateOrTransferHostelBed: (
    bedId: string,
    studentName: string | null,
    grade?: string,
    targetTransferBedId?: string
  ) => void;
  updateHostelBedAttendance: (
    bedId: string,
    status?: HostelBedRecord['attendanceStatus']
  ) => void;
  addHostelMovement: (data: {
    studentName: string;
    room: string;
    departure: string;
    purpose: string;
    destination: string;
    expectedReturn: string;
    authorizedBy?: string;
  }) => void;
  markHostelMovementReturned: (movementId: string) => void;
  addHostelVisitor: (data: {
    visitorName: string;
    relation: string;
    visitingStudent: string;
    room: string;
    idProofType?: string;
  }) => void;
  checkoutHostelVisitor: (visitorId: string) => void;
  addLibraryBook: (data: {
    title: string;
    author: string;
    isbn?: string;
    category: LibraryBookRecord['category'];
    totalCopies: number;
    isDigitalResource?: boolean;
  }) => void;
  issueOrReturnLibraryBook: (
    bookId: string,
    action: 'ISSUE' | 'RETURN' | 'RENEW' | 'RESERVE' | 'CLEAR_FINE' | 'LOST_DAMAGED',
    studentName?: string
  ) => void;
  addInventoryAssetOrder: (data: {
    item: string;
    category: InventoryAssetRecord['category'];
    stock: string;
    vendor: string;
    amount: string;
  }) => void;
  advanceInventoryAssetStatus: (code: string) => void;
  advanceAdmissionLead: (leadId: string) => void;
  addAdmissionLead: (data: Omit<AdmissionLeadRecord, 'id'>) => void;
  addAlumniProfile: (data: Omit<AlumniProfileRecord, 'id' | 'mentorshipSlotsBooked'>) => void;
  bookAlumniMentorship: (alumniId: string, studentName?: string) => void;
  addCampusEventOrClub: (data: Omit<CampusEventClubRecord, 'id' | 'certificateIssuedCount'>) => void;
  issueEventClubCertificate: (eventId: string, studentName?: string) => ParentCertificateItem | undefined;

  // Toast System
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Start unauthenticated so every user must sign in or register first
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<UserProfile | null>(null);
  const [currentRole, setCurrentRole] = useState<RoleType>('STUDENT');
  const [authView, setAuthView] = useState<'login' | 'register' | 'portal'>('login');

  const canAccessAllModules =
    authenticatedUser?.roleType === 'ADMIN' || authenticatedUser?.roleType === 'SUPER_ADMIN';

  const [activeTab, setActiveTab] = useState<string>('home');
  const [isMobileSimulatorOpen, setIsMobileSimulatorOpen] = useState<boolean>(false);
  const [simulatorRole, setSimulatorRole] = useState<RoleType>('STUDENT');

  // Student Module Data (studentPeriods defined below masterTimetable)
  const [studentTasks, setStudentTasks] = useState<StudentTaskItem[]>([...INITIAL_STUDENT_TASKS]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterialItem[]>([...INITIAL_STUDY_MATERIALS]);
  const [studentAchievements, setStudentAchievements] = useState<StudentAchievement[]>([...INITIAL_STUDENT_ACHIEVEMENTS]);
  const [attendanceHeatmap, setAttendanceHeatmap] = useState<AttendanceDayRecord[]>([...INITIAL_ATTENDANCE_HEATMAP]);
  const [studentAttendanceLedger, setStudentAttendanceLedger] = useState<StudentDateAttendanceEntry[]>([
    ...db.studentAttendanceLedger,
  ]);
  const [publishedAttendanceBatches, setPublishedAttendanceBatches] = useState<PublishedAttendanceBatch[]>([
    ...db.publishedAttendanceBatches,
  ]);
  const [activeAttendanceDate, setActiveAttendanceDate] = useState<string>('2026-09-23');
  const [selectedStudentForAttendanceView, setSelectedStudentForAttendanceView] = useState<string>('Elena Vance');
  const [absenceExcuses, setAbsenceExcuses] = useState<AbsenceExcuseItem[]>([...db.absenceExcuses]);

  // Teacher Module Data
  const [teacherClasses, setTeacherClasses] = useState<TeacherClass[]>([...INITIAL_TEACHER_CLASSES]);
  const [teacherStudents, setTeacherStudents] = useState<TeacherStudent[]>([...INITIAL_TEACHER_STUDENTS]);
  const [teacherTasks, setTeacherTasks] = useState<TeacherTask[]>([...INITIAL_TEACHER_TASKS]);
  const [parentMessages, setParentMessages] = useState<ParentMessage[]>([...INITIAL_PARENT_MESSAGES]);

  // Admin & Enterprise Data
  const [students, setStudents] = useState<Student[]>([...INITIAL_ADMIN_STUDENTS]);
  const [staffMembers, setStaffMembers] = useState<AdminStaffMember[]>([...INITIAL_STAFF_MEMBERS]);
  const [feeInvoices, setFeeInvoices] = useState<FeeInvoiceItem[]>([...INITIAL_FEE_INVOICES]);
  const [classSections, setClassSections] = useState<ClassSectionDetail[]>([...INITIAL_CLASS_SECTIONS]);
  const [safetyIncidents, setSafetyIncidents] = useState<SafetyIncident[]>([...INITIAL_SAFETY_INCIDENTS]);
  const [approvals, setApprovals] = useState<ApprovalTask[]>([...INITIAL_APPROVALS]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([...db.auditLogs]);

  // Master Week-wise & Section-wise Timetable State
  const DEFAULT_TIMETABLE_WEEKS = [
    'Week 8 (Oct 26 - Oct 31, 2026)',
    'Week 9 (Nov 02 - Nov 07, 2026)',
    'Week 10 (Nov 09 - Nov 14, 2026)',
  ];
  const [availableTimetableWeeks, setAvailableTimetableWeeks] = useState<string[]>(DEFAULT_TIMETABLE_WEEKS);
  const [activeTimetableWeek, setActiveTimetableWeek] = useState<string>(DEFAULT_TIMETABLE_WEEKS[0]);
  const [activeScheduleDay, setActiveScheduleDay] = useState<MasterTimetableSlot['day']>('Monday');

  const buildInitialMasterTimetable = (): MasterTimetableSlot[] => {
    const days: MasterTimetableSlot['day'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const base9BSlots = [
      { period: 1, timeRange: '08:30 - 09:15 AM', subject: 'Mathematics (Calculus Core)', unitTopic: 'Quadratic Equation Factorization Ch. 4.2', teacher: 'Mrs. Oswald', room: 'Room 204' },
      { period: 2, timeRange: '09:20 - 10:05 AM', subject: 'English Literature', unitTopic: 'Shakespearean Tragedy & Rhetoric', teacher: 'Dr. Katherine Wells', room: 'Room 204' },
      { period: 3, timeRange: '10:15 - 11:00 AM', subject: 'AP Physics (Thermodynamics)', unitTopic: 'Laws of Heat Transfer & Entropy', teacher: 'Dr. Alistair Ross', room: 'Lab 204 North' },
      { period: 4, timeRange: '11:05 - 11:50 AM', subject: 'World History & Civics', unitTopic: 'Modern Constitutional Frameworks', teacher: 'Mr. Marcus Vance', room: 'Room 304' },
      { period: 5, timeRange: '12:35 - 01:20 PM', subject: 'Chemistry Lab Practical', unitTopic: 'Titration & Molarity Calculations', teacher: 'Dr. Alistair Ross', room: 'Science Lab 2' },
      { period: 6, timeRange: '01:25 - 02:10 PM', subject: 'Computer Science & Python', unitTopic: 'Data Structures & Recursion Lab', teacher: 'Mr. Anand Sharma', room: 'STEM Lab' },
      { period: 7, timeRange: '02:15 - 03:00 PM', subject: 'Physical Education & Athletics', unitTopic: 'Track Conditioning & Team Drills', teacher: 'Coach Briggs', room: 'Main Gymnasium' },
    ];
    const base10ASlots = [
      { period: 1, timeRange: '08:30 - 09:15 AM', subject: 'AP Physics Mechanics', unitTopic: 'Newtonian Kinematics & Vectors', teacher: 'Dr. Alistair Ross', room: 'Lab 204 North' },
      { period: 2, timeRange: '09:20 - 10:05 AM', subject: 'Algebra II Honors', unitTopic: 'Polynomial Functions & Graphs', teacher: 'Mrs. Oswald', room: 'Room 204' },
      { period: 3, timeRange: '10:15 - 11:00 AM', subject: 'World Literature', unitTopic: 'Modernist Poetry Analysis', teacher: 'Dr. Katherine Wells', room: 'Room 208' },
      { period: 4, timeRange: '11:05 - 11:50 AM', subject: 'Computer Science & AI', unitTopic: 'Neural Network Basics in Python', teacher: 'Mr. Anand Sharma', room: 'STEM Lab' },
      { period: 5, timeRange: '12:35 - 01:20 PM', subject: 'Remedial Math Lab', unitTopic: 'Problem Solving Workshop', teacher: 'Mrs. Oswald', room: 'Math Lab 1' },
      { period: 6, timeRange: '01:25 - 02:10 PM', subject: 'Global Economics & Civics', unitTopic: 'Macroeconomic Indicators', teacher: 'Mr. Marcus Vance', room: 'Room 304' },
    ];

    const generated: MasterTimetableSlot[] = [];
    for (const week of DEFAULT_TIMETABLE_WEEKS.slice(0, 2)) {
      for (const day of days) {
        const daySlots9B = day === 'Saturday' ? base9BSlots.slice(0, 4) : base9BSlots;
        daySlots9B.forEach((slot) => {
          const isCompleted = day === 'Monday' && slot.period === 1 && week === DEFAULT_TIMETABLE_WEEKS[0];
          const isLiveNow = day === 'Monday' && slot.period === 2 && week === DEFAULT_TIMETABLE_WEEKS[0];
          generated.push({
            id: `tt-${week.slice(0, 6).replace(/\s+/g, '')}-9B-${day}-P${slot.period}`,
            weekLabel: week,
            gradeSection: '9B',
            day,
            period: slot.period,
            timeRange: slot.timeRange,
            subject: slot.subject,
            unitTopic: slot.unitTopic,
            teacher: slot.teacher,
            room: slot.room,
            isPublished: true,
            publishedAt: 'Oct 25, 2026 • 04:30 PM',
            status: isCompleted ? 'COMPLETED' : isLiveNow ? 'LIVE_NOW' : 'UPCOMING',
            completedAt: isCompleted ? '09:15 AM' : undefined,
            completedByTeacher: isCompleted ? slot.teacher : undefined,
          });
        });

        const daySlots10A = day === 'Saturday' ? base10ASlots.slice(0, 4) : base10ASlots;
        daySlots10A.forEach((slot) => {
          generated.push({
            id: `tt-${week.slice(0, 6).replace(/\s+/g, '')}-10A-${day}-P${slot.period}`,
            weekLabel: week,
            gradeSection: '10A',
            day,
            period: slot.period,
            timeRange: slot.timeRange,
            subject: slot.subject,
            unitTopic: slot.unitTopic,
            teacher: slot.teacher,
            room: slot.room,
            isPublished: true,
            publishedAt: 'Oct 25, 2026 • 04:30 PM',
            status: 'UPCOMING',
          });
        });
      }
    }
    return generated;
  };

  const [masterTimetable, setMasterTimetable] = useState<MasterTimetableSlot[]>(() => buildInitialMasterTimetable());

  // Student Module Data (studentPeriods initialized live from masterTimetable for 9B)
  const [studentPeriods, setStudentPeriods] = useState<StudentPeriod[]>(() =>
    buildInitialMasterTimetable()
      .filter((s) => s.weekLabel === DEFAULT_TIMETABLE_WEEKS[0] && s.gradeSection === '9B' && s.day === 'Monday' && s.isPublished)
      .sort((a, b) => a.period - b.period)
      .map((s) => ({
        id: s.id,
        periodNumber: s.period,
        timeRange: s.timeRange,
        subject: s.subject,
        unitTopic: s.unitTopic,
        teacher: s.teacher,
        room: s.room,
        status: s.status,
        weekLabel: s.weekLabel,
        day: s.day,
        gradeSection: s.gradeSection,
        completedAt: s.completedAt,
        completedByTeacher: s.completedByTeacher,
        lectureNote: s.lectureNote,
      }))
  );

  // Principal & Governance Data
  const [principalAgenda, setPrincipalAgenda] = useState<PrincipalAgendaItem[]>([...INITIAL_PRINCIPAL_AGENDA]);
  const [principalCriticalAlerts, setPrincipalCriticalAlerts] = useState<PrincipalCriticalAlert[]>([...INITIAL_PRINCIPAL_CRITICAL_ALERTS]);
  const [principalStaffLeaves, setPrincipalStaffLeaves] = useState<PrincipalStaffLeaveItem[]>([...INITIAL_PRINCIPAL_STAFF_LEAVES]);
  const [bankHolidays, setBankHolidays] = useState<BankHolidayItem[]>([...db.bankHolidays]);
  const [staffPayrollRecords, setStaffPayrollRecords] = useState<StaffPayrollRecord[]>([...INITIAL_STAFF_PAYROLL_RECORDS]);
  const [principalSafeguardingCases, setPrincipalSafeguardingCases] = useState<PrincipalSafeguardingCase[]>([...INITIAL_PRINCIPAL_SAFEGUARDING_CASES]);
  const [principalExecutiveApprovals, setPrincipalExecutiveApprovals] = useState<PrincipalExecutiveApproval[]>([...INITIAL_PRINCIPAL_EXECUTIVE_APPROVALS]);
  const [studentTeacherApprovals, setStudentTeacherApprovals] = useState<StudentTeacherApprovalRequest[]>([...INITIAL_STUDENT_TEACHER_APPROVALS]);
  const [principalOperationsModules, setPrincipalOperationsModules] = useState<PrincipalOperationModule[]>([...INITIAL_PRINCIPAL_OPERATIONS_MODULES]);
  const [principalDefaulters, setPrincipalDefaulters] = useState(db.principalDefaulters);

  // Vice Principal Module State (Images 1-7)
  const [vpConflicts, setVpConflicts] = useState<VicePrincipalSchedulingConflict[]>([...db.vpConflicts]);
  const [vpLessonPlans, setVpLessonPlans] = useState<VicePrincipalLessonPlan[]>([...db.vpLessonPlans]);
  const [vpExams, setVpExams] = useState<VicePrincipalExamSession[]>([...db.vpExams]);
  const [vpPublicationQueue, setVpPublicationQueue] = useState<VicePrincipalPublicationQueueItem[]>([...db.vpPublicationQueue]);
  const [vpTeachers, setVpTeachers] = useState<VicePrincipalTeacherItem[]>([...db.vpTeachers]);

  // Parent Module State (Images 1-7)
  const [activeChildId, setActiveChildId] = useState<string>(db.activeChildId);
  const [parentChildren, setParentChildren] = useState<ParentChildProfile[]>([...db.parentChildren]);
  const [parentFees, setParentFees] = useState<ParentFeeItem[]>([...db.parentFees]);
  const [parentNotices, setParentNotices] = useState<ParentNoticeItem[]>([...db.parentNotices]);
  const [parentCertificates, setParentCertificates] = useState<ParentCertificateItem[]>([...db.parentCertificates]);
  const [parentTransport, setParentTransport] = useState<ParentTransportTelemetry>({ ...db.parentTransport });
  const [parentLeaves, setParentLeaves] = useState<ParentLeaveRequest[]>([...db.parentLeaves]);
  const [parentPtms, setParentPtms] = useState<ParentPtmBooking[]>([...db.parentPtms]);

  // Enterprise ERP Shared State (Hostel, Library, Inventory, Admissions CRM, Alumni, Events/Clubs)
  const [hostelBeds, setHostelBeds] = useState<HostelBedRecord[]>([...db.hostelBeds]);
  const [hostelMovements, setHostelMovements] = useState<HostelMovementRecord[]>([...db.hostelMovements]);
  const [hostelVisitors, setHostelVisitors] = useState<HostelVisitorRecord[]>([...db.hostelVisitors]);
  const [libraryBooks, setLibraryBooks] = useState<LibraryBookRecord[]>([...db.libraryBooks]);
  const [inventoryAssets, setInventoryAssets] = useState<InventoryAssetRecord[]>([...db.inventoryAssets]);
  const [admissionLeads, setAdmissionLeads] = useState<AdmissionLeadRecord[]>([...db.admissionLeads]);
  const [alumniProfiles, setAlumniProfiles] = useState<AlumniProfileRecord[]>([...db.alumniProfiles]);
  const [campusEventsAndClubs, setCampusEventsAndClubs] = useState<CampusEventClubRecord[]>([
    ...db.campusEventsAndClubs,
  ]);

  const activeChild = parentChildren.find(c => c.id === activeChildId) || parentChildren[0];

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // RBAC Permission Check
  const hasPermission = (module: string, action: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export'): boolean => {
    if (!currentUser) return false;
    if (
      currentUser.roleType === 'PRINCIPAL' ||
      currentUser.roleType === 'VICE_PRINCIPAL' ||
      currentUser.roleType === 'SUPER_ADMIN' ||
      currentUser.roleType === 'ADMIN'
    ) return true;

    const perm = currentUser.permissions.find(p => p.module === module);
    if (!perm) return false;

    switch (action) {
      case 'view': return perm.canView;
      case 'create': return perm.canCreate;
      case 'edit': return perm.canEdit;
      case 'delete': return perm.canDelete;
      case 'approve': return perm.canApprove;
      case 'export': return perm.canExport;
      default: return false;
    }
  };

  const login = (emailOrUsername: string, password?: string, preferredRole?: RoleType) => {
    const res = db.login(emailOrUsername, password, preferredRole);
    if (res.success && res.user) {
      setAuthenticatedUser(res.user);
      setCurrentUser(res.user);
      setCurrentRole(res.user.roleType);
      setSimulatorRole(res.user.roleType);
      setIsAuthenticated(true);
      setActiveTab('home');
      if (res.user.roleType === 'STUDENT' && res.user.fullName) {
        setSelectedStudentForAttendanceView(res.user.fullName);
      }
      setAuditLogs([...db.auditLogs]);
      showToast(`Signed in as ${res.user.fullName} (${res.user.roleType.replace('_', ' ')} Module Authorized)`);
    } else {
      showToast(res.error || 'Login failed');
    }
  };

  const register = (username: string, designation: string, email: string, password?: string, roleOverride?: RoleType) => {
    const res = db.register(username, designation, email, password, roleOverride);
    if (res.success && res.user) {
      setAuthenticatedUser(res.user);
      setCurrentUser(res.user);
      setCurrentRole(res.user.roleType);
      setSimulatorRole(res.user.roleType);
      setIsAuthenticated(true);
      setActiveTab('home');
      setAuditLogs([...db.auditLogs]);
      showToast(`Account registered for ${res.user.fullName} • Authorized for ${res.user.roleType.replace('_', ' ')} Module`);
    }
  };

  const logout = () => {
    db.logout();
    setIsAuthenticated(false);
    setCurrentUser(null);
    setAuthenticatedUser(null);
    setAuthView('login');
    showToast('Signed out of workspace');
  };

  const setRole = (role: RoleType) => {
    const isAdminSession =
      authenticatedUser?.roleType === 'ADMIN' || authenticatedUser?.roleType === 'SUPER_ADMIN';

    if (!isAdminSession && role !== authenticatedUser?.roleType) {
      showToast(`Access Restricted: Your account is authorized only for the ${authenticatedUser?.roleType} module.`);
      return;
    }

    if (USERS[role]) {
      setCurrentRole(role);
      setCurrentUser(USERS[role]);
      db.currentUser = USERS[role];
      setSimulatorRole(role);
      setActiveTab('home');
      showToast(`Admin Master View: Switched to ${role.replace('_', ' ')} Module`);
    }
  };

  // Student Actions
  const submitStudentTask = (
    taskId: string,
    submissionData?: {
      fileName?: string;
      fileSize?: string;
      fileUrl?: string;
      note?: string;
    }
  ) => {
    const updated = db.submitStudentTask(taskId, submissionData);
    if (updated) {
      setStudentTasks([...db.studentTasks]);
      setTeacherTasks([...db.teacherTasks]);
      setAuditLogs([...db.auditLogs]);
      showToast(
        submissionData?.fileName
          ? `Uploaded "${submissionData.fileName}" for "${updated.title}" (Synced to Teacher Portal)`
          : `Submitted solution for "${updated.title}"`
      );
    }
  };

  const submitAbsenceExcuse = (date: string, reason: string, attachmentName?: string) => {
    const excuse = db.submitAbsenceExcuse(date, reason, attachmentName);
    setAbsenceExcuses([...db.absenceExcuses]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Absence excuse for ${excuse.date} submitted • Sent to Class Teacher (Mrs. Oswald) for approval`);
  };

  const reviewStudentAbsenceExcuse = (
    excuseId: string,
    decision: 'APPROVED' | 'REJECTED',
    teacherNote?: string
  ) => {
    const updated = db.reviewStudentAbsenceExcuse(excuseId, decision, teacherNote);
    if (updated) {
      setAbsenceExcuses([...db.absenceExcuses]);
      setAuditLogs([...db.auditLogs]);
      showToast(
        `${decision === 'APPROVED' ? 'Approved' : 'Rejected'} ${updated.studentName}'s absence excuse (${updated.date}) • Synced to Student Portal`
      );
    }
  };

  // Teacher Attendance (Date-Aware, Grade-Wise & Live Synced to Student + Admin Portals)
  const setStudentAttendance = (
    studentId: string,
    status: 'PRESENT' | 'ABSENT' | 'LATE',
    dateStr: string = activeAttendanceDate,
    periodSubject: string = 'Period 1 • Mathematics'
  ) => {
    const std = db.setStudentAttendance(studentId, status, dateStr, periodSubject);
    setTeacherStudents([...db.teacherStudents]);
    setStudents([...db.students]);
    setStudentAttendanceLedger([...db.studentAttendanceLedger]);
    setAttendanceHeatmap([...db.attendanceHeatmap]);
    setAuditLogs([...db.auditLogs]);
    if (std) {
      setSelectedStudentForAttendanceView(std.fullName);
      showToast(
        `Marked ${std.fullName} as ${status} on ${dateStr} • Synced to ${std.fullName}'s Student & Admin Portals`
      );
    }
  };

  const publishGradeAttendance = (
    gradeLabel: string,
    entries: Array<{ studentId: string; status: 'PRESENT' | 'ABSENT' | 'LATE' }>,
    dateStr: string = activeAttendanceDate,
    periodSubject: string = 'Period 1 • Mathematics'
  ) => {
    const result = db.publishGradeAttendance(gradeLabel, entries, dateStr, periodSubject);
    setTeacherStudents([...db.teacherStudents]);
    setStudents([...db.students]);
    setStudentAttendanceLedger([...db.studentAttendanceLedger]);
    setPublishedAttendanceBatches([...db.publishedAttendanceBatches]);
    setAttendanceHeatmap([...db.attendanceHeatmap]);
    setAuditLogs([...db.auditLogs]);
    if (result.studentNames.length > 0 && (!currentUser || currentUser.roleType !== 'STUDENT')) {
      setSelectedStudentForAttendanceView(result.studentNames[0]);
    }
    showToast(
      `Published ${gradeLabel} Attendance (${result.updatedCount} students) for ${dateStr} • Live in Student & Admin Portals`
    );
    return result;
  };

  const markAllStudentsPresent = (
    dateStr: string = activeAttendanceDate,
    sectionFilter: string = 'ALL',
    periodSubject: string = 'Period 1 • Mathematics'
  ) => {
    db.markAllStudentsPresent(dateStr, sectionFilter, periodSubject);
    setTeacherStudents([...db.teacherStudents]);
    setStudents([...db.students]);
    setStudentAttendanceLedger([...db.studentAttendanceLedger]);
    setAttendanceHeatmap([...db.attendanceHeatmap]);
    setAuditLogs([...db.auditLogs]);
    showToast(
      `Marked all students in ${sectionFilter === 'ALL' ? 'all sections' : `Section ${sectionFilter}`} as Present for ${dateStr}`
    );
  };

  // Teacher Grading
  const updateStudentGrade = (studentId: string, score: number | null, note?: string) => {
    db.updateStudentGrade(studentId, score, note);
    setTeacherStudents([...db.teacherStudents]);
  };

  // Teacher Tasks
  const createTask = (
    title: string,
    type: 'HOMEWORK' | 'ASSIGNMENT',
    gradeSection: string,
    dueDate: string,
    description?: string
  ) => {
    const newTask = db.createTask(title, type, gradeSection, dueDate, description);
    setTeacherTasks([...db.teacherTasks]);
    setStudentTasks([...db.studentTasks]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Published ${type}: "${title}" to ${gradeSection} (Synced to Student Portal)`);
    return newTask;
  };

  const gradeStudentTaskSubmission = (teacherTaskId: string, score: number, feedback: string) => {
    const updated = db.gradeStudentTaskSubmission(teacherTaskId, score, feedback);
    if (updated) {
      setTeacherTasks([...db.teacherTasks]);
      setStudentTasks([...db.studentTasks]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Graded "${updated.title}" (${score}/100) • Synced to Student Portal`);
    }
  };

  const submitTeacherLeaveRequest = (data: {
    leaveType: 'Casual' | 'Medical' | 'Duty';
    startDate?: string;
    endDate?: string;
    durationDates?: string;
    note: string;
  }) => {
    const leave = db.submitTeacherLeaveRequest(data);
    setPrincipalStaffLeaves([...db.principalStaffLeaves]);
    setAuditLogs([...db.auditLogs]);
    showToast(
      `Leave request (${leave.durationDates} • ${leave.leaveDays ?? 1} working day(s)) sent to Principal for approval`
    );
  };

  const addBankHoliday = (holiday: BankHolidayItem) => {
    db.addBankHoliday(holiday);
    setBankHolidays([...db.bankHolidays]);
    setPrincipalStaffLeaves([...db.principalStaffLeaves]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Added official bank holiday: ${holiday.name} (${holiday.date})`);
  };

  const removeBankHoliday = (date: string) => {
    db.removeBankHoliday(date);
    setBankHolidays([...db.bankHolidays]);
    setPrincipalStaffLeaves([...db.principalStaffLeaves]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Removed bank holiday (${date}) • Leave calculations updated`);
  };

  // Parent Comms
  const sendParentMessage = (parentId: string, replyText: string) => {
    db.sendParentMessage(parentId, replyText);
    setParentMessages([...db.parentMessages]);
  };

  // Admin Actions
  const admitStudent = (data: {
    fullName: string;
    grade: string;
    section: string;
    gender: 'MALE' | 'FEMALE' | 'OTHER';
    parentName: string;
    parentPhone: string;
    parentEmail: string;
    busRoute?: string;
  }) => {
    const newStudent = db.admitStudent(data);
    setStudents([...db.students]);
    setTeacherStudents([...db.teacherStudents]);
    setTeacherClasses([...db.teacherClasses]);
    setClassSections([...db.classSections]);
    setParentMessages([...db.parentMessages]);
    setFeeInvoices([...db.feeInvoices]);
    setAuditLogs([...db.auditLogs]);

    // Ensure the student's section has a published weekly timetable ready
    const hasSectionTimetable = masterTimetable.some(
      (s) => s.gradeSection.toLowerCase() === data.section.toLowerCase()
    );
    if (!hasSectionTimetable) {
      generateWeeklyTimetable({
        weekLabel: activeTimetableWeek,
        gradeSection: data.section,
        autoPublish: true,
      });
    }

    const matchedSection = db.classSections.find(
      (cs) => cs.section.toLowerCase() === data.section.toLowerCase()
    );
    const teacherLabel = matchedSection?.classTeacher || 'Mrs. Oswald';
    showToast(
      `Admitted ${newStudent.fullName} (${newStudent.admissionNo}) to ${newStudent.grade} (${newStudent.section}) • Student Login: "${newStudent.fullName}" or "${newStudent.admissionNo}" • Synced to ${teacherLabel}`
    );
  };

  const updateStudent = (id: string, updates: Partial<Student>) => {
    const updated = db.updateStudent(id, updates);
    if (updated) {
      setStudents([...db.students]);
      setTeacherStudents([...db.teacherStudents]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Updated profile for ${updated.fullName}`);
    }
  };

  const archiveStudent = (id: string) => {
    const deleted = db.archiveStudent(id);
    if (deleted) {
      setStudents([...db.students]);
      setTeacherStudents([...db.teacherStudents]);
      setTeacherClasses([...db.teacherClasses]);
      setClassSections([...db.classSections]);
      setFeeInvoices([...db.feeInvoices]);
      setStudentAttendanceLedger([...db.studentAttendanceLedger]);
      setAuditLogs([...db.auditLogs]);
      showToast(
        `Permanently deleted student ${deleted.fullName} (${deleted.admissionNo})`
      );
    }
  };

  const addStaffMember = (data: {
    fullName: string;
    designation: string;
    department: AdminStaffMember['department'];
    email: string;
    phone: string;
    qualification: string;
    classesAssigned: string[];
    workloadPeriods: number;
  }) => {
    const newStaff = db.addStaffMember(data);
    setStaffMembers([...db.staffMembers]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Onboarded ${newStaff.fullName} to ${newStaff.department}`);
  };

  const updateStaffMember = (id: string, updates: Partial<AdminStaffMember>) => {
    const updated = db.updateStaffMember(id, updates);
    if (updated) {
      setStaffMembers([...db.staffMembers]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Updated staff details for ${updated.fullName}`);
    }
  };

  const deleteStaffMember = (id: string) => {
    const deleted = db.deleteStaffMember(id);
    if (deleted) {
      setStaffMembers([...db.staffMembers]);
      setStaffPayrollRecords([...db.staffPayrollRecords]);
      setPrincipalStaffLeaves([...db.principalStaffLeaves]);
      setAuditLogs([...db.auditLogs]);
      showToast(
        `Permanently deleted ${deleted.fullName} (${deleted.employeeId}) from Faculty & Staff`
      );
    }
  };

  const recordFeePayment = (invoiceId: string, amount: number, paymentMethod: string) => {
    const inv = db.recordFeePayment(invoiceId, amount, paymentMethod);
    if (inv) {
      setFeeInvoices([...db.feeInvoices]);
      setStudents([...db.students]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Recorded $${amount} fee payment for ${inv.studentName}`);
    }
  };

  const updateSafetyIncident = (id: string, status: SafetyIncident['status'], note?: string) => {
    const inc = db.updateSafetyIncident(id, status, note);
    if (inc) {
      setSafetyIncidents([...db.safetyIncidents]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Updated Case #${inc.caseNumber} status to ${status}`);
    }
  };

  const processApproval = (id: string, action: 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED', comment?: string) => {
    const app = db.processApproval(id, action, comment);
    if (app) {
      setApprovals([...db.approvals]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Requisition marked as ${action}`);
    }
  };

  const updateRbacPermission = (role: RoleType, moduleId: string, field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' | 'canApprove' | 'canExport', value: boolean) => {
    db.updateRbacPermission(role, moduleId, field, value);
    setAuditLogs([...db.auditLogs]);
    showToast(`Updated ${role} ${moduleId} permissions`);
  };

  const createIncident = (data: Partial<SafetyIncident>) => {
    const newInc: SafetyIncident = {
      id: `safe-${Date.now()}`,
      caseNumber: `SAFE-2026-${Math.floor(100 + Math.random() * 900)}`,
      category: data.category || 'Child Safety',
      risk: data.risk || 'HIGH',
      status: 'REPORTED',
      isAnonymous: data.isAnonymous ?? true,
      reporterName: data.reporterName,
      reporterRole: data.reporterRole,
      assignedInvestigator: 'Arthur Clark (Director of Student Safety)',
      campusId: 'camp-01',
      campusName: 'Main Campus',
      location: data.location || 'Campus Ground',
      dateTime: 'Just now',
      description: data.description || '',
      evidenceUrls: [],
      slaDeadline: '24 Hours SLA',
      isSlaBreached: false,
      investigationNotes: [],
      createdAt: 'Just now',
      updatedAt: 'Just now',
    };
    db.safetyIncidents.unshift(newInc);
    setSafetyIncidents([...db.safetyIncidents]);
    showToast(`Case ${newInc.caseNumber} logged securely`);
  };

  const updateIncidentStatus = (id: string, status: IncidentStatus, actionTaken?: string) => {
    updateSafetyIncident(id, status, actionTaken);
  };

  const markAttendance = (studentId: string, status: AttendanceRecord['status']) => {
    setStudentAttendance(studentId, status === 'EXCUSED' ? 'LATE' : (status as any));
  };

  const batchMarkAttendance = () => {
    markAllStudentsPresent();
  };

  const dispatchCriticalAlert = (alertId: string, actionType: string) => {
    const res = db.dispatchCriticalAlert(alertId, actionType);
    if (res) {
      setPrincipalCriticalAlerts([...db.principalCriticalAlerts]);
      showToast(`Action dispatched: ${res.actionLabel}`);
    }
  };

  const processPrincipalStaffLeave = (leaveId: string, action: 'APPROVED' | 'REJECTED', remark?: string) => {
    const res = db.processPrincipalStaffLeave(leaveId, action, remark);
    if (res) {
      setPrincipalStaffLeaves([...db.principalStaffLeaves]);
      setStaffMembers([...db.staffMembers]);
      setStaffPayrollRecords([...db.staffPayrollRecords]);
      setAuditLogs([...db.auditLogs]);
      showToast(
        `Staff leave for ${res.staffName} (${res.leaveDays ?? 1} working day(s)) marked as ${action} (Synced to Teacher & Balances)`
      );
    }
  };

  const disburseStaffPayroll = (payrollId: string) => {
    const res = db.disburseStaffPayroll(payrollId);
    if (res) {
      setStaffPayrollRecords([...db.staffPayrollRecords]);
      setStaffMembers([...db.staffMembers]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Disbursed ${res.monthlySalaryFormatted} to ${res.staffName}'s ${res.bankName} account (UTR: ${res.utrNumber})`);
    }
  };

  const disburseAllStaffPayroll = () => {
    const count = db.disburseAllStaffPayroll();
    setStaffPayrollRecords([...db.staffPayrollRecords]);
    setStaffMembers([...db.staffMembers]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Processed & credited salary to bank accounts for all ${count} pending staff members`);
  };

  const createSafeguardingCase = (data: {
    title: string;
    category: PrincipalSafeguardingCase['category'];
    severity: PrincipalSafeguardingCase['severity'];
    studentMaskedId?: string;
    details?: string;
  }) => {
    const newCase = db.createSafeguardingCase(data);
    setPrincipalSafeguardingCases([...db.principalSafeguardingCases]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Logged Safeguarding ${newCase.caseNo} & assigned to Officer Davis`);
  };

  const updateSafeguardingCaseStep = (caseId: string, step: number) => {
    const res = db.updateSafeguardingCaseStep(caseId, step);
    if (res) {
      setPrincipalSafeguardingCases([...db.principalSafeguardingCases]);
      showToast(`Updated case stage to step ${step}`);
    }
  };

  const processExecutiveApprovalAction = (approvalId: string, action: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED', note?: string) => {
    const res = db.processExecutiveApprovalAction(approvalId, action, note);
    if (res) {
      setPrincipalExecutiveApprovals([...db.principalExecutiveApprovals]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Executive decision (${action.replace('_', ' ')}) synced to ${res.requesterName}'s account`);
    }
  };

  const submitExecutiveApprovalRequest = (data: {
    title: string;
    categoryBadge: string;
    description: string;
    amount?: string;
    isEmergency?: boolean;
  }) => {
    const created = db.submitExecutiveApprovalRequest(data);
    setPrincipalExecutiveApprovals([...db.principalExecutiveApprovals]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Submitted "${created.title}" to Principal Executive Approvals queue`);
  };

  const submitStudentTeacherApprovalRequest = (data: {
    studentName?: string;
    gradeSection?: string;
    gradeLabel?: string;
    rollNo?: number;
    targetTeacherName?: string;
    categoryBadge: string;
    title: string;
    description: string;
    attachmentOrDetail?: string;
    isUrgent?: boolean;
  }) => {
    const created = db.submitStudentTeacherApprovalRequest(data);
    setStudentTeacherApprovals([...db.studentTeacherApprovals]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Sent "${created.title}" to Class Teacher ${created.targetTeacherName} (${created.gradeLabel})`);
  };

  const reviewStudentTeacherApproval = (
    requestId: string,
    action: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED',
    teacherNote?: string
  ) => {
    const res = db.reviewStudentTeacherApproval(requestId, action, teacherNote);
    if (res) {
      setStudentTeacherApprovals([...db.studentTeacherApprovals]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Class Teacher decision (${action.replace('_', ' ')}) synced to ${res.studentName}'s dashboard`);
    }
  };

  const triggerEmergencyProtocol = (protocol: 'LOCKDOWN' | 'BROADCAST' | 'EVACUATE', details?: string) => {
    db.triggerEmergencyProtocol(protocol, details);
    showToast(`EMERGENCY ${protocol} triggered across campus!`);
  };

  const sendFeeReminder = (defaulterId: string) => {
    const res = db.sendFeeReminder(defaulterId);
    if (res) {
      showToast(`Fee reminder sent to guardian of ${res.studentName} (${res.noticeLevel})`);
    }
  };

  const addStaffObservationNote = (staffId: string, noteData: { author: string; rating: number; cycle: string; notes: string; commendation?: string }) => {
    const res = db.addStaffObservationNote(staffId, noteData);
    if (res) {
      setStaffMembers([...db.staffMembers]);
      showToast(`Logged observation appraisal (${noteData.rating}★)`);
    }
  };

  const updateStaffWorkload = (staffId: string, workloadPeriods: number, classesAssigned: string[]) => {
    const res = db.updateStaffWorkload(staffId, workloadPeriods, classesAssigned);
    if (res) {
      setStaffMembers([...db.staffMembers]);
      showToast(`Workload updated: ${workloadPeriods} periods/week`);
    }
  };

  const updateStaffLiveStatus = (staffId: string, liveStatusText: string, roomLocation: string) => {
    const res = db.updateStaffLiveStatus(staffId, liveStatusText, roomLocation);
    if (res) {
      setStaffMembers([...db.staffMembers]);
      showToast(`Updated location for ${res.fullName}`);
    }
  };

  const issueStaffCommendation = (staffId: string, commendationTitle: string, note: string) => {
    const res = db.issueStaffCommendation(staffId, commendationTitle, note);
    if (res) {
      setStaffMembers([...db.staffMembers]);
      showToast(`Conferred citation "${commendationTitle}" to ${res.fullName}`);
    }
  };

  const updateSafeguardingCaseDetails = (caseId: string, note: string) => {
    const res = db.updateSafeguardingCaseDetails(caseId, note);
    if (res) {
      setPrincipalSafeguardingCases([...db.principalSafeguardingCases]);
      showToast(`Updated case record for ${res.caseNo}`);
    }
  };

  const closeSafeguardingCase = (caseId: string, resolutionSummary: string) => {
    const res = db.closeSafeguardingCase(caseId, resolutionSummary);
    if (res) {
      setPrincipalSafeguardingCases([...db.principalSafeguardingCases]);
      showToast(`Closed safeguarding case ${res.caseNo}`);
    }
  };

  const recordCohortIntervention = (
    cohortName: string,
    intervention: { targetFloor: number; remediationAction: string; assignedMentor: string; parentNoticeDispatched: boolean }
  ) => {
    db.recordCohortIntervention(cohortName, intervention);
    setAuditLogs([...db.auditLogs]);
    showToast(`Remediation Directive committed for ${cohortName}`);
  };

  const recordFeeConcession = (studentId: string, waiverPercent: number, reason: string) => {
    const res = db.recordFeeConcession(studentId, waiverPercent, reason);
    if (res) {
      setPrincipalDefaulters([...db.principalDefaulters]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Financial relief (${waiverPercent}%) applied for ${res.studentName}`);
    }
  };

  const recordFeeNoticeDispatch = (studentId: string, channel: string, customNotice?: string) => {
    const res = db.recordFeeNoticeDispatch(studentId, channel, customNotice);
    if (res) {
      setPrincipalDefaulters([...db.principalDefaulters]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Notice sent via ${channel} to guardians of ${res.studentName}`);
    }
  };

  const dispatchSubsystemAction = (subsystemId: string, actionName: string, detail: string) => {
    db.dispatchSubsystemAction(subsystemId, actionName, detail);
    setAuditLogs([...db.auditLogs]);
    showToast(`Directive executed: ${actionName}`);
  };

  // Vice Principal Workspace Actions
  const resolveVpConflict = (conflictId: string, resolutionAction: string) => {
    const res = db.resolveVpConflict(conflictId, resolutionAction);
    if (res) {
      setVpConflicts([...db.vpConflicts]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Conflict resolved: ${res.title}`);
    }
  };

  const updateVpLessonPlanStatus = (planId: string, status: 'APPROVED' | 'NEEDS_REVISION' | 'REJECTED', note?: string) => {
    const res = db.updateVpLessonPlanStatus(planId, status, note);
    if (res) {
      setVpLessonPlans([...db.vpLessonPlans]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Lesson plan updated: ${status}`);
    }
  };

  const publishVpExamResult = (queueItemId: string) => {
    const res = db.publishVpExamResult(queueItemId);
    if (res) {
      setVpPublicationQueue([...db.vpPublicationQueue]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Published official results for ${res.title}`);
    }
  };

  const pingTeacherReminder = (teacherId: string, customMessage?: string) => {
    const res = db.pingTeacherReminder(teacherId, customMessage);
    if (res) {
      setAuditLogs([...db.auditLogs]);
      showToast(`Filing reminder sent to ${res.name}`);
    }
  };

  const addPeriodOverride = (data: {
    period: string;
    class: string;
    room: string;
    teacher: string;
    subject?: string;
    unitTopic?: string;
    day?: MasterTimetableSlot['day'];
    timeRange?: string;
  }) => {
    db.addPeriodOverride(data);
    setAuditLogs([...db.auditLogs]);

    // Parse period number (e.g., "Period 2 (09:20 - 10:05 AM)" -> 2)
    const periodMatch = data.period.match(/\d+/);
    const periodNum = periodMatch ? parseInt(periodMatch[0], 10) : 2;
    const defaultTimings: Record<number, string> = {
      1: '08:30 - 09:15 AM',
      2: '09:20 - 10:05 AM',
      3: '10:15 - 11:00 AM',
      4: '11:05 - 11:50 AM',
      5: '12:35 - 01:20 PM',
      6: '01:25 - 02:10 PM',
      7: '02:15 - 03:00 PM',
    };
    const normalizedSection = data.class.replace(/^Grade\s*/i, '').replace(/^Sec\s*/i, '').trim() || '9B';
    const targetDay = data.day || activeScheduleDay;

    addOrUpdateTimetableSlot({
      weekLabel: activeTimetableWeek,
      gradeSection: normalizedSection,
      day: targetDay,
      period: periodNum,
      timeRange: data.timeRange || defaultTimings[periodNum] || '09:20 - 10:05 AM',
      subject: data.subject || (data.teacher.includes('(') ? data.teacher.split('(')[1].replace(')', '').trim() : 'Scheduled Period Override'),
      unitTopic: data.unitTopic || `Authorized Override • Assigned by Vice Principal`,
      teacher: data.teacher.split('(')[0].trim() || data.teacher,
      room: data.room,
      isPublished: true,
      status: 'UPCOMING',
    });

    showToast(
      `Period ${periodNum} (${normalizedSection} • ${targetDay}) updated & synced to Student & Teacher Portals`
    );
  };

  // ================= PARENT MODULE HANDLERS (Images 1-7) =================
  const switchActiveChild = (childId: string) => {
    db.switchActiveChild(childId);
    setActiveChildId(childId);
    const child = parentChildren.find(c => c.id === childId);
    if (child) {
      showToast(`Switched active profile to ${child.fullName}`);
    }
  };

  const payParentFee = (feeId: string, paymentMethod?: string) => {
    const fee = db.payParentFee(feeId, paymentMethod);
    setParentFees([...db.parentFees]);
    setParentChildren([...db.parentChildren]);
    if (fee) {
      showToast(`Payment receipt ${fee.receiptNo} generated for ₹${fee.amount.toLocaleString('en-IN')}`);
    }
  };

  const payAllPendingFees = (childId: string, paymentMethod?: string) => {
    const result = db.payAllPendingFees(childId, paymentMethod);
    setParentFees([...db.parentFees]);
    setParentChildren([...db.parentChildren]);
    showToast(`Cleared all dues: ₹${result.totalPaid.toLocaleString('en-IN')} (Receipt ${result.receiptNo})`);
  };

  const acknowledgeParentNotice = (noticeId: string) => {
    const notice = db.acknowledgeParentNotice(noticeId);
    setParentNotices([...db.parentNotices]);
    if (notice) {
      showToast(`Acknowledged receipt of: "${notice.title}"`);
    }
  };

  const registerParentNoticeEvent = (noticeId: string) => {
    const notice = db.registerParentNoticeEvent(noticeId);
    setParentNotices([...db.parentNotices]);
    if (notice) {
      showToast(`Registration confirmed for "${notice.title}"`);
    }
  };

  const requestParentCertificate = (data: {
    childId?: string;
    studentName?: string;
    type: ParentCertificateItem['type'];
    purpose: string;
    signedBy?: string;
  }) => {
    const newCert = db.requestParentCertificate(data);
    setParentCertificates([...db.parentCertificates]);
    setStudentAchievements([...db.studentAchievements]);
    setAuditLogs([...db.auditLogs]);
    showToast(
      `Generated verified ${newCert.title} for ${newCert.childName} (Code: ${newCert.verificationCode})`
    );
    return newCert;
  };

  const verifyCertificateByCode = (code: string) => {
    return db.verifyCertificateByCode(code);
  };

  const applyParentStudentLeave = (data: { childId: string; startDate: string; endDate: string; reason: string; type: ParentLeaveRequest['type'] }) => {
    const newLeave = db.applyParentStudentLeave(data);
    setParentLeaves([...db.parentLeaves]);
    showToast(`Leave application submitted for approval`);
  };

  const bookParentPtmSlot = (data: { childId: string; timeSlot: string; teacherName: string; subject: string; venue?: string }) => {
    const newBooking = db.bookParentPtmSlot(data);
    setParentPtms([...db.parentPtms]);
    showToast(`PTM Slot booked with ${data.teacherName} at ${data.timeSlot}`);
  };

  const linkNewChild = (data: { fullName: string; grade: string; section: string; rollNo: number; curriculum: 'CBSE' | 'IB' | 'ICSE' }) => {
    const newChild = db.linkNewChild(data);
    setParentChildren([...db.parentChildren]);
    showToast(`Linked student ${newChild.fullName} successfully!`);
  };

  // ================= HOSTEL, LIBRARY, INVENTORY, ADMISSIONS, ALUMNI & EVENTS HANDLERS =================
  const allocateOrTransferHostelBed = (
    bedId: string,
    studentName: string | null,
    grade: string = '9-B',
    targetTransferBedId?: string
  ) => {
    const res = db.allocateOrTransferHostelBed(bedId, studentName, grade, targetTransferBedId);
    if (res) {
      setHostelBeds([...db.hostelBeds]);
      setStudents([...db.students]);
      setAuditLogs([...db.auditLogs]);
      if (targetTransferBedId) {
        showToast(`Transferred ${res.studentName} to bed ${res.bedId} (${res.room})`);
      } else if (studentName) {
        showToast(`Allocated bed ${bedId} to ${studentName} (${grade})`);
      } else {
        showToast(`Vacated bed ${bedId} — Marked Available`);
      }
    }
  };

  const updateHostelBedAttendance = (
    bedId: string,
    status?: HostelBedRecord['attendanceStatus']
  ) => {
    const res = db.updateHostelBedAttendance(bedId, status);
    if (res) {
      setHostelBeds([...db.hostelBeds]);
      setAuditLogs([...db.auditLogs]);
      showToast(
        `Updated hostel roll-call for ${res.studentName || res.bedId}: ${res.attendanceStatus}`
      );
    }
  };

  const addHostelMovement = (data: {
    studentName: string;
    room: string;
    departure: string;
    purpose: string;
    destination: string;
    expectedReturn: string;
    authorizedBy?: string;
  }) => {
    const mv = db.addHostelMovement(data);
    setHostelMovements([...db.hostelMovements]);
    setHostelBeds([...db.hostelBeds]);
    setApprovals([...db.approvals]);
    setAuditLogs([...db.auditLogs]);
    showToast(
      `Issued Hostel Movement Gate Pass (${mv.id}) for ${mv.studentName} → ${mv.destination}`
    );
  };

  const markHostelMovementReturned = (movementId: string) => {
    const mv = db.markHostelMovementReturned(movementId);
    if (mv) {
      setHostelMovements([...db.hostelMovements]);
      setHostelBeds([...db.hostelBeds]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Verified return for ${mv.studentName} (${mv.actualReturn})`);
    }
  };

  const addHostelVisitor = (data: {
    visitorName: string;
    relation: string;
    visitingStudent: string;
    room: string;
    idProofType?: string;
  }) => {
    const nv = db.addHostelVisitor(data);
    setHostelVisitors([...db.hostelVisitors]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Logged verified visitor entry for ${nv.visitorName} (${nv.entryTime})`);
  };

  const checkoutHostelVisitor = (visitorId: string) => {
    const v = db.checkoutHostelVisitor(visitorId);
    if (v) {
      setHostelVisitors([...db.hostelVisitors]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Checked out visitor ${v.visitorName} at ${v.exitTime}`);
    }
  };

  const addLibraryBook = (data: {
    title: string;
    author: string;
    isbn?: string;
    category: LibraryBookRecord['category'];
    totalCopies: number;
    isDigitalResource?: boolean;
  }) => {
    const newBook = db.addLibraryBook(data);
    setLibraryBooks([...db.libraryBooks]);
    setStudyMaterials([...db.studyMaterials]);
    setAuditLogs([...db.auditLogs]);
    showToast(
      `Added "${newBook.title}" (${newBook.totalCopies} copies)${
        data.isDigitalResource ? ' & synced to Student E-Library!' : ' to Library Catalogue!'
      }`
    );
  };

  const issueOrReturnLibraryBook = (
    bookId: string,
    action: 'ISSUE' | 'RETURN' | 'RENEW' | 'RESERVE' | 'CLEAR_FINE' | 'LOST_DAMAGED',
    studentName: string = 'Elena Vance (9-B)'
  ) => {
    const updated = db.issueOrReturnLibraryBook(bookId, action, studentName);
    if (updated) {
      setLibraryBooks([...db.libraryBooks]);
      setAuditLogs([...db.auditLogs]);
      const actionLabels: Record<typeof action, string> = {
        ISSUE: `Issued "${updated.title}" to ${studentName} (Due: ${updated.dueDate})`,
        RETURN: `Recorded return for "${updated.title}" • Copy restored to shelf`,
        RENEW: `Renewed "${updated.title}" (+14 days) for ${updated.borrower}`,
        RESERVE: `Reserved "${updated.title}" for ${studentName}`,
        CLEAR_FINE: `Cleared overdue library fine for "${updated.title}"`,
        LOST_DAMAGED: `Flagged "${updated.title}" as Lost/Damaged (Replacement fee ₹450 applied)`,
      };
      showToast(actionLabels[action]);
    }
  };

  const addInventoryAssetOrder = (data: {
    item: string;
    category: InventoryAssetRecord['category'];
    stock: string;
    vendor: string;
    amount: string;
  }) => {
    const newAsset = db.addInventoryAssetOrder(data);
    setInventoryAssets([...db.inventoryAssets]);
    setPrincipalExecutiveApprovals([...db.principalExecutiveApprovals]);
    setAuditLogs([...db.auditLogs]);
    showToast(
      `Raised ${newAsset.poNumber} for "${newAsset.item}" (${newAsset.amount}) • Synced to Principal Approvals`
    );
  };

  const advanceInventoryAssetStatus = (code: string) => {
    const updated = db.advanceInventoryAssetStatus(code);
    if (updated) {
      setInventoryAssets([...db.inventoryAssets]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Updated ${updated.poNumber} (${updated.item}) status to: ${updated.poStatus}`);
    }
  };

  const advanceAdmissionLead = (leadId: string) => {
    const updated = db.advanceAdmissionLead(leadId);
    if (updated) {
      setAdmissionLeads([...db.admissionLeads]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Advanced ${updated.candidateName} to stage: ${updated.stage}`);
    }
  };

  const addAdmissionLead = (data: Omit<AdmissionLeadRecord, 'id'>) => {
    db.addAdmissionLead(data);
    setAdmissionLeads([...db.admissionLeads]);
  };

  const addAlumniProfile = (data: Omit<AlumniProfileRecord, 'id' | 'mentorshipSlotsBooked'>) => {
    const alm = db.addAlumniProfile(data);
    setAlumniProfiles([...db.alumniProfiles]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Added ${alm.name} (${alm.graduationYear}) to Alumni & Mentorship Network`);
  };

  const bookAlumniMentorship = (alumniId: string, studentName: string = 'Elena Vance') => {
    const alm = db.bookAlumniMentorship(alumniId, studentName);
    if (alm) {
      setAlumniProfiles([...db.alumniProfiles]);
      setAuditLogs([...db.auditLogs]);
      showToast(`Booked career mentorship session with ${alm.name} (${alm.organization})`);
    }
  };

  const addCampusEventOrClub = (
    data: Omit<CampusEventClubRecord, 'id' | 'certificateIssuedCount'>
  ) => {
    const ev = db.addCampusEventOrClub(data);
    setCampusEventsAndClubs([...db.campusEventsAndClubs]);
    setAuditLogs([...db.auditLogs]);
    showToast(`Created ${ev.category}: "${ev.name}" at ${ev.venue}`);
  };

  const issueEventClubCertificate = (eventId: string, studentName: string = 'Elena Vance') => {
    const cert = db.issueEventClubCertificate(eventId, studentName);
    if (cert) {
      setCampusEventsAndClubs([...db.campusEventsAndClubs]);
      setParentCertificates([...db.parentCertificates]);
      setStudentAchievements([...db.studentAchievements]);
      setAuditLogs([...db.auditLogs]);
      showToast(
        `Issued ${cert.title} to ${studentName} (QR Code: ${cert.verificationCode}) • Synced to Vault & Student Honors!`
      );
    }
    return cert;
  };

  // ================= MASTER TIMETABLE BUILDER, PUBLISHER & TEACHER COMPLETION =================
  const addTimetableWeek = (weekLabel: string) => {
    const trimmed = weekLabel.trim();
    if (!trimmed) return;
    if (!availableTimetableWeeks.includes(trimmed)) {
      setAvailableTimetableWeeks((prev) => [...prev, trimmed]);
    }
    setActiveTimetableWeek(trimmed);
    showToast(`Created & selected timetable week: "${trimmed}"`);
  };

  const syncTimetableToTeacherAndStudent = (
    updatedSlots: MasterTimetableSlot[],
    targetWeek: string,
    targetDay: MasterTimetableSlot['day'] = activeScheduleDay
  ) => {
    // Sync active day Grade 9B slots to studentPeriods
    const published9BSlots = updatedSlots
      .filter((s) => s.weekLabel === targetWeek && s.gradeSection === '9B' && s.day === targetDay && s.isPublished)
      .sort((a, b) => a.period - b.period);

    if (published9BSlots.length > 0) {
      setStudentPeriods(
        published9BSlots.map((s) => ({
          id: s.id,
          periodNumber: s.period,
          timeRange: s.timeRange,
          subject: s.subject,
          unitTopic: s.unitTopic,
          teacher: s.teacher,
          room: s.room,
          status: s.status,
          weekLabel: s.weekLabel,
          day: s.day,
          gradeSection: s.gradeSection,
          completedAt: s.completedAt,
          completedByTeacher: s.completedByTeacher,
          lectureNote: s.lectureNote,
        }))
      );
    }

    // Sync Mrs. Oswald's published slots for targetDay in targetWeek to teacherClasses
    const oswaldSlots = updatedSlots
      .filter(
        (s) =>
          s.weekLabel === targetWeek &&
          s.isPublished &&
          s.day === targetDay &&
          (s.teacher.toLowerCase().includes('oswald') || s.subject.toLowerCase().includes('math') || s.subject.toLowerCase().includes('algebra'))
      )
      .sort((a, b) => a.period - b.period);

    if (oswaldSlots.length > 0) {
      setTeacherClasses((prev) => {
        const mappedFromTimetable: TeacherClass[] = oswaldSlots.map((s) => ({
          id: s.id,
          subject: s.subject,
          grade: `Grade ${s.gradeSection}`,
          section: s.gradeSection,
          period: s.period,
          periodLabel: `Period ${s.period}`,
          track: s.unitTopic || 'Core Curriculum Track',
          timeRange: s.timeRange,
          room: s.room,
          studentCount: 32,
          topic: s.unitTopic,
          status: s.status === 'COMPLETED' ? 'COMPLETED' : 'UPCOMING',
          day: s.day,
          weekLabel: s.weekLabel,
          teacher: s.teacher,
          completedAt: s.completedAt,
          lectureNote: s.lectureNote,
        }));
        const existingOtherIds = prev.filter((c) => !mappedFromTimetable.some((m) => m.period === c.period && m.section === c.section));
        return [...mappedFromTimetable, ...existingOtherIds];
      });
    }
  };

  useEffect(() => {
    syncTimetableToTeacherAndStudent(masterTimetable, activeTimetableWeek, activeScheduleDay);
  }, [activeTimetableWeek, activeScheduleDay]);

  const addOrUpdateTimetableSlot = (
    slotData: Omit<MasterTimetableSlot, 'id'> & { id?: string; applyToAllWeekdays?: boolean }
  ) => {
    const targetDays: MasterTimetableSlot['day'][] = slotData.applyToAllWeekdays
      ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
      : [slotData.day];

    setMasterTimetable((prev) => {
      let next = [...prev];
      for (const d of targetDays) {
        const existingIndex = next.findIndex(
          (s) =>
            (slotData.id && s.id === slotData.id && !slotData.applyToAllWeekdays) ||
            (s.weekLabel === slotData.weekLabel &&
              s.gradeSection === slotData.gradeSection &&
              s.day === d &&
              s.period === slotData.period)
        );
        const newSlot: MasterTimetableSlot = {
          id:
            existingIndex >= 0
              ? next[existingIndex].id
              : `tt-${Date.now()}-${slotData.gradeSection}-${d}-P${slotData.period}`,
          weekLabel: slotData.weekLabel,
          gradeSection: slotData.gradeSection,
          day: d,
          period: slotData.period,
          timeRange: slotData.timeRange,
          subject: slotData.subject,
          unitTopic: slotData.unitTopic,
          teacher: slotData.teacher,
          room: slotData.room,
          isPublished: slotData.isPublished,
          publishedAt: slotData.isPublished ? 'Just now' : undefined,
          status: slotData.status || 'UPCOMING',
          completedAt: slotData.completedAt,
          completedByTeacher: slotData.completedByTeacher,
          lectureNote: slotData.lectureNote,
        };

        if (existingIndex >= 0) {
          next[existingIndex] = newSlot;
        } else {
          next.push(newSlot);
        }
      }
      next.sort((a, b) => a.period - b.period);
      syncTimetableToTeacherAndStudent(next, slotData.weekLabel);
      return next;
    });

    showToast(
      slotData.applyToAllWeekdays
        ? `Saved Period ${slotData.period} (${slotData.subject}) across Mon–Fri for Section ${slotData.gradeSection}`
        : `Saved Period ${slotData.period} (${slotData.subject}) on ${slotData.day} for Section ${slotData.gradeSection}`
    );
  };

  const deleteTimetableSlot = (slotId: string) => {
    setMasterTimetable((prev) => {
      const next = prev.filter((s) => s.id !== slotId);
      syncTimetableToTeacherAndStudent(next, activeTimetableWeek);
      return next;
    });
    showToast('Removed period slot from timetable');
  };

  const generateWeeklyTimetable = (options: {
    weekLabel: string;
    gradeSection: string;
    days?: MasterTimetableSlot['day'][];
    periodsPerDay?: number;
    autoPublish?: boolean;
  }) => {
    const daysToGenerate: MasterTimetableSlot['day'][] = options.days || [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const maxPeriods = options.periodsPerDay || 7;
    const isPublished = options.autoPublish ?? true;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const subjectPool = [
      { subject: 'Mathematics (Calculus Core)', unitTopic: 'Quadratic Equations & Functions', teacher: 'Mrs. Oswald', room: `Room ${options.gradeSection === '9B' ? '204' : '206'}` },
      { subject: 'English Literature & Composition', unitTopic: 'Analytical Essays & Literary Themes', teacher: 'Dr. Katherine Wells', room: 'Room 204' },
      { subject: 'AP Physics (Thermodynamics)', unitTopic: 'Kinematics, Work & Thermal Energy', teacher: 'Dr. Alistair Ross', room: 'Lab 204 North' },
      { subject: 'World History & Global Civics', unitTopic: 'Constitutional Governance & History', teacher: 'Mr. Marcus Vance', room: 'Room 304' },
      { subject: 'Chemistry Lab & Stoichiometry', unitTopic: 'Chemical Bonding & Titration Practical', teacher: 'Dr. Alistair Ross', room: 'Science Lab 2' },
      { subject: 'Computer Science & Python AI', unitTopic: 'Algorithms & Data Structures Lab', teacher: 'Mr. Anand Sharma', room: 'STEM Lab' },
      { subject: 'Physical Education & Sports', unitTopic: 'Athletic Conditioning & Team Drills', teacher: 'Coach Briggs', room: 'Main Gymnasium' },
    ];

    const periodTimings = [
      '08:30 - 09:15 AM',
      '09:20 - 10:05 AM',
      '10:15 - 11:00 AM',
      '11:05 - 11:50 AM',
      '12:35 - 01:20 PM',
      '01:25 - 02:10 PM',
      '02:15 - 03:00 PM',
    ];

    setMasterTimetable((prev) => {
      // Remove old slots for this weekLabel + gradeSection on target days
      const filtered = prev.filter(
        (s) => !(s.weekLabel === options.weekLabel && s.gradeSection === options.gradeSection && daysToGenerate.includes(s.day))
      );

      const generatedSlots: MasterTimetableSlot[] = [];
      daysToGenerate.forEach((day, dayIdx) => {
        const countForDay = day === 'Saturday' ? Math.min(4, maxPeriods) : maxPeriods;
        for (let p = 1; p <= countForDay; p++) {
          // Rotate subjects slightly by day while keeping Period 1/2 consistent for core subjects
          const poolIndex = p === 1 ? 0 : (p - 1 + dayIdx) % subjectPool.length;
          const item = subjectPool[poolIndex];
          generatedSlots.push({
            id: `tt-gen-${Date.now()}-${options.gradeSection}-${day}-P${p}`,
            weekLabel: options.weekLabel,
            gradeSection: options.gradeSection,
            day,
            period: p,
            timeRange: periodTimings[p - 1] || `Period ${p}`,
            subject: item.subject,
            unitTopic: `${item.unitTopic} (${day} Session)`,
            teacher: item.teacher,
            room: item.room,
            isPublished,
            publishedAt: isPublished ? `Today • ${timestamp}` : undefined,
            status: 'UPCOMING',
          });
        }
      });

      const combined = [...filtered, ...generatedSlots];
      syncTimetableToTeacherAndStudent(combined, options.weekLabel);
      return combined;
    });

    showToast(
      `Generated ${daysToGenerate.length}-day weekly timetable for Section ${options.gradeSection} (${options.weekLabel})${
        isPublished ? ' & Published to Teachers!' : ''
      }`
    );
  };

  const publishMasterTimetable = (weekLabel: string, gradeSection?: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMasterTimetable((prev) => {
      const updated = prev.map((slot) => {
        if (slot.weekLabel === weekLabel && (!gradeSection || slot.gradeSection === gradeSection)) {
          return {
            ...slot,
            isPublished: true,
            publishedAt: `Published Today at ${timestamp}`,
          };
        }
        return slot;
      });
      syncTimetableToTeacherAndStudent(updated, weekLabel);
      return updated;
    });

    showToast(
      `Published Master Timetable (${weekLabel}${gradeSection ? ` • Section ${gradeSection}` : ''}) to all Teachers & Students!`
    );
  };

  const togglePeriodCompletion = (slotOrClassId: string, teacherName?: string, lectureNote?: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let toggledSubject = 'Lecture';
    let newStatusIsCompleted = true;

    setMasterTimetable((prev) => {
      const updated = prev.map((slot) => {
        if (slot.id === slotOrClassId) {
          const nextCompleted = slot.status !== 'COMPLETED';
          newStatusIsCompleted = nextCompleted;
          toggledSubject = `Period ${slot.period}: ${slot.subject} (${slot.gradeSection})`;
          return {
            ...slot,
            status: (nextCompleted ? 'COMPLETED' : 'UPCOMING') as MasterTimetableSlot['status'],
            completedAt: nextCompleted ? timestamp : undefined,
            completedByTeacher: nextCompleted ? teacherName || slot.teacher : undefined,
            lectureNote: lectureNote ?? slot.lectureNote,
          };
        }
        return slot;
      });
      syncTimetableToTeacherAndStudent(updated, activeTimetableWeek);
      return updated;
    });

    setTeacherClasses((prev) =>
      prev.map((cls) => {
        if (cls.id === slotOrClassId) {
          const nextCompleted = cls.status !== 'COMPLETED';
          newStatusIsCompleted = nextCompleted;
          toggledSubject = `${cls.periodLabel}: ${cls.subject} (${cls.grade})`;
          return {
            ...cls,
            status: nextCompleted ? 'COMPLETED' : 'UPCOMING',
            completedAt: nextCompleted ? timestamp : undefined,
            lectureNote: lectureNote ?? cls.lectureNote,
          };
        }
        return cls;
      })
    );

    setStudentPeriods((prev) =>
      prev.map((p) => {
        if (p.id === slotOrClassId) {
          const nextCompleted = p.status !== 'COMPLETED';
          return {
            ...p,
            status: nextCompleted ? 'COMPLETED' : 'UPCOMING',
            completedAt: nextCompleted ? timestamp : undefined,
            completedByTeacher: nextCompleted ? teacherName || p.teacher : undefined,
            lectureNote: lectureNote ?? p.lectureNote,
          };
        }
        return p;
      })
    );

    showToast(
      newStatusIsCompleted
        ? `✓ Marked ${toggledSubject} as Completed (${timestamp}) • Synced to Admin & Student Portals`
        : `Reopened ${toggledSubject} as Upcoming`
    );
  };

  const setPeriodLiveStatus = (slotId: string, status: 'LIVE_NOW' | 'UPCOMING' | 'COMPLETED') => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMasterTimetable((prev) => {
      const targetSlot = prev.find((s) => s.id === slotId);
      const updated = prev.map((slot) => {
        if (slot.id === slotId) {
          return {
            ...slot,
            status,
            completedAt: status === 'COMPLETED' ? timestamp : undefined,
            completedByTeacher: status === 'COMPLETED' ? slot.teacher : undefined,
          };
        }
        // If setting a slot to LIVE_NOW, clear LIVE_NOW on other slots in same section/day
        if (
          status === 'LIVE_NOW' &&
          targetSlot &&
          slot.weekLabel === targetSlot.weekLabel &&
          slot.gradeSection === targetSlot.gradeSection &&
          slot.day === targetSlot.day &&
          slot.status === 'LIVE_NOW'
        ) {
          return { ...slot, status: 'UPCOMING' as const };
        }
        return slot;
      });
      syncTimetableToTeacherAndStudent(updated, activeTimetableWeek, activeScheduleDay);
      return updated;
    });
    showToast(`Updated period status to ${status.replace('_', ' ')} (Synced to Student Today's Schedule)`);
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        authenticatedUser,
        canAccessAllModules,
        currentRole,
        setRole,
        login,
        register,
        logout,
        authView,
        setAuthView,
        hasPermission,
        activeTab,
        setActiveTab,
        isMobileSimulatorOpen,
        setIsMobileSimulatorOpen,
        simulatorRole,
        setSimulatorRole,
        studentPeriods,
        studentTasks,
        studyMaterials,
        studentAchievements,
        attendanceHeatmap,
        studentAttendanceLedger,
        publishedAttendanceBatches,
        activeAttendanceDate,
        setActiveAttendanceDate,
        selectedStudentForAttendanceView,
        setSelectedStudentForAttendanceView,
        absenceExcuses,
        submitStudentTask,
        submitAbsenceExcuse,
        reviewStudentAbsenceExcuse,
        teacherClasses,
        teacherStudents,
        teacherTasks,
        parentMessages,
        setStudentAttendance,
        publishGradeAttendance,
        markAllStudentsPresent,
        updateStudentGrade,
        createTask,
        gradeStudentTaskSubmission,
        submitTeacherLeaveRequest,
        sendParentMessage,
        students,
        staffMembers,
        feeInvoices,
        classSections,
        attendance: [],
        safetyIncidents,
        approvals,
        buses: db.buses,
        auditLogs,
        timetable: masterTimetable,
        masterTimetable,
        availableTimetableWeeks,
        activeTimetableWeek,
        setActiveTimetableWeek,
        activeScheduleDay,
        setActiveScheduleDay,
        addTimetableWeek,
        addOrUpdateTimetableSlot,
        deleteTimetableSlot,
        generateWeeklyTimetable,
        publishMasterTimetable,
        togglePeriodCompletion,
        setPeriodLiveStatus,
        admitStudent,
        updateStudent,
        archiveStudent,
        addStaffMember,
        updateStaffMember,
        deleteStaffMember,
        recordFeePayment,
        updateSafetyIncident,
        createIncident,
        updateIncidentStatus,
        markAttendance,
        batchMarkAttendance,
        processApproval,
        updateRbacPermission,
        principalAgenda,
        principalCriticalAlerts,
        principalStaffLeaves,
        bankHolidays,
        addBankHoliday,
        removeBankHoliday,
        staffPayrollRecords,
        principalSafeguardingCases,
        principalExecutiveApprovals,
        principalOperationsModules,
        principalDefaulters,
        dispatchCriticalAlert,
        processPrincipalStaffLeave,
        disburseStaffPayroll,
        disburseAllStaffPayroll,
        createSafeguardingCase,
        updateSafeguardingCaseStep,
        processExecutiveApprovalAction,
        submitExecutiveApprovalRequest,
        studentTeacherApprovals,
        submitStudentTeacherApprovalRequest,
        reviewStudentTeacherApproval,
        triggerEmergencyProtocol,
        sendFeeReminder,
        addStaffObservationNote,
        updateStaffWorkload,
        updateStaffLiveStatus,
        issueStaffCommendation,
        updateSafeguardingCaseDetails,
        closeSafeguardingCase,
        recordCohortIntervention,
        recordFeeConcession,
        recordFeeNoticeDispatch,
        dispatchSubsystemAction,
        vpConflicts,
        vpLessonPlans,
        vpExams,
        vpPublicationQueue,
        vpTeachers,
        resolveVpConflict,
        updateVpLessonPlanStatus,
        publishVpExamResult,
        pingTeacherReminder,
        addPeriodOverride,
        activeChildId,
        activeChild,
        parentChildren,
        parentFees,
        parentNotices,
        parentCertificates,
        parentTransport,
        parentLeaves,
        parentPtms,
        switchActiveChild,
        payParentFee,
        payAllPendingFees,
        acknowledgeParentNotice,
        registerParentNoticeEvent,
        requestParentCertificate,
        verifyCertificateByCode,
        applyParentStudentLeave,
        bookParentPtmSlot,
        linkNewChild,
        hostelBeds,
        hostelMovements,
        hostelVisitors,
        libraryBooks,
        inventoryAssets,
        admissionLeads,
        alumniProfiles,
        campusEventsAndClubs,
        allocateOrTransferHostelBed,
        updateHostelBedAttendance,
        addHostelMovement,
        markHostelMovementReturned,
        addHostelVisitor,
        checkoutHostelVisitor,
        addLibraryBook,
        issueOrReturnLibraryBook,
        addInventoryAssetOrder,
        advanceInventoryAssetStatus,
        advanceAdmissionLead,
        addAdmissionLead,
        addAlumniProfile,
        bookAlumniMentorship,
        addCampusEventOrClub,
        issueEventClubCertificate,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
