import React from 'react';
import { Download, ShieldCheck, X } from 'lucide-react';
import { CaspaLogo } from '../CaspaLogo';
import { CertificateDownloadParams } from '../../utils/downloadHelper';

interface CertificatePreviewModalProps {
  certificate: CertificateDownloadParams | null;
  onClose: () => void;
  onDownload: (cert: CertificateDownloadParams) => void;
}

export const CertificatePreviewModal: React.FC<CertificatePreviewModalProps> = ({
  certificate,
  onClose,
  onDownload,
}) => {
  if (!certificate) return null;

  const {
    title,
    subtitle,
    category,
    ranking,
    awardYear,
    studentName = 'Elena Vance',
    studentId = 'CASPA-2026-0891',
    grade = 'Grade 9B',
    rollNo,
    certificateId = 'CASPA-HON-2025-1041',
    issuedDate = 'Session ' + awardYear,
    schoolName = 'CASPA INTERNATIONAL ACADEMY',
    principalName = 'Dr. Mehta',
    principalTitle = 'Principal & Executive Head',
    teacherName = 'Mrs. Eleanor Oswald',
    teacherTitle = 'Class Teacher & Faculty Mentor',
  } = certificate;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 my-auto">
        {/* Modal Top Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-extrabold text-sm text-[#0E2C48]">
                Official School Certificate Preview
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">
                Certificate ID: {certificateId} • Student ID: {studentId}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => onDownload(certificate)}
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

        {/* Certificate Sheet */}
        <div className="p-4 sm:p-6 bg-slate-200/60">
          <div
            className="relative bg-[#FCF9F0] p-3 sm:p-4 shadow-xl border-[6px] border-[#0E2C48] mx-auto"
            style={{
              backgroundImage:
                'radial-gradient(circle at center, #FFFFFF 0%, #FCF9F0 65%, #F3EBD8 100%)',
            }}
          >
            {/* Middle Gold & Inner Teal Borders */}
            <div className="border-[3px] border-[#C89E2B] p-1.5">
              <div className="border border-[#176B87]/60 px-4 py-5 sm:px-8 sm:py-7 relative overflow-hidden">
                {/* Decorative Corner Brackets */}
                <div className="w-5 h-5 border-t-[3px] border-l-[3px] border-[#C89E2B] absolute top-2 left-2" />
                <div className="w-5 h-5 border-t-[3px] border-r-[3px] border-[#C89E2B] absolute top-2 right-2" />
                <div className="w-5 h-5 border-b-[3px] border-l-[3px] border-[#C89E2B] absolute bottom-2 left-2" />
                <div className="w-5 h-5 border-b-[3px] border-r-[3px] border-[#C89E2B] absolute bottom-2 right-2" />

                {/* Top ID Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 text-[10px]">
                  <div className="bg-slate-50/90 border border-slate-300 px-3 py-1.5 rounded">
                    <span className="text-slate-500 font-bold uppercase block tracking-wider text-[9px]">
                      Official Certificate ID
                    </span>
                    <span className="font-mono font-extrabold text-[#0E2C48] text-xs">
                      {certificateId}
                    </span>
                  </div>
                  <div className="bg-slate-50/90 border border-slate-300 px-3 py-1.5 rounded sm:text-right">
                    <span className="text-slate-500 font-bold uppercase block tracking-wider text-[9px]">
                      Issued: {issuedDate}
                    </span>
                    <span className="font-mono font-extrabold text-[#0E2C48] text-xs">
                      Student ID: {studentId}
                    </span>
                  </div>
                </div>

                {/* School Logo & School Name Above */}
                <div className="text-center space-y-1.5">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border-2 border-[#C89E2B] shadow-sm mx-auto flex items-center justify-center p-1.5 overflow-hidden">
                    <CaspaLogo size="sm" className="w-full h-full" />
                  </div>
                  <h2
                    className="text-lg sm:text-2xl font-black tracking-wider text-[#0E2C48]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    {schoolName}
                  </h2>
                  <p className="text-[10px] sm:text-[11px] font-semibold tracking-widest text-slate-500 uppercase">
                    CASPA Central Campus (Main) • Affiliated to Central Academic &amp; Honors Board • Est. 1998
                  </p>
                  <div className="w-64 h-0.5 bg-[#C89E2B] mx-auto mt-2 relative">
                    <span className="w-2.5 h-2.5 bg-[#0E2C48] rotate-45 block absolute left-1/2 -top-1 -translate-x-1/2 border border-[#C89E2B]" />
                  </div>
                </div>

                {/* Certificate Heading */}
                <div className="text-center mt-5 space-y-2">
                  <h1
                    className="text-2xl sm:text-3xl font-black text-[#0E2C48] tracking-wide"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    CERTIFICATE OF ACHIEVEMENT
                  </h1>
                  <div className="inline-block px-4 py-1 bg-[#0E2C48] border border-[#C89E2B] text-[#FCE8A6] text-[10px] font-extrabold uppercase tracking-widest">
                    ★ {category} Honors &amp; Merit Distinction ★
                  </div>
                </div>

                {/* Recipient & Citation */}
                <div className="text-center mt-5 space-y-2">
                  <p className="text-xs sm:text-sm italic text-slate-600" style={{ fontFamily: 'Georgia, serif' }}>
                    This is to proudly certify that
                  </p>
                  <p
                    className="text-2xl sm:text-4xl font-black italic text-[#125870] tracking-tight"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    {studentName}
                  </p>
                  <div className="w-72 h-[2px] bg-[#C89E2B] mx-auto" />
                  <p className="text-[11px] sm:text-xs font-bold text-slate-700 pt-1">
                    Student ID: <span className="font-mono">{studentId}</span> • Class / Grade:{' '}
                    <span>{grade}</span>
                    {rollNo ? ` • Roll No.: ${rollNo}` : ''}
                  </p>
                  <p className="text-xs text-slate-600 pt-1" style={{ fontFamily: 'Georgia, serif' }}>
                    has been conferred this honor in recognition of exemplary dedication and distinction in
                  </p>

                  <div className="max-w-2xl mx-auto mt-2 p-4 bg-slate-50/90 border border-slate-300 border-x-4 border-x-[#C89E2B]">
                    <h4
                      className="text-base sm:text-xl font-extrabold text-[#0E2C48]"
                      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                    >
                      {title}
                    </h4>
                    <p className="text-xs text-slate-600 mt-1" style={{ fontFamily: 'Georgia, serif' }}>
                      {subtitle}
                    </p>
                    <p className="text-[11px] font-extrabold text-[#176B87] mt-2">
                      Standing / Distinction: {ranking} &nbsp;|&nbsp; Academic Session: {awardYear}
                    </p>
                  </div>
                </div>

                {/* Bottom Signatures & Gold Seal Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-end mt-8 pt-2">
                  {/* Particular Teacher Name & Handwritten Signature */}
                  <div className="text-center space-y-1">
                    <svg viewBox="0 0 240 60" className="w-44 h-12 mx-auto">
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
                    <div className="border-t border-slate-500 pt-1.5 mx-4">
                      <p
                        className="font-bold text-xs sm:text-sm text-[#0E2C48]"
                        style={{ fontFamily: 'Georgia, serif' }}
                      >
                        {teacherName}
                      </p>
                      <p className="text-[10px] text-slate-600 font-medium">{teacherTitle}</p>
                      <p className="text-[9px] text-[#176B87] font-bold uppercase tracking-wider mt-0.5">
                        Verified Teacher Signatory
                      </p>
                    </div>
                  </div>

                  {/* Center Gold Seal */}
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 p-1.5 shadow-md border-2 border-amber-700 flex items-center justify-center">
                      <div className="w-full h-full rounded-full bg-[#0E2C48] border-2 border-amber-200 flex flex-col items-center justify-center text-center leading-tight">
                        <span className="text-[7px] font-bold text-amber-200 tracking-widest">
                          CASPA ACADEMY
                        </span>
                        <span className="text-[9px] font-black text-white tracking-wider">
                          OFFICIAL SEAL
                        </span>
                        <span className="text-[7px] font-bold text-amber-200">★ EST. 1998 ★</span>
                      </div>
                    </div>
                  </div>

                  {/* Principal Dr. Mehta Name & Handwritten Signature */}
                  <div className="text-center space-y-1">
                    <svg viewBox="0 0 240 60" className="w-44 h-12 mx-auto">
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
                    <div className="border-t border-slate-500 pt-1.5 mx-4">
                      <p
                        className="font-bold text-xs sm:text-sm text-[#0E2C48]"
                        style={{ fontFamily: 'Georgia, serif' }}
                      >
                        {principalName}
                      </p>
                      <p className="text-[10px] text-slate-600 font-medium">{principalTitle}</p>
                      <p className="text-[9px] text-[#176B87] font-bold uppercase tracking-wider mt-0.5">
                        Head of Institution
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Footer */}
                <div className="text-center mt-5 pt-2 border-t border-slate-200/70">
                  <p className="text-[9px] font-mono text-slate-500">
                    CREDENTIAL ID: {certificateId} • STUDENT ID: {studentId} • AUTHENTICATED BY CASPA HONORS REGISTRY
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
