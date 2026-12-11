import React, { useState } from 'react';
import {
  Award,
  Trophy,
  Medal,
  Download,
  ShieldCheck,
  Eye,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CertificateDownloadParams,
  ReportCardOptions,
  downloadCertificatePdf,
  downloadReportCardPdf,
} from '../../utils/downloadHelper';
import { CertificatePreviewModal } from './CertificatePreviewModal';
import { ReportCardPreviewModal } from './ReportCardPreviewModal';

export const StudentAchievementsScreen: React.FC = () => {
  const {
    currentUser,
    students,
    teacherStudents,
    classSections,
    studentAchievements,
    selectedStudentForAttendanceView,
    showToast,
  } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [previewCertificate, setPreviewCertificate] = useState<CertificateDownloadParams | null>(null);
  const [isReportPreviewOpen, setIsReportPreviewOpen] = useState(false);

  const activeStudentName =
    currentUser?.roleType === 'STUDENT' && currentUser?.fullName
      ? currentUser.fullName
      : selectedStudentForAttendanceView || currentUser?.fullName || 'Elena Vance';

  const matchedAdminStudent = students.find(
    (s) => s.fullName.toLowerCase() === activeStudentName.toLowerCase()
  );
  const matchedTeacherStudent = teacherStudents.find(
    (s) => s.fullName.toLowerCase() === activeStudentName.toLowerCase()
  );

  const studentSection = (
    matchedAdminStudent?.section ||
    matchedTeacherStudent?.section ||
    currentUser?.designation?.match(/\(([0-9A-Za-z-\s]+)\)/)?.[1] ||
    '9B'
  ).trim();

  const studentGradeLabel = matchedAdminStudent
    ? `${matchedAdminStudent.grade} (${matchedAdminStudent.section})`
    : matchedTeacherStudent
    ? matchedTeacherStudent.grade.includes(studentSection)
      ? matchedTeacherStudent.grade
      : `${matchedTeacherStudent.grade} (${studentSection})`
    : currentUser?.designation?.split('•')[0]?.trim() || 'Grade 9B';

  const studentRollNo = matchedAdminStudent?.rollNo || matchedTeacherStudent?.rollNo || 14;
  const studentAdmissionId =
    matchedAdminStudent?.admissionNo ||
    `CASPA-2026-${String(studentRollNo).padStart(4, '0')}`;

  // Resolve this student's particular Class Teacher from classSections
  const cleanSec = studentSection.replace(/^Grade\s*/i, '').replace(/[\s-]+/g, '').toLowerCase();
  const matchedClassSection = classSections.find((cs) => {
    const csSec = cs.section.replace(/[\s-]+/g, '').toLowerCase();
    const csFull = `${cs.grade}${cs.section}`.replace(/^Grade\s*/i, '').replace(/[\s-]+/g, '').toLowerCase();
    return csSec === cleanSec || csFull === cleanSec || cleanSec.includes(csSec);
  });
  const classTeacherName = matchedClassSection?.classTeacher || 'Mrs. Eleanor Oswald';

  const categories = ['ALL', 'Academic', 'Sports', 'Cultural', 'Clubs'];

  const filteredAchievements = studentAchievements.filter((a) => {
    if (selectedCategory === 'ALL') return true;
    return a.category === selectedCategory;
  });

  const buildCertificatePayload = (
    item: (typeof studentAchievements)[number]
  ): CertificateDownloadParams => {
    const isClassTeacherHonor = item.title.toLowerCase().includes('honor roll');
    const resolvedTeacherName = isClassTeacherHonor
      ? classTeacherName
      : item.teacherName || classTeacherName;
    const resolvedTeacherTitle = isClassTeacherHonor
      ? `Class Teacher • ${studentGradeLabel}`
      : item.teacherDesignation || `Faculty Mentor (${item.category})`;

    const resolvedCertId =
      item.certificateId ||
      `CASPA-HON-${item.awardYear.replace(/[^0-9]/g, '').slice(0, 4) || '2025'}-${Math.abs(
        (item.title + activeStudentName).split('').reduce((acc, c) => acc + c.charCodeAt(0), 1041)
      )}`;

    return {
      title: item.title,
      subtitle: item.subtitle,
      category: item.category,
      ranking: item.ranking,
      awardYear: item.awardYear,
      studentName: activeStudentName,
      studentId: studentAdmissionId,
      grade: studentGradeLabel,
      rollNo: studentRollNo,
      certificateId: resolvedCertId,
      issuedDate: item.issuedDate || `Session ${item.awardYear}`,
      schoolName: 'CASPA INTERNATIONAL ACADEMY',
      principalName: 'Dr. Mehta',
      principalTitle: 'Principal & Executive Head',
      teacherName: resolvedTeacherName,
      teacherTitle: resolvedTeacherTitle,
    };
  };

  const subjectMarks = [
    { subject: 'Mathematics', teacher: classTeacherName, score: 98, total: 100, grade: 'A+', feedback: 'Exceptional problem-solving in quadratic equations.' },
    { subject: 'Physics AP', teacher: 'Dr. Alistair Ross', score: 94, total: 100, grade: 'A', feedback: 'Outstanding lab accuracy in Thermodynamics module.' },
    { subject: 'Chemistry Honors', teacher: 'Dr. Ramanathan', score: 91, total: 100, grade: 'A', feedback: 'Very strong chemical bonding viva and lab notes.' },
    { subject: 'English Literature', teacher: 'Dr. Katherine Wells', score: 96, total: 100, grade: 'A+', feedback: 'Brilliant textual analysis on Hamlet critical essay.' },
    { subject: 'Computer Science', teacher: 'Mr. David Morales', score: 99, total: 100, grade: 'A+', feedback: 'Flawless recursion algorithm logic and project work.' },
  ];

  const pureClassName =
    matchedAdminStudent?.grade ||
    studentGradeLabel.match(/^(Grade\s*\d+)/i)?.[1] ||
    'Grade 9';
  const divisionMatch = studentSection.match(/([A-Za-z]+)$/);
  const studentDivision = divisionMatch ? divisionMatch[1].toUpperCase() : 'B';

  const reportCardOptions: ReportCardOptions = {
    studentId: studentAdmissionId,
    className: pureClassName,
    division: studentDivision,
    rollNo: studentRollNo,
    classTeacherName,
    principalName: 'Dr. Mehta',
    schoolName: 'CASPA INTERNATIONAL ACADEMY',
    academicYear: '2025 – 2026',
    termLabel: 'Term 2 / Fall Semester Examination',
    attendancePercent: matchedAdminStudent
      ? `${matchedAdminStudent.attendancePercentage.toFixed(1)}%`
      : '96.8%',
    gpa: '3.90 / 4.00',
    rank: '#2 in Class',
    reportCardId: `CASPA-RC-2026-${String(studentRollNo).padStart(2, '0')}-${studentDivision}`,
    issuedDate: 'Dec 11, 2026',
    guardianName: matchedAdminStudent?.parentName || 'Registered Parent / Guardian',
  };

  return (
    <div className="space-y-6">
      {/* Header Bar matching Teacher Module */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
            <span className="font-bold text-teal">Academic Standing</span>
            <span>·</span>
            <span className="bg-sky-50 text-sky-700 px-2 py-0.5 rounded font-semibold text-[11px]">
              Fall Term
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-navy tracking-tight">
            Marks, Report Card &amp; Honors
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            {activeStudentName} • ID: <span className="font-mono font-semibold">{studentAdmissionId}</span> • {pureClassName} (Division {studentDivision}) • Roll No. {studentRollNo} • Class Teacher: {classTeacherName}
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsReportPreviewOpen(true)}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-[#0E2C48] rounded-xl text-xs font-bold shadow-2xs transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#176B87]" />
            <span>Preview Report Card</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await downloadReportCardPdf(
                activeStudentName,
                `${pureClassName} Division ${studentDivision} • Roll No. ${studentRollNo}`,
                subjectMarks,
                reportCardOptions
              );
              showToast(`Downloaded official Report Card (${pureClassName} Div. ${studentDivision})`);
            }}
            className="px-4 py-2 bg-[#176B87] hover:bg-[#125870] text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Report Card</span>
          </button>
        </div>
      </div>

      {/* Term 2 Subject-wise Marks Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-navy">Term 2 Subject Evaluations</h3>
            <p className="text-xs text-slate-500">Official mid-term examination and coursework results</p>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 self-start sm:self-auto">
            Aggregate: 95.6% • Grade A+
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {subjectMarks.map((item) => (
            <div key={item.subject} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition">
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <h4 className="font-extrabold text-navy text-sm">{item.subject}</h4>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">{item.teacher}</span>
                </div>
                <p className="text-xs text-slate-500 italic">"{item.feedback}"</p>
              </div>

              <div className="flex items-center space-x-4 self-end md:self-auto">
                <div className="text-right">
                  <span className="text-sm font-black font-mono text-navy">{item.score}/{item.total}</span>
                  <span className="text-[10px] text-slate-400 block font-semibold">Marks</span>
                </div>
                <span className="w-10 h-10 rounded-xl bg-teal/10 text-teal font-black text-sm flex items-center justify-center font-mono">
                  {item.grade}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Honors Cabinet Category Filter & Cards */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-navy">Verified Honors &amp; Distinctions</h3>
            <p className="text-xs text-slate-500">
              Official school certificates for {activeStudentName} with Certificate ID, Teacher Signatory &amp; Principal Dr. Mehta&apos;s Signature
            </p>
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto bg-slate-100 p-1 rounded-xl border border-slate-200">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition shrink-0 cursor-pointer ${
                  selectedCategory === c
                    ? 'bg-[#176B87] text-white shadow-xs'
                    : 'text-slate-600 hover:text-navy hover:bg-slate-200/60'
                }`}
              >
                {c === 'ALL' ? `All (${studentAchievements.length})` : c}
              </button>
            ))}
          </div>
        </div>

        {/* Achievements Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAchievements.map((item) => {
            const isAcademic = item.category === 'Academic';
            const isSports = item.category === 'Sports';
            const certPayload = buildCertificatePayload(item);

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl p-5 border transition flex flex-col justify-between space-y-4 shadow-xs ${
                  item.isFeatured
                    ? 'border-2 border-amber-400/80 ring-4 ring-amber-400/10'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                        isAcademic
                          ? 'bg-blue-100 text-blue-800'
                          : isSports
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {item.category}
                    </span>

                    <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">
                      ID: {certPayload.certificateId}
                    </span>
                  </div>

                  <div className="flex items-start space-x-3.5">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                        item.isFeatured
                          ? 'bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-900'
                          : 'bg-slate-100 text-teal'
                      }`}
                    >
                      {item.isFeatured ? (
                        <Trophy className="w-6 h-6 fill-current" />
                      ) : isSports ? (
                        <Medal className="w-6 h-6" />
                      ) : (
                        <Award className="w-6 h-6" />
                      )}
                    </div>

                    <div>
                      <h4 className="font-extrabold text-navy text-sm leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Distinction:</span>
                      <span className="font-bold text-navy">{item.ranking}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60">
                      <span className="text-slate-500 flex items-center space-x-1">
                        <UserCheck className="w-3 h-3 text-[#176B87]" />
                        <span>Signatories:</span>
                      </span>
                      <span className="font-bold text-[#0E2C48] truncate max-w-[170px]" title={`${certPayload.teacherName} & Dr. Mehta`}>
                        {certPayload.teacherName} &amp; Dr. Mehta
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-1 text-emerald-600 text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Signed</span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewCertificate(certPayload)}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center space-x-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await downloadCertificatePdf(certPayload);
                        showToast(`Downloaded signed school certificate (${certPayload.certificateId})`);
                      }}
                      className="px-3 py-1.5 bg-[#176B87] hover:bg-[#125870] text-white rounded-lg text-xs font-bold transition flex items-center space-x-1 cursor-pointer shadow-2xs"
                    >
                      <Download className="w-3 h-3" />
                      <span>Certificate</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Official Certificate Preview Modal */}
      <CertificatePreviewModal
        certificate={previewCertificate}
        onClose={() => setPreviewCertificate(null)}
        onDownload={async (cert) => {
          await downloadCertificatePdf(cert);
          showToast(`Downloaded signed school certificate (${cert.certificateId})`);
        }}
      />

      {/* Live Official Report Card Preview Modal */}
      <ReportCardPreviewModal
        isOpen={isReportPreviewOpen}
        onClose={() => setIsReportPreviewOpen(false)}
        studentName={activeStudentName}
        subjectMarks={subjectMarks}
        options={reportCardOptions}
        onDownload={async () => {
          await downloadReportCardPdf(
            activeStudentName,
            `${pureClassName} Division ${studentDivision} • Roll No. ${studentRollNo}`,
            subjectMarks,
            reportCardOptions
          );
          showToast(`Downloaded official Report Card (${pureClassName} Div. ${studentDivision})`);
        }}
      />
    </div>
  );
};
