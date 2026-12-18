import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
  Shield,
  MessageSquare,
  X,
  History,
  Check,
  Calendar,
  FileText,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatShortIsoDate,
  getLeaveCalculationSummary,
} from '../../utils/leaveCalculator';
import { downloadStaffLeaveReportPdf } from '../../utils/downloadHelper';

export const PrincipalApprovalsScreen: React.FC = () => {
  const {
    currentUser,
    principalExecutiveApprovals,
    processExecutiveApprovalAction,
    principalStaffLeaves,
    processPrincipalStaffLeave,
    staffMembers,
    bankHolidays,
    addBankHoliday,
    removeBankHoliday,
    showToast,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<
    'All' | 'Leave' | 'Admission' | 'Fee Concession' | 'Procurement'
  >('All');
  const [viewMode, setViewMode] = useState<'PENDING' | 'HISTORY'>('PENDING');
  const [changesModalOpen, setChangesModalOpen] = useState(false);
  const [selectedApprovalId, setSelectedApprovalId] = useState<string | null>(null);
  const [changesComment, setChangesComment] = useState('');
  const [showHolidayManager, setShowHolidayManager] = useState(false);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');

  const pendingApprovals = principalExecutiveApprovals.filter((a) => a.status === 'PENDING');
  const processedApprovals = principalExecutiveApprovals.filter((a) => a.status !== 'PENDING');

  const pendingStaffLeaves = principalStaffLeaves.filter((l) => l.status === 'PENDING');
  const processedStaffLeaves = principalStaffLeaves.filter((l) => l.status !== 'PENDING');

  const sourceList = viewMode === 'PENDING' ? pendingApprovals : processedApprovals;
  const sourceStaffLeaves = viewMode === 'PENDING' ? pendingStaffLeaves : processedStaffLeaves;

  const showStaffLeavesSection = activeCategory === 'All' || activeCategory === 'Leave';

  const filteredApprovals = sourceList.filter((app) => {
    if (activeCategory === 'All') return true;
    if (activeCategory === 'Fee Concession') return app.categoryBadge.includes('Fee');
    if (activeCategory === 'Procurement')
      return app.categoryBadge.includes('Purchase') || app.categoryBadge.includes('Lab');
    return app.categoryBadge.toLowerCase().includes(activeCategory.toLowerCase());
  });

  const totalPendingAll = pendingApprovals.length + pendingStaffLeaves.length;
  const totalProcessedAll = processedApprovals.length + processedStaffLeaves.length;
  const totalAllInViewMode = sourceList.length + sourceStaffLeaves.length;

  const handleApprove = (id: string, title: string) => {
    processExecutiveApprovalAction(
      id,
      'APPROVED',
      'Approved and countersigned by Dr. S. K. Mehta (Principal).'
    );
    showToast(`Signed & Approved: "${title}" (Synced to requester account)`);
  };

  const handleReject = (id: string, title: string) => {
    processExecutiveApprovalAction(
      id,
      'REJECTED',
      'Declined by Principal Executive Desk. Please review policy guidelines.'
    );
    showToast(`Rejected requisition: "${title}" (Synced to requester account)`);
  };

  const openChangesModal = (id: string) => {
    setSelectedApprovalId(id);
    setChangesModalOpen(true);
  };

  const handleSendChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApprovalId) return;
    processExecutiveApprovalAction(selectedApprovalId, 'CHANGES_REQUESTED', changesComment);
    showToast('Sent back for amendments with Principal revision directives (Synced to requester)');
    setChangesModalOpen(false);
    setChangesComment('');
    setSelectedApprovalId(null);
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayDate || !newHolidayName.trim()) return;
    addBankHoliday({
      date: newHolidayDate,
      name: newHolidayName.trim(),
      category: 'Bank Holiday',
    });
    setNewHolidayDate('');
    setNewHolidayName('');
  };

  const handleExportLeaveAuditReport = () => {
    downloadStaffLeaveReportPdf({
      reportTitle: 'Principal Staff Leave & Balance Audit Report',
      generatedFor: 'All Faculty & Staff',
      generatedBy: currentUser?.fullName || 'Dr. S. K. Mehta (Principal)',
      bankHolidaysCount: bankHolidays.length,
      entries: principalStaffLeaves.map((lv) => {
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
    showToast('Downloaded Principal Staff Leave & Balance Audit Report PDF');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Breadcrumb & Auto-Sync Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-1.5 font-bold uppercase tracking-wider text-teal">
          <span className="w-2 h-2 rounded-full bg-teal animate-pulse"></span>
          <span>Active Executive Queue • Cross-Portal Sync Enabled</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHolidayManager((prev) => !prev)}
            className="px-3 py-1 rounded-full text-xs font-bold bg-white text-[#0E2C48] border border-slate-200 hover:bg-slate-50 flex items-center space-x-1 cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-teal" />
            <span>Bank Holidays ({bankHolidays.length})</span>
          </button>
          <button
            type="button"
            onClick={handleExportLeaveAuditReport}
            className="px-3 py-1 rounded-full text-xs font-bold bg-white text-[#0E2C48] border border-slate-200 hover:bg-slate-50 flex items-center space-x-1 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-teal" />
            <span>Leave Report PDF</span>
          </button>
          <button
            onClick={() => setViewMode('PENDING')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
              viewMode === 'PENDING'
                ? 'bg-[#0E2C48] text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Pending Queue ({totalPendingAll})
          </button>
          <button
            onClick={() => setViewMode('HISTORY')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
              viewMode === 'HISTORY'
                ? 'bg-[#0E2C48] text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Processed Decisions ({totalProcessedAll})
          </button>
        </div>
      </div>

      {/* 3 Metric Cards: Pending SLA, Signed Today, Breached SLA */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-amber-50/70 p-3.5 rounded-2xl border border-amber-200/80 shadow-2xs">
          <div className="flex items-center space-x-1.5 text-amber-700">
            <Clock className="w-4 h-4" />
            <span className="text-xl font-black text-amber-900">{totalPendingAll}</span>
          </div>
          <div className="text-[11px] font-bold text-amber-800/90 mt-1">
            Pending SLA ({pendingStaffLeaves.length} Staff Leave)
          </div>
        </div>

        <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200/80 shadow-2xs">
          <div className="flex items-center space-x-1.5 text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-xl font-black text-emerald-900">{totalProcessedAll}</span>
          </div>
          <div className="text-[11px] font-bold text-emerald-800/90 mt-1">Signed &amp; Synced</div>
        </div>

        <div className="bg-rose-50/70 p-3.5 rounded-2xl border border-rose-200/80 shadow-2xs">
          <div className="flex items-center space-x-1.5 text-rose-600">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-xl font-black text-rose-700">
              {pendingApprovals.filter((a) => a.isEmergency).length}
            </span>
          </div>
          <div className="text-[11px] font-bold text-rose-800/90 mt-1">Breached SLA</div>
        </div>
      </div>

      {/* Optional Bank Holiday Configuration Drawer */}
      {showHolidayManager && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="font-extrabold text-[#0E2C48] text-sm">
                Configured Official Bank Holidays (Leave Deduction Exclusion List)
              </h3>
              <p className="text-[11px] text-slate-500">
                Leave calculation excludes ONLY Sundays and these configured bank holidays. Saturdays are counted as working days.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHolidayManager(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleAddHoliday} className="flex flex-col sm:flex-row gap-2">
            <input
              type="date"
              required
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              className="p-2 rounded-xl border border-slate-200 font-mono text-xs focus:outline-none focus:border-teal"
            />
            <input
              type="text"
              required
              value={newHolidayName}
              onChange={(e) => setNewHolidayName(e.target.value)}
              placeholder="Official Bank Holiday name (e.g. Founders Bank Holiday)"
              className="flex-1 p-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#176B87] hover:bg-[#125870] text-white font-bold flex items-center justify-center space-x-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Holiday</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
            {bankHolidays.map((h) => (
              <div
                key={h.date}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
              >
                <div className="min-w-0 mr-2">
                  <div className="font-bold text-[#0E2C48] truncate">{h.name}</div>
                  <div className="text-[10px] font-mono text-teal">
                    {formatShortIsoDate(h.date, true)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeBankHoliday(h.date)}
                  className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                  title="Remove holiday"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex space-x-2 overflow-x-auto scrollbar-none">
        {(['All', 'Leave', 'Admission', 'Fee Concession', 'Procurement'] as const).map((cat) => {
          const leaveBadgeCount = cat === 'Leave' ? sourceStaffLeaves.length : 0;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap flex items-center space-x-1.5 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#0E2C48] text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{cat}</span>
              {cat === 'All' && (
                <span className="bg-teal text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">
                  {totalAllInViewMode}
                </span>
              )}
              {cat === 'Leave' && leaveBadgeCount > 0 && (
                <span className="bg-teal text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">
                  {leaveBadgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* CASPA COPILOT INTELLIGENCE Banner */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50/70 rounded-2xl p-4 border border-purple-200/80 shadow-2xs flex items-start space-x-3">
        <div className="w-9 h-9 rounded-xl bg-[#5B3FA3] text-white flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-yellow-300" />
        </div>
        <div>
          <div className="flex items-center space-x-1.5 text-[11px] font-black text-[#5B3FA3] uppercase tracking-wider">
            <span>CASPA Copilot Intelligence</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#5B3FA3]"></span>
          </div>
          <p className="text-xs text-slate-700 font-medium leading-relaxed mt-0.5">
            Faculty leave requests below automatically exclude only Sundays and official bank holidays (Saturdays counted as working days). Approving deducts directly from the staff member&apos;s balance.
          </p>
        </div>
      </div>

      {/* Staff Leave Requests Section (Synced Live from Teacher HR & Approvals) */}
      {showStaffLeavesSection && sourceStaffLeaves.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-[#0E2C48] flex items-center space-x-2">
              <span>Faculty &amp; Staff Leave Requests (Teacher HR Sync)</span>
              <span className="bg-teal/10 text-teal px-2 py-0.5 rounded-full text-[10px]">
                {sourceStaffLeaves.length}
              </span>
            </h2>
            <span className="text-[11px] text-slate-500 font-medium">
              Excludes Sundays &amp; Bank Holidays • Saturdays Counted
            </span>
          </div>

          {sourceStaffLeaves.map((leave) => {
            const sum = getLeaveCalculationSummary(leave, bankHolidays);
            const matchedStaff = staffMembers.find(
              (s) =>
                s.id === leave.staffId ||
                s.fullName
                  .toLowerCase()
                  .includes(
                    leave.staffName.replace(/^(mrs\.|mr\.|ms\.|dr\.)\s*/i, '').toLowerCase()
                  )
            );
            const currentCatBalance = matchedStaff?.leaveBalances
              ? leave.leaveType === 'Casual'
                ? matchedStaff.leaveBalances.casualRemaining
                : leave.leaveType === 'Medical'
                ? matchedStaff.leaveBalances.medicalRemaining
                : matchedStaff.leaveBalances.dutyRemaining
              : undefined;

            return (
              <div
                key={leave.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-xs space-y-3 ${
                  leave.status === 'APPROVED'
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : leave.status === 'REJECTED'
                    ? 'border-rose-200 bg-rose-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <img
                      src={leave.avatarUrl}
                      alt={leave.staffName}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#0E2C48]">{leave.staffName}</span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            leave.leaveType === 'Medical'
                              ? 'bg-rose-100 text-rose-800'
                              : leave.leaveType === 'Casual'
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {leave.leaveType} Leave
                        </span>
                        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#176B87] text-white">
                          {sum.deductedLeaveDays} Leave Day{sum.deductedLeaveDays === 1 ? '' : 's'}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                            leave.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : leave.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {leave.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {leave.designationDept} • Applied {leave.appliedAt || 'Recently'}
                      </div>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold text-[#0E2C48] bg-slate-50 px-3 py-1 rounded-lg border border-slate-200 self-start sm:self-auto">
                    {leave.durationDates}
                  </span>
                </div>

                {/* Working-Day Leave Calculation Breakdown Box */}
                <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-100 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#0E2C48]">
                      Leave Calculation Breakdown (Inclusive Start &amp; End Dates)
                    </span>
                    {currentCatBalance !== undefined && leave.status === 'PENDING' && (
                      <span className="text-[11px] font-semibold text-slate-600">
                        Current {leave.leaveType} Balance: <strong>{currentCatBalance}d</strong> →{' '}
                        <strong
                          className={
                            sum.deductedLeaveDays > currentCatBalance
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }
                        >
                          {Math.max(0, currentCatBalance - sum.deductedLeaveDays)}d after approval
                        </strong>
                        {sum.deductedLeaveDays > currentCatBalance && (
                          <span className="text-rose-600 font-bold">
                            {' '}
                            (+{sum.deductedLeaveDays - currentCatBalance}d LOP)
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                    <div className="bg-white p-2 rounded-lg border border-sky-100">
                      <span className="text-[9px] font-bold text-slate-400 uppercase block">
                        Calendar Days
                      </span>
                      <strong className="text-[#0E2C48]">{sum.totalCalendarDays} days</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-sky-100">
                      <span className="text-[9px] font-bold text-rose-500 uppercase block">
                        Sundays Excluded
                      </span>
                      <strong className="text-rose-700">-{sum.excludedSundays} days</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-sky-100">
                      <span className="text-[9px] font-bold text-amber-600 uppercase block">
                        Bank Holidays Excl.
                      </span>
                      <strong className="text-amber-700">-{sum.excludedBankHolidays} days</strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-sky-100">
                      <span className="text-[9px] font-bold text-teal uppercase block">
                        Saturdays Counted
                      </span>
                      <strong className="text-teal">{sum.countedSaturdays} days</strong>
                    </div>
                    <div className="bg-[#0E2C48] text-white p-2 rounded-lg">
                      <span className="text-[9px] font-bold text-cyan-200 uppercase block">
                        Net Deducted
                      </span>
                      <strong>{sum.deductedLeaveDays} leave days</strong>
                    </div>
                  </div>

                  {sum.excludedHolidayNames.length > 0 && (
                    <div className="text-[10px] text-amber-800">
                      <strong>Excluded Bank Holidays:</strong> {sum.excludedHolidayNames.join(', ')}
                    </div>
                  )}
                </div>

                {/* Substitute / Cover Note */}
                <div className="text-xs font-medium text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-teal shrink-0" />
                  <span>{leave.note}</span>
                </div>

                {leave.principalRemark && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-bold text-[#0E2C48]">Principal Decision Remark: </span>
                    <span className="text-slate-600 italic">&ldquo;{leave.principalRemark}&rdquo;</span>
                  </div>
                )}

                {/* Approve / Reject Buttons */}
                <div className="flex items-center space-x-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => processPrincipalStaffLeave(leave.id, 'APPROVED')}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition shadow-xs cursor-pointer ${
                      leave.status === 'APPROVED'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-teal hover:bg-teal-hover text-white'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {leave.status === 'APPROVED'
                        ? 'Approved ✓'
                        : `Approve (${sum.deductedLeaveDays}d)`}
                    </span>
                  </button>

                  <button
                    onClick={() => processPrincipalStaffLeave(leave.id, 'REJECTED')}
                    className={`flex-1 py-2 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                      leave.status === 'REJECTED'
                        ? 'bg-rose-600 text-white border-rose-700'
                        : 'border-rose-200 bg-rose-50/50 hover:bg-rose-100 text-rose-700'
                    }`}
                  >
                    <X className="w-4 h-4" />
                    <span>{leave.status === 'REJECTED' ? 'Rejected' : 'Reject'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Executive Requisitions / Approvals Cards List */}
      <div className="space-y-4">
        {filteredApprovals.map((app) => (
          <div
            key={app.id}
            className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-xs space-y-3.5 relative overflow-hidden ${
              app.isEmergency ? 'border-l-4 border-l-rose-500 border-slate-200' : 'border-slate-200'
            }`}
          >
            {/* Top User Info & SLA Row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div
                  className={`w-10 h-10 rounded-full font-black text-xs flex items-center justify-center shrink-0 ${
                    app.avatarBg || 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {app.initials}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-sm text-[#0E2C48]">{app.requesterName}</span>
                    <span
                      className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                        app.isEmergency
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {app.categoryBadge}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">{app.requesterRole}</div>
                </div>
              </div>

              <div
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1 ${
                  app.isEmergency
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{app.slaString}</span>
              </div>
            </div>

            {/* Title & Body */}
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-[#0E2C48]">{app.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-1">{app.description}</p>
            </div>

            {/* Details Box / Overlay Pill */}
            {app.detailsBox && (
              <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-sky-900">{app.detailsBox.label}</span>
                  <p className="text-[11px] text-slate-500">{app.detailsBox.value}</p>
                </div>
                {app.detailsBox.badge && (
                  <span className="text-[10px] font-extrabold bg-white text-sky-800 px-2 py-0.5 rounded border border-sky-200">
                    {app.detailsBox.badge}
                  </span>
                )}
              </div>
            )}

            {/* Requisition Amount if present */}
            {app.amount && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Requisition Amount</span>
                  <div className="text-lg font-black text-[#0E2C48]">{app.amount}</div>
                </div>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  CAPEX Fund #4
                </span>
              </div>
            )}

            {/* Stepper Timeline (if present) */}
            {app.steps && (
              <div className="flex items-center justify-between text-[11px] pt-1">
                {app.steps.map((st, i) => (
                  <React.Fragment key={st.name}>
                    <div className="flex items-center space-x-1 font-bold">
                      {st.completed ? (
                        <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                          ✓
                        </div>
                      ) : st.current ? (
                        <div className="w-5 h-5 rounded-full bg-[#0E2C48] text-white flex items-center justify-center text-[10px]">
                          2
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-[10px]">
                          3
                        </div>
                      )}
                      <span className={st.completed ? 'text-emerald-700' : st.current ? 'text-[#0E2C48]' : 'text-slate-400'}>
                        {st.name}
                      </span>
                    </div>
                    {app.steps && i < app.steps.length - 1 && (
                      <div className="flex-1 h-0.5 bg-slate-200 mx-2"></div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Principal Remarks if present */}
            {app.actionNote && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="font-bold text-[#0E2C48]">Principal Executive Remark: </span>
                <span className="text-slate-600 italic">&ldquo;{app.actionNote}&rdquo;</span>
                {app.updatedAt && (
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    Updated: {app.updatedAt} • Synced to {app.requesterName}&apos;s portal
                  </span>
                )}
              </div>
            )}

            {/* 3 Action Buttons: [Approve], [Changes], [Reject] */}
            <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => handleApprove(app.id, app.title)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition shadow-xs cursor-pointer ${
                  app.status === 'APPROVED'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-teal hover:bg-teal-hover text-white'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{app.status === 'APPROVED' ? 'Approved ✓' : 'Approve'}</span>
              </button>

              <button
                onClick={() => openChangesModal(app.id)}
                className={`flex-1 py-2 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                  app.status === 'CHANGES_REQUESTED'
                    ? 'bg-amber-500 text-white border-amber-600'
                    : 'border-amber-300 bg-amber-50/50 hover:bg-amber-100 text-amber-800'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{app.status === 'CHANGES_REQUESTED' ? 'Changes Sent' : 'Changes'}</span>
              </button>

              <button
                onClick={() => handleReject(app.id, app.title)}
                className={`flex-1 py-2 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                  app.status === 'REJECTED'
                    ? 'bg-rose-600 text-white border-rose-700'
                    : 'border-rose-200 bg-rose-50/50 hover:bg-rose-100 text-rose-700'
                }`}
              >
                <X className="w-4 h-4" />
                <span>{app.status === 'REJECTED' ? 'Rejected' : 'Reject'}</span>
              </button>
            </div>
          </div>
        ))}

        {filteredApprovals.length === 0 && (!showStaffLeavesSection || sourceStaffLeaves.length === 0) && (
          <div className="text-center py-8 text-xs text-slate-400 bg-white rounded-2xl border border-slate-200 p-6">
            {viewMode === 'PENDING'
              ? 'All requisitions in this queue have been signed and authorized.'
              : 'No processed decisions in this category yet.'}
          </div>
        )}
      </div>

      {/* Immutable Governance Audit Trail Footer */}
      <div className="pt-4 border-t border-slate-200 text-center space-y-1 text-xs">
        <div className="flex items-center justify-center space-x-1.5 text-slate-500">
          <Shield className="w-3.5 h-3.5 text-teal" />
          <span>All decisions recorded to immutable governance audit trail • ISO 27001 Certified Campus OS</span>
        </div>
        <button
          onClick={() => setViewMode(viewMode === 'PENDING' ? 'HISTORY' : 'PENDING')}
          className="text-teal font-extrabold hover:underline inline-flex items-center space-x-1 text-[11px] cursor-pointer"
        >
          <History className="w-3 h-3" />
          <span>
            {viewMode === 'PENDING' ? 'View Processed Decisions Log' : 'Back to Pending Executive Queue'}
          </span>
        </button>
      </div>

      {/* Changes Directives Modal */}
      {changesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-navy text-sm">Request Revision / Changes</h3>
              <button onClick={() => setChangesModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSendChanges} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Revision Directive &amp; Compliance Instructions
                </label>
                <textarea
                  required
                  rows={3}
                  value={changesComment}
                  onChange={(e) => setChangesComment(e.target.value)}
                  placeholder="e.g. Please adjust travel window by 10 minutes and verify driver GPS clearance..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-teal"
                />
              </div>
              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChangesModalOpen(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700"
                >
                  Dispatch Directives
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
