import React, { useState, useEffect } from 'react';
import { LecturerService, resolveFileUrl } from '../../services/api';
import {
  FileCheck2, CheckCircle2, XCircle, RotateCcw, Clock, Eye, AlertCircle, FileText, User, Calendar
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
      setProofs(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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
    (p.file_type || '').toLowerCase() === 'pdf' ||
    (p.file_url || '').toLowerCase().includes('.pdf');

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
              Preview uploaded student notes &amp; PDFs side-by-side, approve submissions, or reject with remarks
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {proofs.map((p) => {
            const pdfMode = isPdfProof(p);
            const fileHref = resolveFileUrl(p.file_url);
            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Row: Subject & Status */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {p.subject_code || 'VTU'}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass(p.status)}`}>
                      {p.status}
                    </span>
                  </div>

                  {/* Student & Date Meta */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1" title={p.title}>
                      {p.title}
                    </h3>
                    <p className="text-xs text-rose-600 font-semibold truncate">{p.subject_name}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1.5">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <User className="w-3.5 h-3.5 text-pink-500" />
                        {p.student_name} ({p.usn}) • Sec {p.section}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-pink-400" />
                        {p.submitted_at}
                      </span>
                    </div>
                  </div>

                  {/* Clickable Visual File Preview Thumbnail */}
                  <button
                    type="button"
                    onClick={() => openProofPreview(p)}
                    className="group relative w-full h-40 rounded-xl overflow-hidden border border-pink-200 bg-gradient-to-br from-pink-50 to-rose-50/70 text-left focus:outline-none focus:ring-2 focus:ring-pink-400"
                    title="Click to open full preview modal"
                  >
                    {!pdfMode && fileHref ? (
                      <img
                        src={fileHref}
                        alt={p.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                        <div className="w-11 h-11 rounded-xl bg-white border border-pink-200 flex items-center justify-center text-rose-600 shadow-xs mb-2">
                          <FileText className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-slate-800 line-clamp-1">{p.title}</span>
                        <span className="text-[11px] text-rose-600 font-medium mt-0.5">
                          PDF Document • Click to inspect
                        </span>
                      </div>
                    )}
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-semibold backdrop-blur-xs">
                      <Eye className="w-3 h-3" />
                      Preview
                    </span>
                  </button>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-pink-400" />
                      {p.study_duration_minutes} mins studied
                    </span>
                    <span className="line-clamp-1 max-w-[160px]" title={p.description}>
                      {p.description}
                    </span>
                  </div>
                </div>

                {/* Remarks + Verification Actions */}
                <div className="space-y-2.5 pt-2 border-t border-pink-50">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Remarks (Required to Reject)
                    </label>
                    <input
                      type="text"
                      value={feedbackMap[p.id] ?? (p.feedback || '')}
                      onChange={(e) => setFeedbackMap({ ...feedbackMap, [p.id]: e.target.value })}
                      placeholder="Enter feedback or rejection reason..."
                      className="w-full px-3 py-2 text-xs border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={actionLoading === p.id}
                      onClick={() => handleVerify(p, 'Verified')}
                      className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading === p.id}
                      onClick={() => handleVerify(p, 'Resubmission Required')}
                      className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Resubmit</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading === p.id}
                      onClick={() => handleVerify(p, 'Rejected')}
                      className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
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
