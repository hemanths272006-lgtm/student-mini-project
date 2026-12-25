import React, { useState, useEffect } from 'react';
import {
  StudentPortalService, StudentService, UploadService, DEFAULT_VTU_SUBJECTS, resolveFileUrl
} from '../../services/api';
import {
  FileText, Calendar, UploadCloud, CheckCircle2, AlertCircle, BookOpen, Eye, Send, X
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

export const StudentAssignments = () => {
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [subjectId, setSubjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  const [activeAssignment, setActiveAssignment] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileType, setFileType] = useState('pdf');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [subjectId]);

  const loadAssignments = async () => {
    try {
      setLoading(true);
      const params = subjectId ? { subject_id: Number(subjectId) } : {};
      const res = await StudentPortalService.getAssignments(params);
      setAssignments(res?.assignments || []);
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to load assignments.' });
    } finally {
      setLoading(false);
    }
  };

  const openSubmitModal = (a) => {
    setActiveAssignment(a);
    setSubmissionText(a.submission?.submission_text || '');
    setFileUrl(a.submission?.file_url || '');
    setFileType(a.submission?.file_type || 'pdf');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploading(true);
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const res = await UploadService.uploadFile(file, 'assignments');
      setFileUrl(res.url);
      setFileType(isPdf ? 'pdf' : 'image');
      setMessage({ type: 'success', text: `Uploaded '${file.name}'.` });
    } catch (err) {
      setMessage({ type: 'error', text: 'File upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeAssignment) return;
    if (!submissionText.trim() && !fileUrl.trim()) {
      setMessage({ type: 'error', text: 'Enter answer text or upload a PDF/image before submitting.' });
      return;
    }
    try {
      setSubmitting(true);
      await StudentPortalService.submitAssignment(activeAssignment.id, {
        submission_text: submissionText.trim() || null,
        file_url: fileUrl.trim() || null,
        file_type: fileUrl ? fileType : null,
      });
      setActiveAssignment(null);
      setMessage({ type: 'success', text: 'Assignment submitted successfully!' });
      await loadAssignments();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to submit assignment.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Category-Wise Assignments</h2>
            <p className="text-sm text-slate-500">
              Assignments matched to your per-subject learner category — submit text answers or PDF/image before due date
            </p>
          </div>
        </div>

        <div className="w-full lg:w-72">
          <CustomSelect
            value={subjectId}
            onChange={setSubjectId}
            icon={BookOpen}
            clearable
            placeholder="All Subjects"
            options={[
              { value: '', label: 'All Enrolled Subjects' },
              ...subjects.map((s) => ({
                value: String(s.id),
                label: s.name,
                badge: s.code,
              })),
            ]}
          />
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {message.text}
          </span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-white/95 rounded-2xl border border-pink-100 p-12 text-center text-slate-400">
          No assignments available for your subject categories right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assignments.map((a) => {
            const sub = a.submission;
            const isGraded = sub?.status === 'Graded';
            return (
              <div
                key={a.id}
                className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {a.subject_code || 'VTU'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-pink-50 text-rose-700 border border-pink-200 text-[10px] font-bold">
                      {a.learner_category}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
                  <p className="text-xs font-semibold text-rose-600">{a.subject_name}</p>
                  <p className="text-xs text-slate-600 whitespace-pre-line bg-pink-50/40 p-3 rounded-xl border border-pink-100">
                    {a.questions}
                  </p>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className={`flex items-center gap-1 ${a.is_past_due && !sub ? 'text-rose-600 font-bold' : ''}`}>
                      <Calendar className="w-3.5 h-3.5 text-pink-500" />
                      Due: {a.due_date ? new Date(a.due_date).toLocaleDateString() : '—'}
                      {a.is_past_due ? ' (Closed)' : ''}
                    </span>
                    <span className="font-bold text-slate-700">{a.max_marks} Marks</span>
                  </div>

                  {sub && (
                    <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold text-emerald-800">
                        <span>Status: {sub.status}</span>
                        {isGraded && sub.marks !== null && (
                          <span>
                            Score: {sub.marks}/{a.max_marks}
                          </span>
                        )}
                      </div>
                      {sub.remarks && (
                        <p className="text-slate-700">
                          <b>Remarks:</b> {sub.remarks}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-pink-50 flex items-center gap-2">
                  {sub?.file_url && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewItem({
                          title: a.title,
                          subtitle: `Submitted attachment (${sub.file_type || 'file'})`,
                          fileUrl: resolveFileUrl(sub.file_url),
                          fileType: sub.file_type,
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      File
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={a.is_past_due || isGraded}
                    onClick={() => openSubmitModal(a)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isGraded
                      ? 'Graded'
                      : a.is_past_due
                      ? 'Deadline Passed'
                      : sub
                      ? 'Update Submission'
                      : 'Submit Work'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeAssignment && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveAssignment(null)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{activeAssignment.title}</h3>
                <p className="text-xs text-slate-500">
                  {activeAssignment.subject_code} • Max Marks: {activeAssignment.max_marks}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveAssignment(null)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Text Answer (Optional if uploading PDF/Image)
                </label>
                <textarea
                  rows={4}
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  placeholder="Write your assignment response here..."
                  className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-pink-50/50 border border-pink-200/80 space-y-2">
                <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white border border-dashed border-pink-300 cursor-pointer hover:bg-pink-50 text-xs font-semibold text-slate-700">
                  <UploadCloud className="w-4 h-4 text-pink-500" />
                  <span>{uploading ? 'Uploading...' : 'Attach PDF or Image (Optional if text provided)'}</span>
                  <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                </label>
                {fileUrl && (
                  <p className="text-[11px] text-emerald-700 font-semibold truncate">Attached: {fileUrl}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveAssignment(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || submitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PdfPreviewModal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title}
        subtitle={previewItem?.subtitle}
        fileUrl={previewItem?.fileUrl}
        fileType={previewItem?.fileType}
      />
    </div>
  );
};
export default StudentAssignments;
