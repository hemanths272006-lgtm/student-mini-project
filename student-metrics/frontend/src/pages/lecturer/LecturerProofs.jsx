import React, { useState, useEffect, useMemo } from 'react';
import { LecturerService, resolveFileUrl } from '../../services/api';
import {
  FileCheck2, CheckCircle2, XCircle, RotateCcw, Clock, Eye, AlertCircle, FileText, User, Calendar, Maximize2
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

const STATUS_FILTERS = [
  { value: 'All', label: 'All Proof Submissions' },
  { value: 'Pending', label: 'Pending Review' },
  { value: 'Verified', label: 'Verified / Approved' },
  { value: 'Rejected', label: 'Rejected / Resubmission' },
];

export const LecturerProofs = () => {
  const [proofs, setProofs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedbackMap, setFeedbackMap] = useState({});
  const [actionLoading, setActionLoading] = useState(null);
  const [message, setMessage] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);

  useEffect(() => {
    loadProofs();
  }, [statusFilter]);

  const loadProofs = async () => {
    try {
      setLoading(true);
      const data = await LecturerService.getProofs({ status_filter: statusFilter });
      const list = Array.isArray(data) ? data : [];
      setProofs(list);
      setSelectedId((prev) => {
        if (prev && list.some((item) => item.id === prev)) return prev;
        return list.length > 0 ? list[0].id : null;
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectedProof = useMemo(
    () => proofs.find((p) => p.id === selectedId) || proofs[0] || null,
    [proofs, selectedId]
  );

  const handleVerify = async (proof, targetStatus) => {
    const feedback = (feedbackMap[proof.id] ?? proof.feedback ?? '').trim();
    if ((targetStatus === 'Rejected' || targetStatus === 'Resubmission Required') && !feedback) {
      setMessage({
        type: 'error',
        text: `Remarks are required when marking "${proof.title}" as ${targetStatus}.`,
      });
      return;
    }

    try {
      setActionLoading(proof.id);
      setMessage(null);
      await LecturerService.verifyProof(proof.id, {
        status: targetStatus,
        feedback: feedback || (targetStatus === 'Verified' ? 'Verified and approved by faculty.' : ''),
      });
      setMessage({
        type: 'success',
        text: `Proof "${proof.title}" marked as ${targetStatus}.`,
      });
      await loadProofs();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update proof verification status.',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const openProofPreview = (p) => {
    setPreviewItem({
      title: p.title,
      subtitle: `${p.student_name} (${p.usn}) • ${p.subject_code || ''} ${p.subject_name}`,
      fileUrl: resolveFileUrl(p.file_url),
      fileType: p.file_type,
    });
  };

  const isPdfProof = (p) =>
    (p?.file_type || '').toLowerCase() === 'pdf' ||
    (p?.file_url || '').toLowerCase().includes('.pdf');

  const badgeClass = (status) => {
    if (status === 'Verified' || status === 'Approved') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Pending') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <FileCheck2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Study Proof Verification Desk</h2>
            <p className="text-sm text-slate-500">
              Select a student submission on the left to inspect the proof and approve, request resubmit, or reject on the right
            </p>
          </div>
        </div>

        <div className="w-full sm:w-56">
          <CustomSelect value={statusFilter} onChange={setStatusFilter} options={STATUS_FILTERS} />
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
      ) : proofs.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-pink-100 text-slate-400">
          No study proofs found under this status filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDE ONLY: Stacked Submission Queue */}
          <div className="lg:col-span-5 space-y-3">
            {proofs.map((p) => {
              const isSelected = selectedProof && selectedProof.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all flex flex-col gap-2 ${
                    isSelected
                      ? 'bg-gradient-to-br from-white to-pink-50 border-pink-400 ring-2 ring-pink-300/60 shadow-md'
                      : 'bg-white border-pink-100 hover:border-pink-300 hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {p.subject_code || 'VTU'}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass(p.status)}`}>
                      {p.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{p.title}</h3>
                    <p className="text-xs font-semibold text-rose-600 truncate">{p.subject_name}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pt-1 border-t border-pink-50">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <User className="w-3.5 h-3.5 text-pink-500" />
                      {p.student_name} ({p.usn}) • Sec {p.section}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Calendar className="w-3 h-3 text-pink-400" />
                      {p.submitted_at}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT SIDE: See Uploaded Proof + Agree / Resubmit / Reject */}
          {selectedProof && (
            <div className="lg:col-span-7 bg-white rounded-3xl border border-pink-100 p-6 shadow-sm lg:sticky lg:top-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-pink-100 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold">
                      {selectedProof.subject_code || 'VTU'}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeClass(selectedProof.status)}`}>
                      {selectedProof.status}
                    </span>
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-pink-400" />
                      {selectedProof.study_duration_minutes} mins studied
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{selectedProof.title}</h3>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-rose-600">{selectedProof.subject_name}</span> • Submitted by{' '}
                    <span className="font-semibold text-slate-800">
                      {selectedProof.student_name} ({selectedProof.usn})
                    </span>{' '}
                    (Sec {selectedProof.section}) on {selectedProof.submitted_at}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openProofPreview(selectedProof)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold shrink-0"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Full Preview
                </button>
              </div>

              {/* Inline Visual Proof Viewer ("See") */}
              {(() => {
                const pdfMode = isPdfProof(selectedProof);
                const fileHref = resolveFileUrl(selectedProof.file_url);
                if (!fileHref) {
                  return (
                    <div className="h-64 rounded-2xl border border-pink-100 bg-pink-50/40 flex flex-col items-center justify-center text-slate-400 text-sm">
                      <FileText className="w-8 h-8 mb-2 text-pink-300" />
                      No preview attachment found for this submission.
                    </div>
                  );
                }
                return (
                  <div
                    onClick={() => openProofPreview(selectedProof)}
                    className="group relative rounded-2xl overflow-hidden border border-pink-200 bg-slate-50 cursor-pointer"
                    title="Click to open full-screen PDF/Image preview modal"
                  >
                    {!pdfMode ? (
                      <img
                        src={fileHref}
                        alt={selectedProof.title}
                        className="w-full h-72 sm:h-80 object-contain bg-white"
                      />
                    ) : (
                      <iframe
                        src={fileHref}
                        title={selectedProof.title}
                        className="w-full h-80 sm:h-96 border-0 bg-white"
                      />
                    )}
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 text-white text-xs font-semibold shadow-sm">
                      <Eye className="w-3.5 h-3.5" />
                      Expand Preview
                    </span>
                  </div>
                );
              })()}

              {selectedProof.description && (
                <div className="p-3.5 rounded-2xl bg-pink-50/40 border border-pink-100 text-xs text-slate-700 leading-relaxed">
                  <span className="font-bold text-slate-800 block mb-0.5">Student Notes / Description:</span>
                  {selectedProof.description}
                </div>
              )}

              {/* Remarks + Approve / Resubmit / Reject */}
              <div className="space-y-3 pt-2 border-t border-pink-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Verification Remarks (Required to Reject or Request Resubmit)
                  </label>
                  <input
                    type="text"
                    value={feedbackMap[selectedProof.id] ?? (selectedProof.feedback || '')}
                    onChange={(e) =>
                      setFeedbackMap({ ...feedbackMap, [selectedProof.id]: e.target.value })
                    }
                    placeholder="Enter approval remarks, feedback, or rejection reason..."
                    className="w-full px-3.5 py-2.5 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={actionLoading === selectedProof.id}
                    onClick={() => handleVerify(selectedProof, 'Verified')}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve (Agree)</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading === selectedProof.id}
                    onClick={() => handleVerify(selectedProof, 'Resubmission Required')}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Resubmit</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading === selectedProof.id}
                    onClick={() => handleVerify(selectedProof, 'Rejected')}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            </div>
          )}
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
export default LecturerProofs;
