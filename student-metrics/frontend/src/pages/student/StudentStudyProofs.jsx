import React, { useState, useEffect } from 'react';
import {
  StudentPortalService, UploadService, StudentService, DEFAULT_VTU_SUBJECTS, resolveFileUrl
} from '../../services/api';
import {
  UploadCloud, CheckCircle2, XCircle, RotateCcw, Clock, Plus, Eye, AlertCircle, BookOpen, X, Pencil
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

const STATUS_STYLE = {
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  'Resubmission Required': 'bg-orange-50 text-orange-700 border-orange-200',
};

export const StudentStudyProofs = () => {
  const [proofs, setProofs] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProofId, setEditingProofId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [previewItem, setPreviewItem] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    subject_id: DEFAULT_VTU_SUBJECTS[0].id,
    description: '',
    file_url: '',
    file_type: 'image',
    study_duration_minutes: 60
  });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadProofs();
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  const loadProofs = async () => {
    try {
      setLoading(true);
      const data = await StudentPortalService.getProofs();
      setProofs(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openSubmitModal = () => {
    setEditingProofId(null);
    setFormData({
      title: '',
      subject_id: subjects[0]?.id || 4,
      description: '',
      file_url: '',
      file_type: 'image',
      study_duration_minutes: 60
    });
    setShowModal(true);
  };

  const openResubmitModal = (proof) => {
    setEditingProofId(proof.id);
    setFormData({
      title: proof.title,
      subject_id: proof.subject_id,
      description: proof.description,
      file_url: proof.file_url,
      file_type: proof.file_type || 'image',
      study_duration_minutes: proof.study_duration_minutes || 60
    });
    setShowModal(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploading(true);
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const res = await UploadService.uploadFile(file, 'proofs');
      setFormData((prev) => ({
        ...prev,
        file_url: res.url,
        file_type: isPdf ? 'pdf' : 'image',
      }));
      setMessage({ type: 'success', text: `Uploaded evidence '${file.name}'.` });
    } catch (err) {
      setMessage({ type: 'error', text: 'File upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.file_url) {
      setMessage({ type: 'error', text: 'Please upload study notes, PDF, or photo evidence.' });
      return;
    }
    try {
      const payload = { ...formData, subject_id: Number(formData.subject_id) };
      if (editingProofId) {
        await StudentPortalService.resubmitProof(editingProofId, payload);
        setMessage({ type: 'success', text: 'Corrected study proof resubmitted for lecturer verification!' });
      } else {
        await StudentPortalService.submitProof(payload);
        setMessage({ type: 'success', text: 'Study proof submitted! Awaiting lecturer verification.' });
      }
      setShowModal(false);
      await loadProofs();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to submit study proof.' });
    }
  };

  const filteredProofs = proofs.filter((p) => {
    if (statusFilter === 'All') return true;
    if (statusFilter === 'Rejected') return p.status === 'Rejected' || p.status === 'Resubmission Required';
    if (statusFilter === 'Verified') return p.status === 'Verified' || p.status === 'Approved';
    return p.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Study Proofs & Homework Submissions</h2>
            <p className="text-sm text-slate-500">
              Upload handwritten notes, assignments, PDFs & study photos and track verification status
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <CustomSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'All', label: 'All Submissions' },
                { value: 'Pending', label: 'Pending Review' },
                { value: 'Verified', label: 'Verified / Approved' },
                { value: 'Rejected', label: 'Rejected / Resubmit' },
              ]}
            />
          </div>
          <button
            type="button"
            onClick={openSubmitModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Study Proof</span>
          </button>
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProofs.map((p) => {
            const canResubmit = p.status === 'Rejected' || p.status === 'Resubmission Required' || p.status === 'Pending';
            const isRejected = p.status === 'Rejected' || p.status === 'Resubmission Required';

            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between gap-4 ${
                  isRejected ? 'border-rose-200 bg-rose-50/15' : 'border-pink-100'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {p.subject_code || 'VTU'}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_STYLE[p.status] || ''}`}>
                      {p.status}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{p.title}</h3>
                  <p className="text-xs font-semibold text-rose-600">{p.subject_name}</p>
                  <p className="text-xs text-slate-600 line-clamp-2">{p.description}</p>

                  {p.feedback && (
                    <div
                      className={`p-3 rounded-xl text-xs border ${
                        isRejected
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      <span className="font-bold">Lecturer Remarks: </span>
                      {p.feedback}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-pink-50 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-pink-400" />
                      {p.study_duration_minutes} mins • {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    {p.verified_by_name && <span>By {p.verified_by_name}</span>}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewItem({
                          title: p.title,
                          subtitle: `${p.subject_name} • ${p.status}`,
                          fileUrl: resolveFileUrl(p.file_url),
                          fileType: p.file_type,
                        })
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview File</span>
                    </button>

                    {canResubmit && (
                      <button
                        type="button"
                        onClick={() => openResubmitModal(p)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold ${
                          isRejected
                            ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-sm'
                            : 'bg-white border border-pink-200 text-slate-700 hover:bg-pink-50'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isRejected ? 'Fix & Resubmit' : 'Edit Proof'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filteredProofs.length === 0 && (
            <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-pink-100 text-slate-400">
              No study proof submissions found. Upload your notes to get verified!
            </div>
          )}
        </div>
      )}

      {/* Upload / Resubmit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProofId ? 'Correct & Resubmit Study Proof' : 'Submit Study Proof'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <CustomSelect
                label="Subject"
                value={String(formData.subject_id)}
                onChange={(val) => setFormData({ ...formData, subject_id: Number(val) })}
                icon={BookOpen}
                options={subjects.map((s) => ({ value: String(s.id), label: s.name, badge: s.code }))}
              />

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Proof Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. BCS501 Module 2 Use Case Diagram Notes"
                  className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Study Summary / Description</label>
                <textarea
                  rows={2}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the completed assignment, handwritten derivations, or solved exercises..."
                  className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Study Duration (mins)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={480}
                    value={formData.study_duration_minutes}
                    onChange={(e) =>
                      setFormData({ ...formData, study_duration_minutes: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
                <CustomSelect
                  label="Evidence Format"
                  value={formData.file_type}
                  onChange={(val) => setFormData({ ...formData, file_type: val })}
                  options={[
                    { value: 'image', label: 'Photograph / Image' },
                    { value: 'pdf', label: 'PDF Document' },
                  ]}
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-pink-50/50 border border-pink-200/80 space-y-2">
                <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white border border-dashed border-pink-300 cursor-pointer hover:bg-pink-50 text-xs font-semibold text-slate-700">
                  <UploadCloud className="w-4 h-4 text-pink-500" />
                  <span>{uploading ? 'Uploading...' : 'Attach Image or PDF Study Proof'}</span>
                  <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                </label>
                {formData.file_url && (
                  <p className="text-[11px] text-emerald-700 font-semibold truncate">
                    Attached: {formData.file_url}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md"
                >
                  {editingProofId ? 'Resubmit Proof' : 'Submit Proof'}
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
