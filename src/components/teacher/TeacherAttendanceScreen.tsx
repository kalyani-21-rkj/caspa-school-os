import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Check,
  X,
  Sparkles,
  Users,
  CheckCheck,
  Send,
  GraduationCap,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface TeacherAttendanceScreenProps {
  onBack?: () => void;
}

const GRADE_LEVELS = [
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
] as const;

const extractGradeLabel = (rawGrade: string): string => {
  const match = rawGrade.match(/Grade\s+(\d+)/i);
  return match ? `Grade ${match[1]}` : rawGrade;
};

export const TeacherAttendanceScreen: React.FC<TeacherAttendanceScreenProps> = ({ onBack }) => {
  const {
    teacherStudents,
    classSections,
    publishGradeAttendance,
    publishedAttendanceBatches,
    activeAttendanceDate,
    setActiveAttendanceDate,
    studentAttendanceLedger,
    absenceExcuses,
    reviewStudentAbsenceExcuse,
  } = useApp();

  const [selectedGrade, setSelectedGrade] = useState<string>('Grade 9');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>('ALL');
  const [selectedPeriodSubject, setSelectedPeriodSubject] = useState<string>('Period 1 • Mathematics');
  const [teacherNotesByExcuse, setTeacherNotesByExcuse] = useState<Record<string, string>>({});

  // Draft attendance status map keyed by `${studentId}::${date}`
  const [draftStatuses, setDraftStatuses] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'LATE'>>({});
  const [isPublishing, setIsPublishing] = useState(false);

  const pendingExcuseCount = absenceExcuses.filter((e) => e.status === 'PENDING').length;

  // Reset division filter when switching grade tab
  useEffect(() => {
    setSelectedSectionFilter('ALL');
  }, [selectedGrade]);

  // Students belonging to selected grade
  const gradeStudents = useMemo(() => {
    return teacherStudents.filter((s) => {
      if (selectedGrade === 'ALL') return true;
      return extractGradeLabel(s.grade).toLowerCase() === selectedGrade.toLowerCase();
    });
  }, [teacherStudents, selectedGrade]);

  // Available divisions/sections for the selected grade
  const availableSections = useMemo(() => {
    const set = new Set<string>();
    gradeStudents.forEach((s) => {
      if (s.section) set.add(s.section);
    });
    return Array.from(set).sort();
  }, [gradeStudents]);

  // Filtered students by selected grade + division
  const filteredStudents = useMemo(() => {
    return gradeStudents
      .filter(
        (s) =>
          selectedSectionFilter === 'ALL' ||
          s.section.toLowerCase() === selectedSectionFilter.toLowerCase()
      )
      .slice()
      .sort((a, b) => a.rollNo - b.rollNo);
  }, [gradeStudents, selectedSectionFilter]);

  // Get committed status for student on activeAttendanceDate
  const getCommittedStatusForDate = (std: (typeof teacherStudents)[0]): 'PRESENT' | 'ABSENT' | 'LATE' => {
    const ledgerMatch = studentAttendanceLedger.find(
      (e) =>
        (e.studentId === std.id || e.studentName.toLowerCase() === std.fullName.toLowerCase()) &&
        e.date === activeAttendanceDate
    );
    if (ledgerMatch) return ledgerMatch.status;
    if (std.attendanceByDate?.[activeAttendanceDate]) {
      return std.attendanceByDate[activeAttendanceDate].status;
    }
    return std.attendanceStatus;
  };

  // Get active UI status (draft override or committed status)
  const getWorkingStatusForDate = (std: (typeof teacherStudents)[0]): 'PRESENT' | 'ABSENT' | 'LATE' => {
    const key = `${std.id}::${activeAttendanceDate}`;
    return draftStatuses[key] ?? getCommittedStatusForDate(std);
  };

  const getStudentLedgerEntryForDate = (std: (typeof teacherStudents)[0]) =>
    studentAttendanceLedger.find(
      (e) =>
        (e.studentId === std.id || e.studentName.toLowerCase() === std.fullName.toLowerCase()) &&
        e.date === activeAttendanceDate
    );

  // Check if any visible student has unpublished draft edits
  const hasUnpublishedEdits = filteredStudents.some((std) => {
    const key = `${std.id}::${activeAttendanceDate}`;
    return Boolean(draftStatuses[key]);
  });

  // Check if this grade + date has a published batch record
  const currentGradeBatchLabel =
    selectedGrade === 'ALL' ? 'All Grades (5–12)' : selectedGrade;
  const activePublishedBatch = publishedAttendanceBatches.find(
    (b) =>
      b.gradeLabel.toLowerCase() === currentGradeBatchLabel.toLowerCase() &&
      b.date === activeAttendanceDate
  );

  // Class teacher & room info for header
  const gradeSectionMeta = classSections.filter(
    (cs) =>
      (selectedGrade === 'ALL' || cs.grade.toLowerCase() === selectedGrade.toLowerCase()) &&
      (selectedSectionFilter === 'ALL' || cs.section.toLowerCase() === selectedSectionFilter.toLowerCase())
  );
  const classTeacherLabel =
    gradeSectionMeta.length > 0
      ? Array.from(new Set(gradeSectionMeta.map((cs) => cs.classTeacher))).join(', ')
      : 'Mrs. Oswald';
  const roomLabel =
    gradeSectionMeta.length > 0
      ? Array.from(new Set(gradeSectionMeta.map((cs) => cs.room))).slice(0, 2).join(' / ')
      : 'Academic Block';

  const presentCount = filteredStudents.filter((s) => getWorkingStatusForDate(s) === 'PRESENT').length;
  const absentCount = filteredStudents.filter((s) => getWorkingStatusForDate(s) === 'ABSENT').length;
  const lateCount = filteredStudents.filter((s) => getWorkingStatusForDate(s) === 'LATE').length;
  const totalCount = filteredStudents.length;

  const handleMarkDraft = (studentId: string, status: 'PRESENT' | 'ABSENT' | 'LATE') => {
    const key = `${studentId}::${activeAttendanceDate}`;
    setDraftStatuses((prev) => ({ ...prev, [key]: status }));
  };

  const handleMarkAllDraftPresent = () => {
    const updates: Record<string, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
    filteredStudents.forEach((std) => {
      updates[`${std.id}::${activeAttendanceDate}`] = 'PRESENT';
    });
    setDraftStatuses((prev) => ({ ...prev, ...updates }));
  };

  const handlePublishGradeAttendance = () => {
    if (filteredStudents.length === 0) return;
    setIsPublishing(true);

    const entries = filteredStudents.map((std) => ({
      studentId: std.id,
      status: getWorkingStatusForDate(std),
    }));

    const labelToPublish =
      selectedSectionFilter === 'ALL'
        ? currentGradeBatchLabel
        : `${selectedGrade} (${selectedSectionFilter})`;

    publishGradeAttendance(labelToPublish, entries, activeAttendanceDate, selectedPeriodSubject);

    // Clear staged drafts for published students on this date
    setDraftStatuses((prev) => {
      const next = { ...prev };
      filteredStudents.forEach((std) => {
        delete next[`${std.id}::${activeAttendanceDate}`];
      });
      return next;
    });

    setTimeout(() => {
      setIsPublishing(false);
    }, 250);
  };

  // Dynamic grade-aware CASPA Assistant insight
  const absentOrLateNames = filteredStudents
    .filter((s) => getWorkingStatusForDate(s) !== 'PRESENT')
    .map((s) => `${s.fullName} (${getWorkingStatusForDate(s)})`);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-navy tracking-tight">
              Grade-Wise Attendance &amp; Publishing
            </h1>
            <p className="text-xs text-slate-500 font-medium flex items-center space-x-1.5">
              <span>Grades 5 to 12</span>
              <span>•</span>
              <span>Mark Grade-Wise &amp; Publish to Student Portals</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs">
            <span className="font-bold text-slate-500 text-[11px]">Date:</span>
            <input
              type="date"
              value={activeAttendanceDate}
              onChange={(e) => setActiveAttendanceDate(e.target.value)}
              className="font-bold text-navy bg-transparent focus:outline-none text-xs cursor-pointer"
            />
          </div>

          <select
            value={selectedSectionFilter}
            onChange={(e) => setSelectedSectionFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-navy focus:outline-none focus:border-teal"
          >
            <option value="ALL">
              All Divisions ({gradeStudents.length})
            </option>
            {availableSections.map((sec) => {
              const count = gradeStudents.filter((s) => s.section === sec).length;
              return (
                <option key={sec} value={sec}>
                  Division {sec} ({count})
                </option>
              );
            })}
          </select>

          <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-600 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>
            <span>LIVE</span>
          </div>
        </div>
      </div>

      {/* Grade 5 to Grade 12 Interactive Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-4 h-4 text-teal" />
            <span className="text-xs font-extrabold text-navy uppercase tracking-wider">
              Select Grade (5 – 12)
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Total Roster Across Grades 5–12: <strong className="text-navy">{teacherStudents.length} Students</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {GRADE_LEVELS.map((gradeName) => {
            const countInGrade = teacherStudents.filter(
              (s) => extractGradeLabel(s.grade).toLowerCase() === gradeName.toLowerCase()
            ).length;
            const isSelected = selectedGrade === gradeName;
            const isPublishedForDate = publishedAttendanceBatches.some(
              (b) =>
                b.gradeLabel.toLowerCase().startsWith(gradeName.toLowerCase()) &&
                b.date === activeAttendanceDate
            );

            return (
              <button
                key={gradeName}
                type="button"
                onClick={() => setSelectedGrade(gradeName)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#176B87] text-white border-[#176B87] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{gradeName}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {countInGrade}
                </span>
                {isPublishedForDate && (
                  <span title={`Published for ${activeAttendanceDate}`}>
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-200' : 'text-emerald-600'}`}
                    />
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedGrade('ALL')}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 cursor-pointer ${
              selectedGrade === 'ALL'
                ? 'bg-navy text-white border-navy shadow-xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>All Grades (5–12)</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                selectedGrade === 'ALL' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {teacherStudents.length}
            </span>
          </button>
        </div>
      </div>

      {/* Class Header Card with Quick Date Selector & Publish Status */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold text-teal uppercase tracking-widest block">
              {selectedGrade === 'ALL' ? 'ALL GRADES (5–12)' : selectedGrade.toUpperCase()}
              {selectedSectionFilter !== 'ALL' ? ` • DIVISION ${selectedSectionFilter}` : ' • ALL DIVISIONS'}
              {' • '}ROLL CALL DATE: {activeAttendanceDate}
            </span>
            <h2 className="text-xl font-extrabold text-navy mt-0.5">
              {selectedGrade === 'ALL'
                ? 'School-Wide Roll Call (Grades 5–12)'
                : `${selectedGrade}${selectedSectionFilter !== 'ALL' ? ` (${selectedSectionFilter})` : ''} — Attendance Sheet`}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
              <span className="font-bold text-navy">Class Teacher: {classTeacherLabel}</span>
              <span>•</span>
              <select
                value={selectedPeriodSubject}
                onChange={(e) => setSelectedPeriodSubject(e.target.value)}
                className="font-semibold text-teal bg-teal-50/70 px-2 py-0.5 rounded border border-teal-200 text-xs focus:outline-none"
              >
                <option value="Period 1 • Mathematics">Period 1 • Mathematics</option>
                <option value="Period 2 • English Literature">Period 2 • English Literature</option>
                <option value="Period 3 • Science & Lab">Period 3 • Science &amp; Lab</option>
                <option value="Period 4 • Social Studies">Period 4 • Social Studies</option>
                <option value="Morning Homeroom Roll Call">Morning Homeroom Roll Call</option>
              </select>
              <span>•</span>
              <span>{roomLabel}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {activePublishedBatch && !hasUnpublishedEdits ? (
              <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="block leading-tight">Published to Students</span>
                  <span className="text-[10px] font-medium text-emerald-700">
                    {activePublishedBatch.studentCount} synced at {activePublishedBatch.publishedAt}
                  </span>
                </div>
              </div>
            ) : hasUnpublishedEdits ? (
              <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center space-x-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <span className="block leading-tight">Draft Changes Pending</span>
                  <span className="text-[10px] font-medium text-amber-700">
                    Click Publish below to update student portals
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold text-lg font-serif">
                {selectedGrade === 'ALL' ? '5–12' : selectedGrade.replace('Grade ', 'G')}
              </div>
            )}
          </div>
        </div>

        {/* Quick Date Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
            Quick Roll Call Date:
          </span>
          {[
            { label: 'Sep 14', date: '2026-09-14' },
            { label: 'Sep 21', date: '2026-09-21' },
            { label: 'Sep 22', date: '2026-09-22' },
            { label: 'Sep 23', date: '2026-09-23' },
            { label: 'Sep 24', date: '2026-09-24' },
            { label: 'Sep 25', date: '2026-09-25' },
            { label: 'Sep 28', date: '2026-09-28' },
            { label: 'Sep 29', date: '2026-09-29' },
            { label: 'Sep 30', date: '2026-09-30' },
          ].map((d) => (
            <button
              key={d.date}
              type="button"
              onClick={() => setActiveAttendanceDate(d.date)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                activeAttendanceDate === d.date
                  ? 'bg-[#176B87] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* TALLY BREAKDOWN */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-500 text-[11px]">
            {selectedGrade === 'ALL' ? 'ALL GRADES' : selectedGrade.toUpperCase()} TALLY BREAKDOWN
          </span>
          <span className="font-bold text-navy text-xs">
            {totalCount} students in {selectedGrade === 'ALL' ? 'Grades 5–12' : selectedGrade}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 flex items-center space-x-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
            <span className="font-semibold text-emerald-900">Present: {presentCount}</span>
          </div>

          <div className="p-2.5 bg-red-50 rounded-lg border border-red-200 flex items-center space-x-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600"></span>
            <span className="font-semibold text-red-900">Absent: {absentCount}</span>
          </div>

          <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-200 flex items-center space-x-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600"></span>
            <span className="font-semibold text-amber-900">Late: {lateCount}</span>
          </div>
        </div>
      </div>

      {/* Fast Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs px-1">
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={handleMarkAllDraftPresent}
            className="flex items-center space-x-1.5 text-teal font-bold hover:underline cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            <span>
              Mark All Present ({selectedGrade === 'ALL' ? 'All Grades' : selectedGrade})
            </span>
          </button>
        </div>

        <span className="text-slate-500 text-[11px]">
          Select P / A / L below, then click <strong className="text-navy">Publish Attendance</strong> to update each student&apos;s portal.
        </span>
      </div>

      {/* Grade-Wise Student List with P / A / L Buttons */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100">
        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No students found in {selectedGrade}
            {selectedSectionFilter !== 'ALL' ? ` (Division ${selectedSectionFilter})` : ''}.
          </div>
        ) : (
          filteredStudents.map((std) => {
            const currentStatus = getWorkingStatusForDate(std);
            const dateEntry = getStudentLedgerEntryForDate(std);
            const isDraftModified = Boolean(draftStatuses[`${std.id}::${activeAttendanceDate}`]);

            return (
              <div
                key={std.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  isDraftModified ? 'bg-amber-50/40' : 'hover:bg-slate-50'
                }`}
              >
                {/* Student Info */}
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs shrink-0">
                    {std.avatarInitials}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-navy text-sm">{std.fullName}</h4>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {extractGradeLabel(std.grade)} • Div {std.section}
                      </span>
                      {isDraftModified ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                          Draft: {currentStatus} (Unpublished)
                        </span>
                      ) : dateEntry ? (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            dateEntry.status === 'PRESENT'
                              ? 'bg-emerald-100 text-emerald-800'
                              : dateEntry.status === 'ABSENT'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          ✓ Published: {dateEntry.status} ({dateEntry.markedAt})
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Roll No. {String(std.rollNo).padStart(2, '0')} • {std.grade}
                      {std.parentName ? ` • Guardian: ${std.parentName} (${std.parentPhone})` : ''}
                    </p>
                  </div>
                </div>

                {/* Status Buttons P / A / L */}
                <div className="flex items-center space-x-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleMarkDraft(std.id, 'PRESENT')}
                    className={`w-9 h-9 rounded-full font-extrabold text-xs transition flex items-center justify-center cursor-pointer ${
                      currentStatus === 'PRESENT'
                        ? 'bg-emerald-600 text-white shadow-xs scale-105 ring-2 ring-emerald-300'
                        : 'bg-slate-100 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                    title={`Mark ${std.fullName} Present on ${activeAttendanceDate}`}
                  >
                    P
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMarkDraft(std.id, 'ABSENT')}
                    className={`w-9 h-9 rounded-full font-extrabold text-xs transition flex items-center justify-center cursor-pointer ${
                      currentStatus === 'ABSENT'
                        ? 'bg-red-600 text-white shadow-xs scale-105 ring-2 ring-red-300'
                        : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-700'
                    }`}
                    title={`Mark ${std.fullName} Absent on ${activeAttendanceDate}`}
                  >
                    A
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMarkDraft(std.id, 'LATE')}
                    className={`w-9 h-9 rounded-full font-extrabold text-xs transition flex items-center justify-center cursor-pointer ${
                      currentStatus === 'LATE'
                        ? 'bg-amber-600 text-white shadow-xs scale-105 ring-2 ring-amber-300'
                        : 'bg-slate-100 text-slate-500 hover:bg-amber-50 hover:text-amber-700'
                    }`}
                    title={`Mark ${std.fullName} Late on ${activeAttendanceDate}`}
                  >
                    L
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Publish Grade Attendance Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2 text-slate-600">
            <Users className="w-4 h-4 text-teal shrink-0" />
            <span>
              Publishing updates each <strong className="text-navy">{currentGradeBatchLabel}</strong> student&apos;s Attendance Calendar, Roll Call Ledger, and Admin Directory rate.
            </span>
          </div>
          <span className="font-bold text-navy shrink-0">
            {presentCount} Present · {absentCount} Absent · {lateCount} Late
          </span>
        </div>

        <button
          type="button"
          onClick={handlePublishGradeAttendance}
          disabled={isPublishing || filteredStudents.length === 0}
          className="w-full py-3.5 bg-[#176B87] hover:bg-[#125870] text-white font-bold rounded-xl text-sm transition shadow-md flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>
            {isPublishing
              ? `Publishing ${currentGradeBatchLabel} Attendance...`
              : `Publish ${selectedGrade === 'ALL' ? 'All Grades (5–12)' : selectedGrade}${selectedSectionFilter !== 'ALL' ? ` (${selectedSectionFilter})` : ''} Attendance to Student Portals (${totalCount} Students)`}
          </span>
        </button>

        {publishedAttendanceBatches.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">
              Published Attendance Batches (Live in Student &amp; Admin Portals)
            </span>
            <div className="flex flex-wrap gap-2">
              {publishedAttendanceBatches.slice(0, 6).map((batch) => (
                <div
                  key={batch.id}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-center space-x-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="font-bold">{batch.gradeLabel}</span>
                  <span className="text-emerald-700 font-mono">{batch.date}</span>
                  <span className="text-emerald-700">
                    ({batch.presentCount}P/{batch.absentCount}A/{batch.lateCount}L)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CASPA Assistant Insight Card */}
      <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-1.5 text-xs">
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 rounded-full bg-caspaPurple text-white flex items-center justify-center">
            <Sparkles className="w-3 h-3 text-yellow-300" />
          </div>
          <span className="font-bold text-navy text-[11px] uppercase tracking-wide">
            CASPA Assistant
          </span>
          <span className="bg-purple-100 text-caspaPurple px-1.5 py-0.2 rounded text-[10px] font-bold">
            {selectedGrade === 'ALL' ? 'School-Wide' : selectedGrade} Insight
          </span>
        </div>
        <p className="text-slate-700 leading-relaxed text-xs">
          {absentOrLateNames.length > 0
            ? `${selectedGrade === 'ALL' ? 'Across Grades 5–12' : selectedGrade}: ${absentOrLateNames.slice(0, 3).join(', ')}${absentOrLateNames.length > 3 ? ` +${absentOrLateNames.length - 3} more` : ''} flagged for ${activeAttendanceDate}. Publishing will notify respective student & guardian portals.`
            : `All ${totalCount} students in ${selectedGrade === 'ALL' ? 'Grades 5–12' : selectedGrade} are marked Present for ${activeAttendanceDate}. Ready to publish.`}
        </p>
      </div>

      {/* Student Absence Excuse & Leave Requests (Synced from Student Portal) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-extrabold text-navy">
                Student Absence Excuse &amp; Leave Requests
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  pendingExcuseCount > 0
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                }`}
              >
                {pendingExcuseCount > 0
                  ? `${pendingExcuseCount} Pending Review`
                  : 'All Reviewed ✓'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Leave &amp; absence excuses submitted by students in the Student Portal appear here for Class Teacher approval or rejection.
            </p>
          </div>
          <span className="text-[10px] font-bold text-teal bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200 shrink-0">
            Two-Way Student Sync Active
          </span>
        </div>

        <div className="space-y-3">
          {absenceExcuses.map((excuse, idx) => {
            const excuseId = excuse.id || `exc-${idx}`;
            const isApproved = excuse.status === 'APPROVED';
            const isRejected = excuse.status === 'REJECTED';
            const isPending = excuse.status === 'PENDING';

            return (
              <div
                key={excuseId}
                className={`p-4 rounded-xl border text-xs space-y-3 transition ${
                  isPending
                    ? 'bg-amber-50/40 border-amber-200'
                    : isApproved
                    ? 'bg-emerald-50/30 border-emerald-200'
                    : 'bg-rose-50/30 border-rose-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-full bg-navy text-white font-bold flex items-center justify-center text-xs shrink-0">
                      {(excuse.studentName || 'Elena Vance')
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-navy text-sm">
                          {excuse.studentName || 'Elena Vance'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {excuse.gradeSection || 'Grade 9B'}
                        </span>
                        {excuse.rollNo && (
                          <span className="text-[10px] text-slate-500 font-semibold">
                            Roll #{excuse.rollNo}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Absence Date: <strong className="text-navy">{excuse.date}</strong> • Submitted:{' '}
                        {excuse.submittedAt || 'Today'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold self-start sm:self-center ${
                      isApproved
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : isRejected
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                  >
                    {isApproved ? '✓ APPROVED' : isRejected ? '✕ REJECTED' : '⏳ PENDING APPROVAL'}
                  </span>
                </div>

                <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-slate-700">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
                    Student Reason / Explanation
                  </span>
                  <p className="text-xs font-medium text-navy">{excuse.reason}</p>
                  {excuse.attachmentName && (
                    <span className="mt-1.5 inline-block text-[10px] font-bold text-teal bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      📎 Attached File: {excuse.attachmentName}
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={teacherNotesByExcuse[excuseId] ?? excuse.teacherNote ?? ''}
                    onChange={(e) =>
                      setTeacherNotesByExcuse((prev) => ({
                        ...prev,
                        [excuseId]: e.target.value,
                      }))
                    }
                    placeholder="Add optional teacher remark for student (e.g., Medical note verified)..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-navy focus:outline-none focus:border-teal"
                  />

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        reviewStudentAbsenceExcuse(
                          excuseId,
                          'APPROVED',
                          teacherNotesByExcuse[excuseId]
                        )
                      }
                      className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer ${
                        isApproved
                          ? 'bg-emerald-700 text-white ring-2 ring-emerald-300'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>{isApproved ? 'Approved ✓' : 'Approve Leave'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        reviewStudentAbsenceExcuse(
                          excuseId,
                          'REJECTED',
                          teacherNotesByExcuse[excuseId]
                        )
                      }
                      className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer ${
                        isRejected
                          ? 'bg-rose-700 text-white ring-2 ring-rose-300'
                          : 'bg-rose-600 hover:bg-rose-700 text-white shadow-2xs'
                      }`}
                    >
                      <X className="w-3.5 h-3.5 stroke-[3]" />
                      <span>{isRejected ? 'Rejected ✕' : 'Reject Leave'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
