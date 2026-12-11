import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Sparkles,
  CheckCircle2,
  GraduationCap,
  FileText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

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

export const TeacherMarksScreen: React.FC = () => {
  const { teacherStudents, updateStudentGrade, showToast } = useApp();
  const [selectedGrade, setSelectedGrade] = useState<string>('Grade 9');
  const [selectedSection, setSelectedSection] = useState<string>('ALL');
  const [selectedAssessment, setSelectedAssessment] = useState('Unit Test 2');
  const [bulkMode, setBulkMode] = useState(false);
  const [instructorNotes, setInstructorNotes] = useState<Record<string, string>>({
    'ts-2': 'Struggled with quadratic factorization in section B. Needs remedial session on Thursday.',
  });
  const [expandedNoteIds, setExpandedNoteIds] = useState<Record<string, boolean>>({
    'ts-2': true,
  });
  const [showCopilot, setShowCopilot] = useState(true);

  // Reset division sub-filter when changing grade
  useEffect(() => {
    setSelectedSection('ALL');
  }, [selectedGrade]);

  // Students in selected grade
  const gradeStudents = useMemo(() => {
    return teacherStudents.filter((s) => {
      if (selectedGrade === 'ALL') return true;
      return extractGradeLabel(s.grade).toLowerCase() === selectedGrade.toLowerCase();
    });
  }, [teacherStudents, selectedGrade]);

  // Available divisions for the selected grade
  const availableSections = useMemo(() => {
    const set = new Set<string>();
    gradeStudents.forEach((s) => {
      if (s.section) set.add(s.section);
    });
    return Array.from(set).sort();
  }, [gradeStudents]);

  // Visible students filtered by grade + division, sorted by roll number
  const visibleStudents = useMemo(() => {
    return gradeStudents
      .filter(
        (s) =>
          selectedSection === 'ALL' ||
          s.section.toLowerCase() === selectedSection.toLowerCase()
      )
      .slice()
      .sort((a, b) => {
        const gA = parseInt(a.grade.replace(/\D/g, ''), 10) || 0;
        const gB = parseInt(b.grade.replace(/\D/g, ''), 10) || 0;
        if (gA !== gB) return gA - gB;
        return a.rollNo - b.rollNo;
      });
  }, [gradeStudents, selectedSection]);

  const gradedStudents = visibleStudents.filter((s) => s.unitTestScore !== null);
  const ungradedStudents = visibleStudents.filter((s) => s.unitTestScore === null);

  const avgScore =
    gradedStudents.length > 0
      ? (
          gradedStudents.reduce((acc, s) => acc + (s.unitTestScore || 0), 0) /
          gradedStudents.length
        ).toFixed(1)
      : '0.0';

  const highestScore =
    gradedStudents.length > 0
      ? Math.max(...gradedStudents.map((s) => s.unitTestScore || 0))
      : 0;

  const lowScoringStudents = gradedStudents.filter((s) => (s.unitTestScore ?? 100) < 75);

  const handleScoreChange = (studentId: string, val: string) => {
    const num = val === '' ? null : parseInt(val, 10);
    if (num === null || (!isNaN(num) && num >= 0 && num <= 100)) {
      updateStudentGrade(studentId, num);
    }
  };

  const handleSaveNote = (studentId: string) => {
    const std = teacherStudents.find((s) => s.id === studentId);
    const note = instructorNotes[studentId] ?? std?.instructorNote ?? '';
    updateStudentGrade(studentId, std?.unitTestScore ?? null, note);
    showToast(`Instructor feedback saved for ${std?.fullName || 'student'}`);
  };

  const handlePublishResults = () => {
    const scopeLabel =
      selectedGrade === 'ALL'
        ? 'All Grades (5–12)'
        : `${selectedGrade}${selectedSection !== 'ALL' ? ` (${selectedSection})` : ''}`;
    showToast(
      `Published ${scopeLabel} ${selectedAssessment} marks (${gradedStudents.length} graded) to Student & Parent Portals`
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header & Selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <span className="text-[10px] font-bold text-teal uppercase tracking-widest block">
            CASPA OS • GRADE-WISE ASSESSMENT &amp; ROSTER
          </span>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Marks, Roster &amp; Feedback
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter and publish grade-wise marks &amp; faculty remarks across Grades 5 to 12.
          </p>
        </div>

        {/* Division & Assessment Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-navy focus:outline-none focus:border-teal"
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

          <select
            value={selectedAssessment}
            onChange={(e) => setSelectedAssessment(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-teal focus:outline-none focus:border-teal"
          >
            <option value="Unit Test 2">Unit Test 2</option>
            <option value="Mid-Term Exam">Mid-Term Exam</option>
            <option value="Chapter 4 Quiz">Chapter 4 Quiz</option>
            <option value="Final Term Assessment">Final Term Assessment</option>
          </select>
        </div>
      </div>

      {/* Grade 5 to Grade 12 Selector Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-4 h-4 text-teal" />
            <span className="text-xs font-extrabold text-navy uppercase tracking-wider">
              Select Grade (5 – 12) for Marks Entry
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Active Assessment: <strong className="text-navy">{selectedAssessment}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {GRADE_LEVELS.map((gradeName) => {
            const studs = teacherStudents.filter(
              (s) => extractGradeLabel(s.grade).toLowerCase() === gradeName.toLowerCase()
            );
            const gradedCount = studs.filter((s) => s.unitTestScore !== null).length;
            const isSelected = selectedGrade === gradeName;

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
                  {gradedCount}/{studs.length}
                </span>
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
                selectedGrade === 'ALL'
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {teacherStudents.length}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Stats Row (Computed Dynamically for Active Grade) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            {selectedGrade === 'ALL' ? 'OVERALL AVG' : `${selectedGrade.toUpperCase()} AVG`}
          </span>
          <p className="text-2xl font-extrabold text-navy font-mono mt-0.5">{avgScore}%</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            HIGHEST SCORE
          </span>
          <p className="text-2xl font-extrabold text-navy font-mono mt-0.5">
            {highestScore} <span className="text-xs text-slate-400 font-normal">/100</span>
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center shadow-xs">
          <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider block">
            NOT ENTERED
          </span>
          <p className="text-2xl font-extrabold text-red-600 font-mono mt-0.5">
            {ungradedStudents.length} <span className="text-xs text-slate-400 font-normal">left</span>
          </p>
        </div>
      </div>

      {/* Student Grading Header & Bulk Entry Toggle */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center space-x-2">
          <h3 className="font-extrabold text-navy text-sm">
            {selectedGrade === 'ALL' ? 'All Grades (5–12)' : selectedGrade}
            {selectedSection !== 'ALL' ? ` (Division ${selectedSection})` : ''} — Student Marks &amp; Feedback
          </h3>
          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-semibold">
            {visibleStudents.length} Students
          </span>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-600 font-medium">Bulk Note Mode</span>
          <button
            type="button"
            onClick={() => setBulkMode(!bulkMode)}
            className={`w-10 h-6 flex items-center rounded-full p-1 transition cursor-pointer ${
              bulkMode ? 'bg-[#176B87] justify-end' : 'bg-slate-300 justify-start'
            }`}
          >
            <div className="w-4 h-4 rounded-full bg-white shadow-xs"></div>
          </button>
        </div>
      </div>

      {/* Student Grading List */}
      <div className="space-y-3">
        {visibleStudents.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-400">
            No students found in {selectedGrade}
            {selectedSection !== 'ALL' ? ` (Division ${selectedSection})` : ''}.
          </div>
        ) : (
          visibleStudents.map((std) => {
            const isNoteOpen =
              bulkMode || Boolean(expandedNoteIds[std.id]) || Boolean(std.instructorNote);

            return (
              <div
                key={std.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3 hover:border-slate-300 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Student Name & Roll No */}
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs shrink-0">
                      {std.avatarInitials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="font-bold text-navy text-sm">{std.fullName}</h4>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {extractGradeLabel(std.grade)} • Div {std.section}
                        </span>
                        {std.unitTestScore !== null && std.unitTestScore >= 95 && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {std.unitTestScore === null ? (
                          <span className="text-red-500 font-semibold">
                            ● Roll No. {String(std.rollNo).padStart(2, '0')} • {std.grade} • Ungraded
                          </span>
                        ) : (
                          <span>
                            Roll No. {String(std.rollNo).padStart(2, '0')} • {std.grade}
                          </span>
                        )}
                        {std.parentName ? ` • Guardian: ${std.parentName} (${std.parentPhone})` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Score Input & Action Icons */}
                  <div className="flex items-center space-x-2 self-end sm:self-center">
                    <div className="flex items-center space-x-1.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={std.unitTestScore ?? ''}
                        onChange={(e) => handleScoreChange(std.id, e.target.value)}
                        placeholder="--"
                        className="w-16 px-2 py-1.5 text-center font-mono font-bold text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-teal bg-slate-50"
                      />
                      <span className="text-slate-400 font-mono text-xs">/100</span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNoteIds((prev) => ({
                          ...prev,
                          [std.id]: !prev[std.id],
                        }))
                      }
                      className={`p-2 rounded-lg transition cursor-pointer ${
                        isNoteOpen
                          ? 'text-teal bg-teal-50'
                          : 'text-slate-400 hover:text-teal hover:bg-slate-100'
                      }`}
                      title="Add or Edit Instructor Feedback Note"
                    >
                      <FileText className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => showToast(`Direct messaging parent of ${std.fullName}`)}
                      className="p-2 text-slate-400 hover:text-teal rounded-lg hover:bg-slate-100 transition cursor-pointer"
                      title="Message Parent"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Instructor Feedback Note Accordion */}
                {isNoteOpen && (
                  <div className="p-3 bg-sky-50/70 rounded-xl border border-sky-100 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-teal">
                      <span>FACULTY FEEDBACK &amp; INSTRUCTOR NOTE ({selectedAssessment})</span>
                      <span className="text-slate-400 font-mono">{extractGradeLabel(std.grade)}</span>
                    </div>

                    <textarea
                      rows={2}
                      value={instructorNotes[std.id] ?? std.instructorNote ?? ''}
                      onChange={(e) =>
                        setInstructorNotes({ ...instructorNotes, [std.id]: e.target.value })
                      }
                      placeholder={`Write academic feedback for ${std.fullName}...`}
                      className="w-full p-2 bg-white rounded-lg border border-sky-200 text-xs text-slate-800 focus:outline-none focus:border-teal"
                    />

                    <div className="flex justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setInstructorNotes({ ...instructorNotes, [std.id]: '' });
                          setExpandedNoteIds((prev) => ({ ...prev, [std.id]: false }));
                        }}
                        className="px-2.5 py-1 text-slate-500 hover:text-slate-700 font-medium text-[11px] cursor-pointer"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveNote(std.id)}
                        className="px-3 py-1 bg-[#176B87] hover:bg-[#125870] text-white rounded-md font-bold text-[11px] shadow-xs cursor-pointer"
                      >
                        Save Feedback
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* CASPA ACADEMIC COPILOT Card */}
      {showCopilot && (
        <div className="p-4 bg-purple-50/80 border border-purple-200 rounded-xl space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-lg bg-caspaPurple text-white flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
              </div>
              <span className="font-bold text-navy uppercase text-[11px] tracking-wide">
                CASPA ACADEMIC COPILOT • {selectedGrade === 'ALL' ? 'ALL GRADES' : selectedGrade.toUpperCase()}
              </span>
            </div>
            <span className="bg-purple-100 text-caspaPurple text-[10px] font-bold px-2 py-0.5 rounded-full">
              Batch Assist
            </span>
          </div>

          <p className="text-slate-700 leading-relaxed text-xs">
            {lowScoringStudents.length > 0
              ? `${lowScoringStudents.length} student(s) in ${selectedGrade === 'ALL' ? 'Grades 5–12' : selectedGrade} (${lowScoringStudents
                  .map((s) => s.fullName)
                  .join(', ')}) scored below mastery (75%) in ${selectedAssessment}. Auto-generate targeted remedial practice worksheets?`
              : `All graded students in ${selectedGrade === 'ALL' ? 'Grades 5–12' : selectedGrade} are meeting or exceeding the 75% mastery benchmark in ${selectedAssessment}.`}
          </p>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() =>
                showToast(
                  `Remedial worksheets generated & sent for ${selectedGrade === 'ALL' ? 'selected cohort' : selectedGrade}`
                )
              }
              className="px-3.5 py-1.5 bg-caspaPurple hover:bg-purple-700 text-white font-bold rounded-lg text-xs transition cursor-pointer"
            >
              Review &amp; Send
            </button>
            <button
              type="button"
              onClick={() => setShowCopilot(false)}
              className="px-3 py-1.5 text-slate-500 hover:text-slate-700 text-xs cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Bottom Action Buttons */}
      <div className="flex items-center space-x-3 pt-2">
        <button
          type="button"
          onClick={() => showToast(`${selectedGrade} ${selectedAssessment} draft saved`)}
          className="flex-1 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
        >
          Save Draft
        </button>

        <button
          type="button"
          onClick={handlePublishResults}
          className="flex-1 py-3 bg-[#176B87] hover:bg-[#125870] text-white font-bold rounded-xl text-xs transition shadow-sm cursor-pointer"
        >
          Publish {selectedGrade === 'ALL' ? 'All Grades' : selectedGrade} Results
        </button>
      </div>

      <div className="text-center text-[10px] text-slate-400">
        Official Grade-Wise Assessment Sync • Grades 5 to 12 • FERPA Compliant
      </div>
    </div>
  );
};
