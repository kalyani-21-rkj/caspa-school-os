import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Info,
  Plus,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  downloadStaffLeaveReportPdf,
  downloadStaffPayrollSlipPdf,
} from '../../utils/downloadHelper';
import {
  calculateLeaveDays,
  formatShortIsoDate,
  getLeaveCalculationSummary,
} from '../../utils/leaveCalculator';
import { ExecutiveApprovalTrackerCard } from '../common/ExecutiveApprovalTrackerCard';
import { TeacherStudentApprovalsCard } from './TeacherStudentApprovalsCard';

export const TeacherHrAndApprovalsScreen: React.FC = () => {
  const {
    currentUser,
    staffMembers,
    principalStaffLeaves,
    bankHolidays,
    staffPayrollRecords,
    submitTeacherLeaveRequest,
    absenceExcuses,
    reviewStudentAbsenceExcuse,
    showToast,
  } = useApp();

  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [showHolidaysPanel, setShowHolidaysPanel] = useState(false);
  const [leaveType, setLeaveType] = useState<'Medical' | 'Casual' | 'Duty'>('Casual');
  const [startDate, setStartDate] = useState('2026-12-05');
  const [endDate, setEndDate] = useState('2026-12-12');
  const [coverNote, setCoverNote] = useState(
    'Cover arranged with Mr. Charles Davis for Grade 9B Mathematics'
  );

  const teacherName = currentUser?.fullName || 'Mrs. Oswald';

  // Find this teacher's staff directory profile for live leave balances
  const myStaffRecord =
    staffMembers.find(
      (s) =>
        s.fullName
          .toLowerCase()
          .includes(teacherName.replace(/^(mrs\.|mr\.|ms\.|dr\.)\s*/i, '').toLowerCase()) ||
        s.id === 'stf-1'
    ) || staffMembers[0];

  const myLeaveBalances = myStaffRecord?.leaveBalances || {
    casualRemaining: 5,
    casualTotal: 8,
    medicalRemaining: 7,
    medicalTotal: 10,
    dutyRemaining: 3,
    dutyTotal: 6,
    lopDays: 0,
  };

  // Find this teacher's payroll record (or default to Mrs. Oswald's record)
  const myPayroll =
    staffPayrollRecords.find(
      (r) =>
        r.staffName.toLowerCase().includes(teacherName.toLowerCase()) ||
        teacherName.toLowerCase().includes('oswald')
    ) || staffPayrollRecords[0];

  // Filter leaves belonging to this teacher
  const myLeaves = principalStaffLeaves.filter(
    (l) =>
      l.staffName.toLowerCase().includes(teacherName.toLowerCase()) ||
      l.staffId === currentUser?.id ||
      l.staffId === myStaffRecord?.id ||
      l.id === 'leave-oswald-1'
  );

  // Real-time leave calculation preview (excludes ONLY Sundays & configured official bank holidays; counts Saturdays)
  const leaveCalc = useMemo(
    () => calculateLeaveDays(startDate, endDate, bankHolidays),
    [startDate, endDate, bankHolidays]
  );

  const selectedCategoryRemaining =
    leaveType === 'Casual'
      ? myLeaveBalances.casualRemaining
      : leaveType === 'Medical'
      ? myLeaveBalances.medicalRemaining
      : myLeaveBalances.dutyRemaining;

  const projectedRemaining = Math.max(0, selectedCategoryRemaining - leaveCalc.deductedLeaveDays);
  const projectedExcessLop = Math.max(0, leaveCalc.deductedLeaveDays - selectedCategoryRemaining);

  const handleApplyLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveCalc.isValid || leaveCalc.deductedLeaveDays <= 0 || !coverNote.trim()) return;
    submitTeacherLeaveRequest({
      leaveType,
      startDate,
      endDate,
      durationDates: leaveCalc.formattedDuration,
      note: coverNote.trim(),
    });
    setIsLeaveModalOpen(false);
  };

  const handleDownloadLeaveReport = () => {
    downloadStaffLeaveReportPdf({
      reportTitle: 'Faculty Leave Calculation & Balance Report',
      generatedFor: teacherName,
      generatedBy: `${teacherName} (${myPayroll?.employeeId || 'EMP-MATH-01'})`,
      leaveBalances: myLeaveBalances,
      bankHolidaysCount: bankHolidays.length,
      entries: myLeaves.map((lv) => {
        const sum = getLeaveCalculationSummary(lv, bankHolidays);
        return {
          staffName: lv.staffName,
          leaveType: lv.leaveType,
          durationDates: lv.durationDates,
          totalCalendarDays: sum.totalCalendarDays,
          excludedSundays: sum.excludedSundays,
          excludedBankHolidays: sum.excludedBankHolidays,
          countedSaturdays: sum.countedSaturdays,
          deductedLeaveDays: sum.deductedLeaveDays,
          status: lv.status,
          note: lv.note,
        };
      }),
    });
    showToast(`Downloaded Leave & Balance Report PDF for ${teacherName}`);
  };

  const handleDownloadMyPayslip = async () => {
    if (!myPayroll) return;
    const effectiveLop = myPayroll.lopDays ?? myLeaveBalances.lopDays ?? 0;
    const effectivePaidDays = myPayroll.paidDays ?? Math.max(0, 30 - effectiveLop);
    await downloadStaffPayrollSlipPdf({
      employeeId: myPayroll.employeeId,
      staffName: currentUser?.fullName || myPayroll.staffName,
      designation: currentUser?.designation || myPayroll.designation,
      department: myPayroll.department,
      salaryGrade: myPayroll.salaryGrade,
      monthlySalaryFormatted: myPayroll.monthlySalaryFormatted,
      monthlySalaryNumeric: myPayroll.monthlySalaryNumeric,
      bankName: myPayroll.bankName,
      accountNumberMasked: myPayroll.accountNumberMasked,
      ifscCode: myPayroll.ifscCode,
      paidDays: effectivePaidDays,
      lopDays: effectiveLop,
      monthYear: myPayroll.monthYear,
      status: myPayroll.status,
      utrNumber: myPayroll.utrNumber,
      disbursedAt: myPayroll.disbursedAt,
    });
    showToast(`Downloaded Bank Salary Slip PDF for ${myPayroll.monthYear}`);
  };

  const isPaidToBank = myPayroll?.status === 'PAID_TO_BANK';
  const payrollLopDays = myPayroll?.lopDays ?? myLeaveBalances.lopDays ?? 0;
  const payrollPaidDays = myPayroll?.paidDays ?? Math.max(0, 30 - payrollLopDays);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
            <span className="font-bold text-teal">Faculty HR, Payroll &amp; Governance</span>
            <span>·</span>
            <span className="bg-sky-50 text-sky-700 px-2 py-0.5 rounded font-semibold text-[11px]">
              Live Sync with Principal Desk
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-navy tracking-tight">
            Staff Leave, Bank Payroll &amp; Executive Approvals
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit leave requests to the Principal, track salary disbursement to your bank account, and follow executive requisitions.
          </p>
        </div>

        <button
          onClick={() => setIsLeaveModalOpen(true)}
          className="flex items-center space-x-1.5 px-4 py-2 bg-[#176B87] hover:bg-[#125870] text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer self-start sm:self-auto"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Apply for Staff Leave</span>
        </button>
      </div>

      {/* STUDENT CLASS APPROVAL REQUESTS (ROUTED TO CLASS TEACHER) */}
      <TeacherStudentApprovalsCard />

      {/* STUDENT LEAVE & ABSENCE EXCUSE APPROVALS (SYNCED FROM STUDENT PORTAL) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-teal block">
                Student Portal Leave Sync • Grade 9B
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                {absenceExcuses.filter((e) => e.status === 'PENDING').length} Pending
              </span>
            </div>
            <h2 className="text-base font-extrabold text-navy mt-0.5">
              Student Absence Excuse &amp; Leave Requests
            </h2>
            <p className="text-xs text-slate-500">
              Approve or reject student leave/absence excuses submitted from the Student Portal. Decisions update immediately in the student&apos;s account.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {absenceExcuses.map((excuse, idx) => {
            const excuseId = excuse.id || `exc-${idx}`;
            const isApproved = excuse.status === 'APPROVED';
            const isRejected = excuse.status === 'REJECTED';
            return (
              <div
                key={excuseId}
                className={`p-4 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isApproved
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : isRejected
                    ? 'bg-rose-50/40 border-rose-200'
                    : 'bg-amber-50/40 border-amber-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-navy text-sm">
                      {excuse.studentName || 'Elena Vance'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                      {excuse.gradeSection || 'Grade 9B'}
                    </span>
                    <span className="text-[11px] font-bold text-teal">
                      Date: {excuse.date}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isApproved
                          ? 'bg-emerald-100 text-emerald-800'
                          : isRejected
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {excuse.status}
                    </span>
                  </div>
                  <p className="text-slate-700 font-medium">{excuse.reason}</p>
                  {excuse.attachmentName && (
                    <span className="inline-block text-[10px] font-bold text-teal">
                      📎 Attachment: {excuse.attachmentName}
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => reviewStudentAbsenceExcuse(excuseId, 'APPROVED')}
                    className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer ${
                      isApproved
                        ? 'bg-emerald-700 text-white ring-2 ring-emerald-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isApproved ? 'Approved ✓' : 'Approve Leave'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => reviewStudentAbsenceExcuse(excuseId, 'REJECTED')}
                    className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer ${
                      isRejected
                        ? 'bg-rose-700 text-white ring-2 ring-rose-300'
                        : 'bg-rose-600 hover:bg-rose-700 text-white'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{isRejected ? 'Rejected ✕' : 'Reject Leave'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 1. Teacher Bank Salary & Payroll Status Card (Synced with Principal Payroll Summary) */}
      {myPayroll && (
        <div
          className={`rounded-2xl border p-5 shadow-xs space-y-4 ${
            isPaidToBank
              ? 'bg-emerald-50/40 border-emerald-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isPaidToBank
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0E2C48] text-cyan-300'
                }`}
              >
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-extrabold text-navy text-sm sm:text-base">
                    Monthly Salary &amp; Bank Account Status ({myPayroll.monthYear})
                  </h2>
                  {isPaidToBank ? (
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Payment Sent to Bank Account</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>Pending Principal Payroll Release</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Designated Bank: <strong>{myPayroll.bankName}</strong> • Account:{' '}
                  <strong className="font-mono">{myPayroll.accountNumberMasked}</strong> (IFSC:{' '}
                  <span className="font-mono">{myPayroll.ifscCode}</span>) • Paid Days:{' '}
                  <strong>{payrollPaidDays}</strong> / LOP: <strong>{payrollLopDays}</strong>
                </p>
              </div>
            </div>

            <button
              onClick={handleDownloadMyPayslip}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#0E2C48] hover:bg-[#123B5D] text-white text-xs font-bold shadow-2xs transition cursor-pointer self-start sm:self-auto"
            >
              <Download className="w-3.5 h-3.5 text-cyan-300" />
              <span>Download Payslip PDF</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Employee ID
              </span>
              <span className="text-sm font-black text-navy mt-0.5 block font-mono">
                {myPayroll.employeeId}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Pay Scale Grade
              </span>
              <span className="text-sm font-black text-teal mt-0.5 block">
                {myPayroll.salaryGrade}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Attendance / LOP Sync
              </span>
              <span className="text-sm font-bold text-slate-700 mt-0.5 block">
                {payrollPaidDays} Paid Days • {payrollLopDays} LOP
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                Net Monthly Salary
              </span>
              <span className="text-lg font-black text-emerald-800 mt-0.5 block">
                {myPayroll.monthlySalaryFormatted}
              </span>
            </div>
          </div>

          {/* Complete Bank Remittance & Statutory Strip (Mirrored in Bank Slip PDF) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Beneficiary Bank &amp; Branch
              </span>
              <span className="font-bold text-navy block">
                {myPayroll.bankName} • Corporate Treasury Mandate
              </span>
              <span className="text-slate-500 font-mono text-[10px]">
                IFSC: {myPayroll.ifscCode} • Salary Savings A/C
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Remitter &amp; Channel
              </span>
              <span className="font-bold text-navy block">
                CASPA Bursar Treasury (HDFC •••• 9901)
              </span>
              <span className="text-slate-500 text-[10px]">
                Channel: RBI NEFT / Direct Bank Credit
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                Salary Breakup Included in Slip
              </span>
              <span className="font-bold text-navy block">
                Basic + HRA + Academic Allowance
              </span>
              <span className="text-slate-500 text-[10px]">
                Includes EPF, Prof. Tax, TDS, Paid/LOP Days &amp; UTR
              </span>
            </div>
          </div>

          {isPaidToBank ? (
            <div className="p-3 rounded-xl bg-emerald-100/70 border border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-950">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  <strong>Salary Credited to Bank Account:</strong> {myPayroll.monthlySalaryFormatted}{' '}
                  transferred to {myPayroll.bankName} ({myPayroll.accountNumberMasked}) on{' '}
                  <strong>{myPayroll.disbursedAt || 'Today'}</strong>.
                </span>
              </div>
              <span className="font-mono text-[11px] font-bold bg-white px-2.5 py-0.5 rounded border border-emerald-300 shrink-0">
                UTR: {myPayroll.utrNumber}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Your {myPayroll.monthYear} salary ({myPayroll.monthlySalaryFormatted}) is queued in the Principal&apos;s Staff Payroll Summary ledger. Once the Principal clicks &ldquo;Send to Bank A/C&rdquo;, your live UTR confirmation will appear here immediately.
              </span>
            </div>
          )}
        </div>
      )}

      {/* 2. Staff Leave Balance, Policy & Leave Requests Section (Synced with Principal Module) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-extrabold text-navy text-sm sm:text-base">
              My Staff Leave Balances &amp; Applications (Principal Sync)
            </h3>
            <p className="text-xs text-slate-500">
              Leave requests submitted here appear in the Principal Module (Executive Approvals &amp; Staff Directory). Approved days deduct automatically from your balance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowHolidaysPanel((prev) => !prev)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-teal" />
              <span>Official Bank Holidays ({bankHolidays.length})</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadLeaveReport}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-teal" />
              <span>Leave Report PDF</span>
            </button>
            <button
              onClick={() => setIsLeaveModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-teal hover:bg-teal-hover text-white text-xs font-bold flex items-center space-x-1 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Leave Request</span>
            </button>
          </div>
        </div>

        {/* Leave Calculation Policy Banner */}
        <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 text-xs text-sky-950 flex items-start space-x-2.5">
          <Info className="w-4 h-4 text-[#176B87] shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold text-[#0E2C48]">
              CASPA Leave Calculation Rule:{' '}
            </span>
            <span>
              Deducted leave days exclude <strong>only Sundays and configured Official Bank Holidays</strong>.{' '}
              <strong>Saturdays</strong> and all other weekdays are counted as working days, and{' '}
              <strong>both Start &amp; End dates are included</strong> (e.g., 5 Dec – 12 Dec with 1 Sunday = <strong>7 leave days</strong>).
            </span>
          </div>
        </div>

        {/* Live Teacher Leave Balances Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl border border-sky-200 bg-sky-50/60">
            <span className="text-[10px] font-bold uppercase text-sky-800 block">
              Casual Leave Balance
            </span>
            <div className="text-xl font-black text-[#0E2C48] mt-1">
              {myLeaveBalances.casualRemaining}{' '}
              <span className="text-xs font-normal text-slate-500">
                / {myLeaveBalances.casualTotal} days left
              </span>
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/60">
            <span className="text-[10px] font-bold uppercase text-rose-800 block">
              Medical Leave Balance
            </span>
            <div className="text-xl font-black text-[#0E2C48] mt-1">
              {myLeaveBalances.medicalRemaining}{' '}
              <span className="text-xs font-normal text-slate-500">
                / {myLeaveBalances.medicalTotal} days left
              </span>
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/60">
            <span className="text-[10px] font-bold uppercase text-amber-800 block">
              Duty / Academic Leave
            </span>
            <div className="text-xl font-black text-[#0E2C48] mt-1">
              {myLeaveBalances.dutyRemaining}{' '}
              <span className="text-xs font-normal text-slate-500">
                / {myLeaveBalances.dutyTotal ?? 6} days left
              </span>
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Loss of Pay (LOP)
            </span>
            <div className="text-xl font-black text-[#0E2C48] mt-1">
              {myLeaveBalances.lopDays ?? 0}{' '}
              <span className="text-xs font-normal text-slate-500">days</span>
            </div>
          </div>
        </div>

        {/* Collapsible Configured Official Bank Holidays Calendar */}
        {showHolidaysPanel && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-navy">
                Configured Official Bank Holidays (Excluded from Leave Deduction)
              </h4>
              <button
                type="button"
                onClick={() => setShowHolidaysPanel(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {bankHolidays.map((h) => (
                <div
                  key={h.date}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between"
                >
                  <span className="font-semibold text-navy truncate mr-2">{h.name}</span>
                  <span className="font-mono text-[10px] font-bold text-teal shrink-0">
                    {formatShortIsoDate(h.date, true)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Leave Applications List with Working-Day Breakdown */}
        <div className="space-y-3">
          {myLeaves.map((leave) => {
            const summary = getLeaveCalculationSummary(leave, bankHolidays);
            return (
              <div
                key={leave.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  leave.status === 'APPROVED'
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : leave.status === 'REJECTED'
                    ? 'border-rose-200 bg-rose-50/40'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-xs sm:text-sm text-[#0E2C48]">
                      {leave.leaveType} Leave — {leave.durationDates}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#176B87]/10 text-[#176B87] text-[10px] font-extrabold">
                      {summary.deductedLeaveDays} working day(s) deducted
                    </span>
                    {(leave.lopDays || 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold">
                        +{leave.lopDays}d LOP
                      </span>
                    )}
                    <span className="text-[10px] text-slate-500">({leave.staffName})</span>
                  </div>

                  {/* Calculation Breakdown Strip */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                      Calendar: <strong>{summary.totalCalendarDays}d</strong>
                    </span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                      Sundays Excluded: <strong>-{summary.excludedSundays}d</strong>
                    </span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                      Bank Holidays Excluded: <strong>-{summary.excludedBankHolidays}d</strong>
                    </span>
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                      Saturdays Counted: <strong>{summary.countedSaturdays}d</strong>
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">{leave.note}</p>
                  {leave.principalRemark && (
                    <p className="text-[11px] text-slate-500 italic">
                      Principal Remark: &ldquo;{leave.principalRemark}&rdquo;
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {leave.status === 'APPROVED' && (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approved by Principal</span>
                    </span>
                  )}
                  {leave.status === 'REJECTED' && (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold shadow-2xs">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Declined by Principal</span>
                    </span>
                  )}
                  {leave.status === 'PENDING' && (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Pending Principal Review</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Executive Approvals Tracker (Synced with Principal Executive Approvals) */}
      <ExecutiveApprovalTrackerCard roleContext="TEACHER" defaultCategory="Lab Purchase" />

      {/* Apply Staff Leave Modal with Real-Time Sunday & Bank Holiday Exclusion Engine */}
      {isLeaveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150 my-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-extrabold text-navy text-sm">
                  Submit Staff Leave Request to Principal
                </h3>
                <p className="text-[11px] text-slate-500">
                  Excludes only Sundays &amp; Official Bank Holidays • Saturdays counted • Start &amp; End inclusive
                </p>
              </div>
              <button
                onClick={() => setIsLeaveModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Leave Category</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as 'Casual' | 'Medical' | 'Duty')}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-teal"
                >
                  <option value="Casual">
                    Casual Leave ({myLeaveBalances.casualRemaining} days left)
                  </option>
                  <option value="Medical">
                    Medical Leave ({myLeaveBalances.medicalRemaining} days left)
                  </option>
                  <option value="Duty">
                    Academic / Conference Duty ({myLeaveBalances.dutyRemaining} days left)
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Start Date (Inclusive)
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-teal font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    End Date (Inclusive)
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-teal font-mono"
                  />
                </div>
              </div>

              {/* Real-Time Leave Day Calculation Breakdown */}
              {leaveCalc.isValid ? (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-extrabold text-navy text-xs">
                      Leave Days Calculation Preview
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#176B87] text-white font-extrabold text-xs">
                      {leaveCalc.deductedLeaveDays} Leave Day{leaveCalc.deductedLeaveDays === 1 ? '' : 's'} Deducted
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">
                        Calendar
                      </span>
                      <strong className="text-navy text-sm">{leaveCalc.totalCalendarDays}d</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-[9px] text-rose-500 font-bold uppercase block">
                        Sundays Excl.
                      </span>
                      <strong className="text-rose-700 text-sm">-{leaveCalc.excludedSundays}d</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-[9px] text-amber-600 font-bold uppercase block">
                        Bank Hol. Excl.
                      </span>
                      <strong className="text-amber-700 text-sm">
                        -{leaveCalc.excludedBankHolidays}d
                      </strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-[9px] text-teal font-bold uppercase block">
                        Saturdays Incl.
                      </span>
                      <strong className="text-teal text-sm">{leaveCalc.countedSaturdays}d</strong>
                    </div>
                  </div>

                  {leaveCalc.excludedHolidayItems.length > 0 && (
                    <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      <strong>Bank Holidays in range:</strong>{' '}
                      {leaveCalc.excludedHolidayItems
                        .map(
                          (h) =>
                            `${h.name} (${formatShortIsoDate(h.date)}${
                              h.overlapsSunday ? ' — already Sunday' : ' — excluded'
                            })`
                        )
                        .join(', ')}
                    </div>
                  )}

                  {/* Balance Impact Preview */}
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200">
                    <span className="text-slate-600">
                      {leaveType} Balance: <strong>{selectedCategoryRemaining}d</strong> →{' '}
                      <strong className={projectedExcessLop > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                        {projectedRemaining}d after approval
                      </strong>
                    </span>
                    {projectedExcessLop > 0 && (
                      <span className="font-bold text-rose-600">
                        +{projectedExcessLop}d LOP (Exceeds Quota)
                      </span>
                    )}
                  </div>

                  {leaveCalc.deductedLeaveDays === 0 && (
                    <div className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2">
                      Selected range contains only Sundays / official bank holidays (0 leave days). Please select at least one working day.
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {leaveCalc.error}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reason &amp; Class Substitute Cover Arrangement
                </label>
                <textarea
                  rows={3}
                  required
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Specify class substitute teacher and reason..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-teal"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!leaveCalc.isValid || leaveCalc.deductedLeaveDays <= 0}
                  className="flex-1 py-2 rounded-xl bg-[#176B87] hover:bg-[#125870] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    Send ({leaveCalc.deductedLeaveDays}d) to Principal
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
