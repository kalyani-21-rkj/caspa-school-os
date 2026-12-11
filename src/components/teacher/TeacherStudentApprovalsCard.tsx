import React, { useState } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  UserCheck,
  MessageSquare,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StudentTeacherApprovalRequest } from '../../types';

const normalizeTokens = (name?: string): string[] => {
  if (!name) return [];
  return name
    .toLowerCase()
    .replace(/\b(mr|mrs|ms|miss|dr|prof)\.?/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);
};

const namesMatch = (a?: string, b?: string): boolean => {
  if (!a || !b) return false;
  const la = a.trim().toLowerCase();
  const lb = b.trim().toLowerCase();
  if (la === lb) return true;
  const tokensA = normalizeTokens(a);
  const tokensB = normalizeTokens(b);
  if (tokensA.length === 0 || tokensB.length === 0) return false;
  const lastA = tokensA[tokensA.length - 1];
  const lastB = tokensB[tokensB.length - 1];
  return lastA === lastB && tokensA.some((t) => tokensB.includes(t));
};

export const TeacherStudentApprovalsCard: React.FC = () => {
  const {
    currentUser,
    classSections,
    studentTeacherApprovals,
    reviewStudentTeacherApproval,
  } = useApp();

  const [viewMode, setViewMode] = useState<'MY_CLASS' | 'ALL'>('MY_CLASS');
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const teacherName = currentUser?.fullName || 'Mrs. Oswald';

  // Find sections where this teacher is the assigned Class Teacher
  const myAssignedSections = classSections
    .filter((cs) => namesMatch(cs.classTeacher, teacherName))
    .map((cs) => cs.section.replace(/[\s-]+/g, '').toLowerCase());

  const isForMyClass = (req: StudentTeacherApprovalRequest): boolean => {
    if (namesMatch(req.targetTeacherName, teacherName)) return true;
    const reqSec = req.gradeSection.replace(/^Grade\s*/i, '').replace(/[\s-]+/g, '').toLowerCase();
    return myAssignedSections.some((sec) => sec === reqSec || reqSec.includes(sec));
  };

  const myClassRequests = studentTeacherApprovals.filter(isForMyClass);
  const displayedRequests = viewMode === 'MY_CLASS' ? myClassRequests : studentTeacherApprovals;
  const pendingMyClassCount = myClassRequests.filter((r) => r.status === 'PENDING').length;

  const myAssignedLabels = classSections
    .filter((cs) => namesMatch(cs.classTeacher, teacherName))
    .map((cs) => `${cs.grade} (${cs.section})`);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-start space-x-3">
          <div className="w-9 h-9 rounded-xl bg-teal/10 text-[#176B87] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[#0E2C48]">
                Student Class Approval Requests
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                {pendingMyClassCount} Pending for Your Class
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                Class Teacher: {teacherName}
                {myAssignedLabels.length > 0 ? ` (${myAssignedLabels.join(', ')})` : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Student requests submitted from your class&apos;s Student Dashboard arrive directly here for your review.
            </p>
          </div>
        </div>

        <div className="bg-slate-100 p-1 rounded-xl flex items-center text-[11px] font-bold shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('MY_CLASS')}
            className={`px-3 py-1 rounded-lg transition cursor-pointer ${
              viewMode === 'MY_CLASS' ? 'bg-white text-[#0E2C48] shadow-2xs' : 'text-slate-600'
            }`}
          >
            My Class ({myClassRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('ALL')}
            className={`px-3 py-1 rounded-lg transition cursor-pointer ${
              viewMode === 'ALL' ? 'bg-white text-[#0E2C48] shadow-2xs' : 'text-slate-600'
            }`}
          >
            All Classes ({studentTeacherApprovals.length})
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {displayedRequests.map((req) => {
          const isApproved = req.status === 'APPROVED';
          const isChanges = req.status === 'CHANGES_REQUESTED';
          const isRejected = req.status === 'REJECTED';
          const isPending = req.status === 'PENDING';
          const draftNote = notesById[req.id] ?? '';

          return (
            <div
              key={req.id}
              className={`p-4 rounded-xl border text-xs space-y-3 transition ${
                isApproved
                  ? 'bg-emerald-50/40 border-emerald-200'
                  : isChanges
                  ? 'bg-amber-50/50 border-amber-300'
                  : isRejected
                  ? 'bg-rose-50/40 border-rose-200'
                  : 'bg-slate-50/80 border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-[#0E2C48] text-sm">
                    {req.studentName}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 text-[10px] font-bold">
                    {req.gradeLabel}{req.rollNo ? ` • Roll #${req.rollNo}` : ''}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-bold inline-flex items-center space-x-1">
                    <UserCheck className="w-3 h-3" />
                    <span>Class Teacher: {req.targetTeacherName}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                    {req.categoryBadge}
                  </span>
                  {req.isUrgent && (
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-extrabold">
                      URGENT
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">{req.submittedAt}</span>
                </div>

                <span
                  className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 self-start sm:self-auto ${
                    isApproved
                      ? 'bg-emerald-100 text-emerald-800'
                      : isChanges
                      ? 'bg-amber-200 text-amber-900'
                      : isRejected
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isPending && <Clock className="w-3 h-3" />}
                  {isApproved && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                  {isChanges && <AlertTriangle className="w-3 h-3 text-amber-700" />}
                  {isRejected && <XCircle className="w-3 h-3 text-rose-600" />}
                  <span>{req.status.replace('_', ' ')}</span>
                </span>
              </div>

              <div>
                <h3 className="font-bold text-sm text-[#0E2C48]">{req.title}</h3>
                <p className="text-slate-600 mt-0.5">{req.description}</p>
                {req.attachmentOrDetail && (
                  <p className="text-[11px] font-semibold text-[#176B87] mt-1">
                    Reference: {req.attachmentOrDetail}
                  </p>
                )}
              </div>

              {req.teacherNote && !isPending && (
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-start space-x-2 text-slate-700">
                  <MessageSquare className="w-3.5 h-3.5 text-[#176B87] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[10px] uppercase text-slate-500 block">
                      Decision Remark {req.updatedAt ? `(${req.updatedAt})` : ''}
                    </span>
                    <span className="font-medium">{req.teacherNote}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-200/70">
                <input
                  type="text"
                  value={draftNote}
                  onChange={(e) =>
                    setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                  }
                  placeholder="Optional remark for student (syncs live to Student Dashboard)..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-[#176B87]"
                />
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      reviewStudentTeacherApproval(req.id, 'APPROVED', draftNote);
                      setNotesById((prev) => ({ ...prev, [req.id]: '' }));
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center space-x-1 transition cursor-pointer ${
                      isApproved
                        ? 'bg-emerald-700 text-white ring-2 ring-emerald-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isApproved ? 'Approved ✓' : 'Approve'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      reviewStudentTeacherApproval(req.id, 'CHANGES_REQUESTED', draftNote);
                      setNotesById((prev) => ({ ...prev, [req.id]: '' }));
                    }}
                    className="px-3 py-1.5 rounded-lg font-bold text-xs flex items-center space-x-1 bg-amber-500 hover:bg-amber-600 text-white transition cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Changes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      reviewStudentTeacherApproval(req.id, 'REJECTED', draftNote);
                      setNotesById((prev) => ({ ...prev, [req.id]: '' }));
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center space-x-1 transition cursor-pointer ${
                      isRejected
                        ? 'bg-rose-700 text-white ring-2 ring-rose-300'
                        : 'bg-rose-600 hover:bg-rose-700 text-white'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{isRejected ? 'Rejected ✕' : 'Reject'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {displayedRequests.length === 0 && (
          <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No student approval requests found for {viewMode === 'MY_CLASS' ? `your class (${teacherName})` : 'any class'}.
          </div>
        )}
      </div>
    </div>
  );
};
