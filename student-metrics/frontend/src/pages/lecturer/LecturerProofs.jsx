import React, { useState, useEffect } from 'react';
import { LecturerService, resolveFileUrl } from '../../services/api';
import {
  FileCheck2, CheckCircle2, XCircle, RotateCcw, Clock, Eye, AlertCircle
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
    const feedback = (feedbackMap[proof.id] || '').trim();
    if ((targetStatus === 'Rejected' || targetStatus === 'Resubmission Required') && !feedback) {
      setMessage({
        type: 'error',
        text: `Please enter a rejection/resubmission reason for "${proof.title}" before rejecting.`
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
        text: `Proof "${proof.title}" marked as ${targetStatus}.`
      });
      await loadProofs();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update proof verification status.'
      });
    } finally {
      setActionLoading(null);
    }
  };

  const badgeClass = (status) => {
    if (status === 'Verified' || status === 'Approved') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Pending') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <FileCheck2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Study Proof Verification Desk</h2>
            <p className="text-sm text-slate-500">
              Inspect uploaded notes & PDFs, approve verified work, or reject with corrective feedback
            </p>
          </div>
        </div>

        <div className="w-56">
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTERS}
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
      ) : proofs.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-pink-100 text-slate-400">
          No study proofs found under this status filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {proofs.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[10px] font-bold">
                      {p.subject_code || 'VTU'}
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {p.student_name} ({p.usn}) • Sec {p.section}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                  <p className="text-xs text-rose-600 font-semibold">{p.subject_name}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${badgeClass(p.status)}`}>
                  {p.status}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 bg-pink-50/40 px-3.5 py-2 rounded-xl border border-pink-100">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-pink-500" />
                  Study Duration: <b>{p.study_duration_minutes} mins</b> • {p.submitted_at}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewItem({
                      title: p.title,
                      subtitle: `${p.student_name} (${p.usn}) • ${p.subject_name}`,
                      fileUrl: resolveFileUrl(p.file_url),
                      fileType: p.file_type,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-pink-200 text-rose-700 font-bold hover:bg-pink-50"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open / Preview Proof</span>
                </button>
              </div>

              {/* Feedback input */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Verification Remarks / Rejection Reason (Required if rejecting)
                </label>
                <input
                  type="text"
                  value={feedbackMap[p.id] ?? (p.feedback || '')}
                  onChange={(e) => setFeedbackMap({ ...feedbackMap, [p.id]: e.target.value })}
                  placeholder="Write verification comment or required corrections..."
                  className="w-full px-3.5 py-2 text-xs border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={actionLoading === p.id}
                  onClick={() => handleVerify(p, 'Verified')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  disabled={actionLoading === p.id}
                  onClick={() => handleVerify(p, 'Resubmission Required')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Resubmit</span>
                </button>
                <button
                  type="button"
                  disabled={actionLoading === p.id}
                  onClick={() => handleVerify(p, 'Rejected')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))}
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
