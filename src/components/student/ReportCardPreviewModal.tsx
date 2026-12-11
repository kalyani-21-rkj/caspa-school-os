import React from 'react';
import { Download, ShieldCheck, X } from 'lucide-react';
import { CaspaLogo } from '../CaspaLogo';
import { ReportCardOptions, SubjectMarkRow } from '../../utils/downloadHelper';

interface ReportCardPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName: string;
  subjectMarks: SubjectMarkRow[];
  options: ReportCardOptions;
  onDownload: () => void;
}

export const ReportCardPreviewModal: React.FC<ReportCardPreviewModalProps> = ({
  isOpen,
  onClose,
  studentName,
  subjectMarks,
  options,
  onDownload,
}) => {
  if (!isOpen) return null;

  const {
    studentId = 'CASPA-2026-0891',
    className = 'Grade 9',
    division = 'B',
    rollNo = 14,
    classTeacherName = 'Mrs. Eleanor Oswald',
    principalName = 'Dr. Mehta',
    schoolName = 'CASPA INTERNATIONAL ACADEMY',
    academicYear = '2025 – 2026',
    termLabel = 'Term 2 / Fall Semester Examination',
    attendancePercent = '96.8%',
    gpa = '3.90 / 4.00',
    rank = '#2 in Class',
    reportCardId = 'CASPA-RC-2026-14-B',
    issuedDate = 'Dec 11, 2026',
    guardianName = 'Registered Parent / Guardian',
  } = options;

  const totalObtained = subjectMarks.reduce((s, r) => s + r.score, 0);
  const totalMax = subjectMarks.reduce((s, r) => s + r.total, 0) || 100;
  const aggregatePct = ((totalObtained / totalMax) * 100).toFixed(1);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 my-auto">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-extrabold text-sm text-[#0E2C48]">
                Official Academic Report Card Preview
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {reportCardId} • {className} Division {division} • Roll #{rollNo}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onDownload}
              className="px-4 py-1.5 rounded-xl bg-[#176B87] hover:bg-[#125870] text-white text-xs font-bold flex items-center space-x-1.5 shadow-xs cursor-pointer transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Official PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Report Card Paper */}
        <div className="p-4 sm:p-6 bg-slate-200/60 max-h-[82vh] overflow-y-auto">
          <div className="bg-[#FDFBF7] border-[5px] border-[#0E2C48] p-1.5 shadow-xl">
            <div className="border-2 border-[#C89E2B]">
              {/* Top School Banner with Logo Above School Name */}
              <div className="bg-[#0E2C48] text-white px-5 py-5 text-center relative border-b-4 border-[#C89E2B]">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 mb-2">
                  <span>REPORT ID: {reportCardId}</span>
                  <span>ISSUED: {issuedDate.toUpperCase()}</span>
                </div>

                <div className="w-16 h-16 rounded-full bg-white border-2 border-[#C89E2B] mx-auto flex items-center justify-center p-1 overflow-hidden shadow-md">
                  <CaspaLogo size="sm" className="w-full h-full" />
                </div>

                <h2
                  className="text-xl sm:text-2xl font-black tracking-wider mt-2"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {schoolName}
                </h2>
                <p className="text-[10px] tracking-widest text-slate-300 uppercase mt-0.5">
                  CASPA Central Campus (Main) • Affiliated to Central Academic &amp; Examination Board • Est. 1998
                </p>

                <div className="inline-block mt-3 px-4 py-1 bg-[#176B87] border border-[#C89E2B] text-[#FCE8A6] text-[11px] font-extrabold uppercase tracking-wider">
                  Official Academic Report Card • {academicYear}
                </div>
              </div>

              <div className="p-4 sm:p-6 space-y-4">
                {/* Term Ribbon */}
                <div className="bg-slate-100 border border-slate-200 py-1.5 px-3 text-center text-[11px] font-extrabold text-[#0E2C48] uppercase tracking-wider">
                  {termLabel} | Stream: Senior Secondary &amp; Honors
                </div>

                {/* Student Metadata Card (Class & Division A/B/C prominently shown) */}
                <div className="bg-white border border-slate-300 border-l-4 border-l-[#176B87] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Student Full Name
                    </span>
                    <span className="font-extrabold text-sm text-[#125870]">{studentName}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Student Admission ID
                    </span>
                    <span className="font-mono font-bold text-[#0E2C48]">{studentId}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Class &amp; Division
                    </span>
                    <span className="font-extrabold text-[#125870]">
                      {className} — Division {division}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Roll Number
                    </span>
                    <span className="font-mono font-bold text-[#0E2C48]">Roll No. {rollNo}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Class Teacher
                    </span>
                    <span className="font-bold text-[#0E2C48]">{classTeacherName}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Parent / Guardian
                    </span>
                    <span className="font-bold text-[#0E2C48]">{guardianName}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Attendance
                    </span>
                    <span className="font-mono font-bold text-emerald-700">{attendancePercent}</span>
                  </div>
                </div>

                {/* Marks Table */}
                <div className="border border-slate-300 overflow-hidden bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#0E2C48] text-white text-[10px] uppercase tracking-wider">
                        <th className="py-2.5 px-3">Subject &amp; Remarks</th>
                        <th className="py-2.5 px-3">Teacher</th>
                        <th className="py-2.5 px-2 text-center">Max</th>
                        <th className="py-2.5 px-2 text-center">Marks</th>
                        <th className="py-2.5 px-2 text-center">%</th>
                        <th className="py-2.5 px-2 text-center">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {subjectMarks.map((row, i) => {
                        const pct = ((row.score / (row.total || 100)) * 100).toFixed(0);
                        return (
                          <tr key={row.subject} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-[#0E2C48]">{row.subject}</div>
                              <div className="text-[10px] italic text-slate-500">
                                &ldquo;{row.feedback}&rdquo;
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 font-medium">{row.teacher}</td>
                            <td className="py-2.5 px-2 text-center font-mono text-slate-500">{row.total}</td>
                            <td className="py-2.5 px-2 text-center font-mono font-extrabold text-[#0E2C48]">
                              {row.score}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold text-[#176B87]">
                              {pct}%
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              <span className="inline-block px-2 py-0.5 bg-sky-100 text-sky-800 border border-sky-200 rounded font-bold text-[11px]">
                                {row.grade}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="bg-blue-50/80 border-t-2 border-[#0E2C48] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="text-[#0E2C48]">
                      GRAND TOTAL: {totalObtained} / {totalMax}
                    </span>
                    <span className="text-[#176B87]">AGGREGATE: {aggregatePct}%</span>
                    <span className="text-[#176B87]">
                      GPA: {gpa} ({rank})
                    </span>
                    <span className="text-emerald-700">RESULT: PASSED WITH DISTINCTION</span>
                  </div>
                </div>

                {/* Class Teacher Signature, Gold Seal, Principal Signature */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-end pt-4">
                  <div className="text-center space-y-1">
                    <svg viewBox="0 0 240 60" className="w-40 h-11 mx-auto">
                      <path
                        d="M18,44 C22,12 58,10 52,42 C66,24 82,30 96,42 C110,20 128,44 142,22 C156,8 172,42 184,34 C198,24 210,36 226,28"
                        fill="none"
                        stroke="#0F2B46"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M32,50 Q125,44 220,46"
                        fill="none"
                        stroke="#0F2B46"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="border-t border-slate-500 pt-1 mx-3">
                      <p className="font-bold text-xs text-[#0E2C48]" style={{ fontFamily: 'Georgia, serif' }}>
                        {classTeacherName}
                      </p>
                      <p className="text-[10px] text-slate-600">
                        Class Teacher • {className} (Div. {division})
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 p-1 shadow-md border border-amber-700 flex items-center justify-center">
                      <div className="w-full h-full rounded-full bg-[#0E2C48] border border-amber-200 flex flex-col items-center justify-center text-center leading-none">
                        <span className="text-[6px] font-bold text-amber-200">CASPA</span>
                        <span className="text-[8px] font-black text-white my-0.5">OFFICIAL</span>
                        <span className="text-[6px] font-bold text-amber-200">SEAL</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-center space-y-1">
                    <svg viewBox="0 0 240 60" className="w-40 h-11 mx-auto">
                      <path
                        d="M22,42 C10,10 66,6 58,40 C54,54 28,50 42,34 Q68,22 82,40 M102,44 C112,8 126,14 130,40 C138,14 154,16 158,42 C170,26 182,42 194,30 C206,20 214,40 230,32"
                        fill="none"
                        stroke="#0F2B46"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M26,50 Q130,43 226,47"
                        fill="none"
                        stroke="#0F2B46"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="border-t border-slate-500 pt-1 mx-3">
                      <p className="font-bold text-xs text-[#0E2C48]" style={{ fontFamily: 'Georgia, serif' }}>
                        {principalName}
                      </p>
                      <p className="text-[10px] text-slate-600">Principal &amp; Executive Head</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
