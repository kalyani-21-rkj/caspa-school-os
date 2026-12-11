import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Download,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
  Phone,
  Mail,
  Bus,
  GraduationCap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Student } from '../../types';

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

const SECTIONS_BY_GRADE: Record<string, string[]> = {
  'Grade 5': ['5A', '5B'],
  'Grade 6': ['6A', '6B'],
  'Grade 7': ['7A', '7B'],
  'Grade 8': ['8A', '8B'],
  'Grade 9': ['9A', '9B'],
  'Grade 10': ['10A', '10B'],
  'Grade 11': ['11 AP', '11A'],
  'Grade 12': ['12A', '12B'],
};

const ALL_SECTIONS = Object.values(SECTIONS_BY_GRADE).flat();

export const AdminStudentsScreen: React.FC = () => {
  const { students, classSections, admitStudent, updateStudent, archiveStudent, showToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('Grade 9');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals state
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);

  // New Student Form
  const [formData, setFormData] = useState({
    fullName: '',
    grade: 'Grade 9',
    section: '9B',
    gender: 'FEMALE' as 'MALE' | 'FEMALE' | 'OTHER',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    busRoute: 'Route 12',
  });

  // Reset section filter when switching grade
  useEffect(() => {
    setSectionFilter('ALL');
  }, [gradeFilter]);

  const handleAdmitGradeChange = (newGrade: string) => {
    const validSections = SECTIONS_BY_GRADE[newGrade] || ['9A'];
    setFormData((prev) => ({
      ...prev,
      grade: newGrade,
      section: validSections.includes(prev.section) ? prev.section : validSections[0],
    }));
  };

  const handleAdmitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.parentName.trim()) {
      showToast('Please fill in student and guardian names');
      return;
    }
    admitStudent(formData);
    setGradeFilter(formData.grade);
    setIsAdmitModalOpen(false);
    setFormData({
      fullName: '',
      grade: 'Grade 9',
      section: '9B',
      gender: 'FEMALE',
      parentName: '',
      parentPhone: '',
      parentEmail: '',
      busRoute: 'Route 12',
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    updateStudent(editingStudent.id, {
      fullName: editingStudent.fullName,
      grade: editingStudent.grade,
      section: editingStudent.section,
      parentPhone: editingStudent.parentPhone,
      parentEmail: editingStudent.parentEmail,
      busRoute: editingStudent.busRoute,
      status: editingStudent.status,
    });
    setEditingStudent(null);
  };

  // Sections available in dropdown for currently chosen grade
  const availableSectionsForFilter = useMemo(() => {
    if (gradeFilter === 'ALL') {
      return Array.from(new Set([...ALL_SECTIONS, ...students.map((s) => s.section)]));
    }
    const gradeStuds = students.filter((s) => s.grade.toLowerCase() === gradeFilter.toLowerCase());
    return Array.from(new Set([...(SECTIONS_BY_GRADE[gradeFilter] || []), ...gradeStuds.map((s) => s.section)]));
  }, [gradeFilter, students]);

  // Filter students
  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => {
        const matchesSearch =
          s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.admissionNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.parentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.parentEmail.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesGrade = gradeFilter === 'ALL' || s.grade.toLowerCase() === gradeFilter.toLowerCase();
        const matchesSection = sectionFilter === 'ALL' || s.section.toLowerCase() === sectionFilter.toLowerCase();
        const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;

        return matchesSearch && matchesGrade && matchesSection && matchesStatus;
      })
      .slice()
      .sort((a, b) => {
        const gradeA = parseInt(a.grade.replace(/\D/g, ''), 10) || 0;
        const gradeB = parseInt(b.grade.replace(/\D/g, ''), 10) || 0;
        if (gradeA !== gradeB) return gradeA - gradeB;
        return a.rollNo - b.rollNo;
      });
  }, [students, searchQuery, gradeFilter, sectionFilter, statusFilter]);

  const activeCount = filteredStudents.filter((s) => s.status === 'ACTIVE').length;
  const overdueCount = filteredStudents.filter((s) => s.feeOutstanding > 0).length;
  const avgAttendance =
    filteredStudents.length > 0
      ? (
          filteredStudents.reduce((sum, s) => sum + s.attendancePercentage, 0) /
          filteredStudents.length
        ).toFixed(1)
      : '0.0';

  const activeGradeSectionsMeta = classSections.filter(
    (cs) =>
      (gradeFilter === 'ALL' || cs.grade.toLowerCase() === gradeFilter.toLowerCase()) &&
      (sectionFilter === 'ALL' || cs.section.toLowerCase() === sectionFilter.toLowerCase())
  );
  const activeClassTeachers = Array.from(
    new Set(activeGradeSectionsMeta.map((cs) => cs.classTeacher))
  ).join(', ');
  const activeDivisionsList = Array.from(
    new Set(filteredStudents.map((s) => s.section))
  ).join(', ');

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs text-teal font-semibold uppercase tracking-wider mb-1">
            <span>Student Information System • Grades 5 to 12</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-navy tracking-tight">
            Student Admissions &amp; Grade-Wise Directory
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select any grade (5–12) below to inspect its complete student roster, guardian contacts, fees, and live attendance.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() =>
              showToast(
                `Exported ${filteredStudents.length} ${gradeFilter === 'ALL' ? 'all-grade' : gradeFilter} student records to CSV`
              )
            }
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => {
              const defaultGrade = gradeFilter === 'ALL' ? 'Grade 9' : gradeFilter;
              setFormData((prev) => ({
                ...prev,
                grade: defaultGrade,
                section: (SECTIONS_BY_GRADE[defaultGrade] || ['9B'])[0],
              }));
              setIsAdmitModalOpen(true);
            }}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-teal hover:bg-[#125870] text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Admit Student</span>
          </button>
        </div>
      </div>

      {/* Grade 5 to Grade 12 Interactive Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-4 h-4 text-teal" />
            <span className="text-xs font-extrabold text-navy uppercase tracking-wider">
              Browse Student Table By Grade (5 – 12)
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Total Campus Enrollment: <strong className="text-navy">{students.length} Students</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setGradeFilter('ALL')}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-2 cursor-pointer ${
              gradeFilter === 'ALL'
                ? 'bg-navy text-white border-navy shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>All Grades</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                gradeFilter === 'ALL'
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {students.length}
            </span>
          </button>

          {GRADE_LEVELS.map((gradeName) => {
            const countInGrade = students.filter(
              (s) => s.grade.toLowerCase() === gradeName.toLowerCase()
            ).length;
            const isSelected = gradeFilter.toLowerCase() === gradeName.toLowerCase();

            return (
              <button
                key={gradeName}
                type="button"
                onClick={() => setGradeFilter(gradeName)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-2 cursor-pointer ${
                  isSelected
                    ? 'bg-teal text-white border-teal shadow-xs'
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Stats Ribbon (Computed Dynamically for Active Grade View) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">
            {gradeFilter === 'ALL' ? 'School Roster' : `${gradeFilter} Roster`}
          </span>
          <div className="text-xl font-extrabold text-navy mt-0.5">
            {filteredStudents.length} Students
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Active Status</span>
          <div className="text-xl font-extrabold text-emerald-600 mt-0.5">{activeCount} Active</div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Fee Pending</span>
          <div className="text-xl font-extrabold text-amber-600 mt-0.5">{overdueCount} Dues</div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Avg Attendance</span>
          <div className="text-xl font-extrabold text-teal mt-0.5">{avgAttendance}%</div>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, admission #, parent, email..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-teal"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Grade filter */}
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold focus:outline-none focus:border-teal"
          >
            <option value="ALL">All Grades (5–12)</option>
            {GRADE_LEVELS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          {/* Section filter */}
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold focus:outline-none focus:border-teal"
          >
            <option value="ALL">All Divisions</option>
            {availableSectionsForFilter.map((sec) => (
              <option key={sec} value={sec}>
                Division {sec}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold focus:outline-none focus:border-teal"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </div>
      </div>

      {/* Grade-Wise Student Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Context Header */}
        <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-navy">
              {gradeFilter === 'ALL'
                ? `Complete School Roster (Grades 5–12) — ${filteredStudents.length} Students`
                : `${gradeFilter} Student Table — ${filteredStudents.length} Students`}
            </h2>
            <p className="text-[11px] text-slate-500">
              {activeDivisionsList ? `Divisions: ${activeDivisionsList}` : 'No matching divisions'}
              {activeClassTeachers && gradeFilter !== 'ALL'
                ? ` • Class Teacher(s): ${activeClassTeachers}`
                : ''}
            </p>
          </div>
          <span className="text-[10px] font-bold text-teal bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200 self-start sm:self-center">
            Attendance Live Synced from Teacher Roll Call
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Admission No</th>
                <th className="px-3 py-3 whitespace-nowrap">Roll #</th>
                <th className="px-4 py-3 whitespace-nowrap">Student Name</th>
                <th className="px-4 py-3 whitespace-nowrap">Grade &amp; Div</th>
                <th className="px-4 py-3 whitespace-nowrap">Attendance</th>
                <th className="px-4 py-3 whitespace-nowrap">Fee Status</th>
                <th className="px-4 py-3 whitespace-nowrap">Guardian Name &amp; Contact</th>
                <th className="px-4 py-3 whitespace-nowrap">Bus Route</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-400">
                    No student records matching your query criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((std) => (
                  <tr key={std.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3 font-mono font-semibold text-teal whitespace-nowrap">
                      {std.admissionNo}
                    </td>
                    <td className="px-3 py-3 font-mono font-bold text-navy whitespace-nowrap">
                      #{String(std.rollNo).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-navy shrink-0">
                          {std.fullName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)}
                        </div>
                        <div>
                          <strong className="block text-navy font-bold">{std.fullName}</strong>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {std.gender}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-bold text-slate-800">{std.grade}</span>
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {std.section}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5">
                        <div className="w-14 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              std.attendancePercentage >= 90
                                ? 'bg-emerald-500'
                                : std.attendancePercentage >= 75
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, std.attendancePercentage)}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-800">{std.attendancePercentage}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {std.feeOutstanding === 0 ? (
                        <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Cleared</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                          <AlertCircle className="w-3 h-3 text-amber-600" />
                          <span>${std.feeOutstanding} Due</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-[11px] min-w-[170px]">
                        <span className="font-bold text-slate-800 block">{std.parentName}</span>
                        <span className="text-slate-500 block">{std.parentPhone}</span>
                        <span className="text-slate-400 text-[10px] block truncate max-w-[180px]">
                          {std.parentEmail}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[11px] text-slate-600 font-medium">
                        {std.busRoute || 'Self'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          std.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : std.status === 'ON_LEAVE'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {std.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => setViewingStudent(std)}
                          className="p-1 text-slate-400 hover:text-teal transition cursor-pointer"
                          title="View Student Dossier"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingStudent(std)}
                          className="p-1 text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                          title="Edit Student Record"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => archiveStudent(std.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          title="Delete Student Permanently"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admit New Student Modal */}
      {isAdmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-teal">
                <Users className="w-5 h-5" />
                <h3 className="font-bold text-base text-navy">Admit New Student Profile</h3>
              </div>
              <button
                onClick={() => setIsAdmitModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdmitSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Full Student Name *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Benjamin Carter"
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:border-teal"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Grade (5–12) *</label>
                  <select
                    value={formData.grade}
                    onChange={(e) => handleAdmitGradeChange(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {GRADE_LEVELS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Division *</label>
                  <select
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {(SECTIONS_BY_GRADE[formData.grade] || ALL_SECTIONS).map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="FEMALE">Female</option>
                    <option value="MALE">Male</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Guardian / Parent Name *</label>
                <input
                  type="text"
                  value={formData.parentName}
                  onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                  placeholder="e.g. Mrs. Eleanor Carter"
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:border-teal"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Guardian Phone</label>
                  <input
                    type="text"
                    value={formData.parentPhone}
                    onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none focus:border-teal"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Guardian Email</label>
                  <input
                    type="email"
                    value={formData.parentEmail}
                    onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
                    placeholder="guardian@example.com"
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none focus:border-teal"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Transport / Bus Route</label>
                <select
                  value={formData.busRoute}
                  onChange={(e) => setFormData({ ...formData, busRoute: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Self">None (Self Transport)</option>
                  <option value="Route 02">Route 02 (West Valley)</option>
                  <option value="Route 04">Route 04 (North Express)</option>
                  <option value="Route 07">Route 07 (Central Avenue)</option>
                  <option value="Route 08">Route 08 (East Hub)</option>
                  <option value="Route 09">Route 09 (South Loop)</option>
                  <option value="Route 12">Route 12 (Campus Special)</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdmitModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal hover:bg-[#125870] text-white shadow-xs cursor-pointer"
                >
                  Confirm &amp; Generate ID
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-navy">Edit Record: {editingStudent.fullName}</h3>
              <button onClick={() => setEditingStudent(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Full Name</label>
                <input
                  type="text"
                  value={editingStudent.fullName}
                  onChange={(e) => setEditingStudent({ ...editingStudent, fullName: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Grade</label>
                  <select
                    value={editingStudent.grade}
                    onChange={(e) => {
                      const nextGrade = e.target.value;
                      const validSecs = SECTIONS_BY_GRADE[nextGrade] || ['9A'];
                      setEditingStudent({
                        ...editingStudent,
                        grade: nextGrade,
                        section: validSecs.includes(editingStudent.section)
                          ? editingStudent.section
                          : validSecs[0],
                      });
                    }}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {GRADE_LEVELS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Division</label>
                  <select
                    value={editingStudent.section}
                    onChange={(e) => setEditingStudent({ ...editingStudent, section: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {(SECTIONS_BY_GRADE[editingStudent.grade] || ALL_SECTIONS).map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Parent Phone</label>
                <input
                  type="text"
                  value={editingStudent.parentPhone}
                  onChange={(e) => setEditingStudent({ ...editingStudent, parentPhone: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Parent Email</label>
                <input
                  type="email"
                  value={editingStudent.parentEmail}
                  onChange={(e) => setEditingStudent({ ...editingStudent, parentEmail: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Bus Route</label>
                  <input
                    type="text"
                    value={editingStudent.busRoute || 'Self'}
                    onChange={(e) => setEditingStudent({ ...editingStudent, busRoute: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Status</label>
                  <select
                    value={editingStudent.status}
                    onChange={(e) =>
                      setEditingStudent({ ...editingStudent, status: e.target.value as Student['status'] })
                    }
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="ON_LEAVE">ON_LEAVE</option>
                    <option value="WITHDRAWN">WITHDRAWN</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-teal text-white shadow-xs cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Student Dossier Modal */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2 text-teal">
                <Users className="w-5 h-5" />
                <h3 className="font-bold text-base text-navy">Official Student Dossier</h3>
              </div>
              <button onClick={() => setViewingStudent(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-navy">{viewingStudent.fullName}</h4>
                  <span className="text-[11px] text-teal font-mono font-bold">{viewingStudent.admissionNo}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  {viewingStudent.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-slate-600">
                <div>
                  <span className="text-[10px] text-slate-400 block">Class Roster</span>
                  <span className="font-bold">{viewingStudent.grade} • Division {viewingStudent.section}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Roll Number</span>
                  <span className="font-bold">Roll #{viewingStudent.rollNo}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Attendance Rate</span>
                  <span className="font-bold text-navy">{viewingStudent.attendancePercentage}%</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Tuition Status</span>
                  <span className={`font-bold ${viewingStudent.feeOutstanding > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {viewingStudent.feeOutstanding > 0 ? `$${viewingStudent.feeOutstanding} Overdue` : 'Zero Balance'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Authorized Guardians</span>
                <p className="font-bold text-navy">{viewingStudent.parentName}</p>
                <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                  <span className="flex items-center space-x-1">
                    <Phone className="w-3 h-3 text-teal" />
                    <span>{viewingStudent.parentPhone}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Mail className="w-3 h-3 text-teal" />
                    <span className="truncate max-w-[140px]">{viewingStudent.parentEmail}</span>
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Assigned Transit:</span>
                <span className="font-bold text-navy flex items-center space-x-1">
                  <Bus className="w-3.5 h-3.5 text-teal" />
                  <span>{viewingStudent.busRoute || 'Self'}</span>
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => {
                  showToast(`Printed academic transcript for ${viewingStudent.fullName}`);
                  setViewingStudent(null);
                }}
                className="px-4 py-2 bg-navy hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
              >
                Print Official Transcript
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
