import React, { useState } from 'react';
import {
  FileCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Send,
  X,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface StudentTeacherApprovalTrackerCardProps {
  studentName: string;
  gradeSection: string;
  gradeLabel: string;
  rollNo?: number;
}

export const StudentTeacherApprovalTrackerCard: React.FC<StudentTeacherApprovalTrackerCardProps> = ({
  studentName,
  gradeSection,
  gradeLabel,
  rollNo = 14,
}) => {
  const {
    classSections,
    studentTeacherApprovals,
    submitStudentTeacherApprovalRequest,
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [categoryBadge, setCategoryBadge] = useState('Project & Lab');
  const [description, setDescription] = useState('');
  const [attachmentOrDetail, setAttachmentOrDetail] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);

  // Dynamically resolve the Class Teacher assigned to this student's class section
  const cleanSection = (gradeSection || '9B')
    .replace(/^Grade\s*/i, '')
    .replace(/[\s-]+/g, '')
    .toLowerCase();

  const matchedSectionObj = classSections.find((cs) => {
    const csSec = cs.section.replace(/[\s-]+/g, '').toLowerCase();
    const csFull = `${cs.grade}${cs.section}`
      .replace(/^Grade\s*/i, '')
      .replace(/[\s-]+/g, '')
      .toLowerCase();
    return csSec === cleanSection || csFull === cleanSection || cleanSection.includes(csSec);
  });

  const classTeacherName = matchedSectionObj?.classTeacher || 'Mrs. Oswald';

  // Filter approval requests submitted by this student
  const myRequests = studentTeacherApprovals.filter(
    (req) => req.studentName.toLowerCase() === studentName.toLowerCase()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    submitStudentTeacherApprovalRequest({
      studentName,
      gradeSection,
      gradeLabel,
      rollNo,
      targetTeacherName: classTeacherName,
      categoryBadge,
      title: title.trim(),
      description: description.trim(),
      attachmentOrDetail: attachmentOrDetail.trim() || undefined,
      isUrgent,
    });
    setTitle('');
    setDescription('');
    setAttachmentOrDetail('');
    setIsUrgent(false);
    setIsModalOpen(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal/10 text-[#176B87] flex items-center justify-center shrink-0">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold text-[#0E2C48] text-sm">
                Class Teacher Approvals Tracker
              </h3>
              <span className="text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full">
                Live Sync with Class Teacher ({classTeacherName})
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Send project permissions, club proposals, or academic requests directly to your Class Teacher ({classTeacherName} • {gradeLabel}).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="px-3.5 py-2 bg-[#176B87] hover:bg-[#125870] text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition shadow-xs shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Send Request to Class Teacher</span>
        </button>
      </div>

      {/* List of student's requests and Class Teacher decision status */}
      <div className="space-y-3">
        {myRequests.map((item) => {
          const isApproved = item.status === 'APPROVED';
          const isRejected = item.status === 'REJECTED';
          const isChanges = item.status === 'CHANGES_REQUESTED';
          const isPending = item.status === 'PENDING';

          return (
            <div
              key={item.id}
              className={`p-4 rounded-xl border transition space-y-2.5 ${
                isApproved
                  ? 'bg-emerald-50/40 border-emerald-200'
                  : isChanges
                  ? 'bg-amber-50/50 border-amber-300'
                  : isRejected
                  ? 'bg-rose-50/40 border-rose-200'
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {item.categoryBadge}
                  </span>
                  <span className="inline-flex items-center space-x-1 text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded">
                    <UserCheck className="w-3 h-3" />
                    <span>To: {item.targetTeacherName} ({item.gradeLabel})</span>
                  </span>
                  {item.attachmentOrDetail && (
                    <span className="text-[11px] font-bold text-[#0E2C48] bg-white px-2 py-0.5 rounded border border-slate-200">
                      {item.attachmentOrDetail}
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    {item.submittedAt}
                  </span>
                </div>

                {isPending && (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                    <Clock className="w-3 h-3" />
                    <span>PENDING CLASS TEACHER APPROVAL</span>
                  </span>
                )}
                {isApproved && (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>APPROVED BY CLASS TEACHER</span>
                  </span>
                )}
                {isChanges && (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-amber-200 text-amber-900">
                    <AlertTriangle className="w-3 h-3 text-amber-700" />
                    <span>CHANGES REQUESTED BY TEACHER</span>
                  </span>
                )}
                {isRejected && (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800">
                    <XCircle className="w-3 h-3 text-rose-600" />
                    <span>REJECTED BY CLASS TEACHER</span>
                  </span>
                )}
              </div>

              <div>
                <h4 className="font-bold text-xs sm:text-sm text-[#0E2C48]">{item.title}</h4>
                <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
              </div>

              {/* Class Teacher Decision Note / Feedback */}
              {!isPending && (
                <div
                  className={`p-2.5 rounded-lg border text-xs flex items-start space-x-2 ${
                    isApproved
                      ? 'bg-emerald-100/60 border-emerald-200 text-emerald-900'
                      : isChanges
                      ? 'bg-amber-100/70 border-amber-300 text-amber-950'
                      : 'bg-rose-100/60 border-rose-200 text-rose-900'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-[11px] uppercase tracking-wider">
                      Class Teacher Remark ({item.targetTeacherName}) {item.updatedAt ? `• ${item.updatedAt}` : ''}:
                    </div>
                    <p className="text-xs font-medium">
                      {item.teacherNote ||
                        (isApproved
                          ? `Approved by Class Teacher ${item.targetTeacherName}.`
                          : isChanges
                          ? 'Please revise details and resubmit to your Class Teacher.'
                          : `Request declined by Class Teacher ${item.targetTeacherName}.`)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {myRequests.length === 0 && (
          <div className="text-center py-5 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No class approval requests submitted yet. Click &ldquo;Send Request to Class Teacher&rdquo; above to notify {classTeacherName}.
          </div>
        )}
      </div>

      {/* Submit Request Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#176B87] tracking-wider">
                  Class Teacher Approval Workflow
                </span>
                <h3 className="font-extrabold text-[#0E2C48] text-sm">
                  Submit Request for Class Teacher Approval
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <UserCheck className="w-4 h-4 text-[#176B87] shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-sky-700 block">
                    Assigned Class Teacher
                  </span>
                  <span className="font-extrabold text-[#0E2C48] text-xs">
                    {classTeacherName} • {gradeLabel}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#176B87] border border-sky-200">
                Class Route
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Request Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Science Club Lab Access / Project Extension / Duty Pass"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#176B87]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={categoryBadge}
                    onChange={(e) => setCategoryBadge(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#176B87]"
                  >
                    <option value="Project & Lab">Project &amp; Lab</option>
                    <option value="Club & Activity">Club &amp; Activity</option>
                    <option value="Leave & Duty">Special Leave / Duty</option>
                    <option value="Exam / Academic">Exam / Academic</option>
                    <option value="Event Permission">Event Permission</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Reference / Detail (Optional)
                  </label>
                  <input
                    type="text"
                    value={attachmentOrDetail}
                    onChange={(e) => setAttachmentOrDetail(e.target.value)}
                    placeholder="e.g. Lab 204 / Oct 18"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#176B87]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Request Details for {classTeacherName}
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={`Explain your request so your Class Teacher (${classTeacherName}) can review and approve...`}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#176B87]"
                />
              </div>

              <label className="flex items-center space-x-2 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="rounded border-slate-300 text-[#176B87] focus:ring-[#176B87]"
                />
                <span className="font-semibold text-rose-700">
                  Mark as Urgent for Class Teacher Review
                </span>
              </label>

              <div className="flex space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-[#176B87] hover:bg-[#125870] text-white font-bold flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit to Class Teacher</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
