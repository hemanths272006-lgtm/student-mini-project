import React, { useState, useEffect, useMemo } from 'react';
import {
  LecturerService, ResourceService
} from '../../services/api';
import {
  BookOpen, Plus, Eye, Download, CheckCircle2, AlertCircle, Pencil, Trash2, X, Layers, UploadCloud,
  Search, Tag, FileText
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

const TYPE_OPTIONS = [
  { value: 'All', label: 'All Types' },
  { value: 'Notes', label: 'Notes' },
  { value: 'Textbook', label: 'Textbook' },
  { value: 'PPT', label: 'PPT Slides' },
  { value: 'Question Paper', label: 'Question Paper' },
  { value: 'Exercise', label: 'Exercise' },
  { value: 'Study Schedule', label: 'Lab / Schedule' },
];

const MODULE_OPTIONS = [
  { value: 'Module 1', label: 'Module 1' },
  { value: 'Module 2', label: 'Module 2' },
  { value: 'Module 3', label: 'Module 3' },
  { value: 'Module 4', label: 'Module 4' },
  { value: 'Module 5', label: 'Module 5' },
  { value: 'Complete Notes', label: 'Complete Notes' },
  { value: 'General', label: 'General Reference' },
];

export const LecturerMaterials = () => {
  const [materials, setMaterials] = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [moduleFilter, setModuleFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    subject_id: '',
    section: 'All',
    learner_category: 'All',
    material_type: 'Notes',
    module: 'Module 1',
    file_url: '',
    description: ''
  });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [matData, clsData] = await Promise.all([
        LecturerService.getMaterials(),
        LecturerService.getAssignedClasses(),
      ]);
      setMaterials(matData || []);
      // Deduplicate assigned subjects
      const uniqueSubs = [];
      const seen = new Set();
      (clsData || []).forEach((c) => {
        if (!seen.has(c.subject_id)) {
          seen.add(c.subject_id);
          uniqueSubs.push({
            id: c.subject_id,
            name: c.subject_name,
            code: c.subject_code,
          });
        }
      });
      setAssignedSubjects(uniqueSubs);
      if (uniqueSubs.length && !formData.subject_id) {
        setFormData((prev) => ({ ...prev, subject_id: uniqueSubs[0].id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormData({
      title: '',
      subject_id: assignedSubjects[0]?.id || '',
      section: 'All',
      learner_category: 'All',
      material_type: 'Notes',
      module: 'Module 1',
      file_url: '',
      description: ''
    });
    setShowModal(true);
  };

  const openEditModal = (m) => {
    setEditingId(m.id);
    setFormData({
      title: m.title,
      subject_id: m.subject_id,
      section: m.section || 'All',
      learner_category: m.learner_category || 'All',
      material_type: m.material_type || 'Notes',
      module: m.module || 'General',
      file_url: m.file_url,
      description: m.description || ''
    });
    setShowModal(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setMessage({ type: 'error', text: 'Invalid PDF file. Only .pdf documents are allowed.' });
      return;
    }
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('file', file);
      if (editingId) fd.append('resource_id', String(editingId));
      const res = await ResourceService.upload(fd);
      const newUrl = res.resource?.file_url || res.url;
      setFormData((prev) => ({
        ...prev,
        file_url: newUrl,
        original_filename: res.resource?.original_filename || res.original_filename || file.name,
      }));
      setMessage({ type: 'success', text: `Uploaded valid PDF '${file.name}'.` });
      if (editingId) await loadAll();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'PDF upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleViewPdf = async (m) => {
    if (m.is_available === false) {
      setMessage({ type: 'error', text: m.status_message || `Missing PDF for '${m.title}'. Click Edit/Upload to repair it.` });
      return;
    }
    try {
      setViewingId(m.id);
      const blob = await ResourceService.fetchPdfBlob(m.id, 'view');
      const objectUrl = URL.createObjectURL(blob);
      setPreviewItem({
        resource: m,
        objectUrl,
        title: m.title,
        subtitle: `${m.subject_code} • ${m.module || 'General'}${m.original_filename ? ` • ${m.original_filename}` : ''}`,
        fileUrl: objectUrl,
        fileType: 'pdf',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to preview PDF.' });
    } finally {
      setViewingId(null);
    }
  };

  const handleDownloadPdf = async (m) => {
    if (m.is_available === false) {
      setMessage({ type: 'error', text: m.status_message || `Missing PDF for '${m.title}'. Please upload the actual PDF first.` });
      return;
    }
    try {
      setDownloadingId(m.id);
      await ResourceService.triggerPdfDownload(m);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Download failed.' });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.file_url) {
      setMessage({ type: 'error', text: 'Please upload a study file or provide a valid URL.' });
      return;
    }
    try {
      const payload = { ...formData, subject_id: Number(formData.subject_id) };
      if (editingId) {
        await LecturerService.updateMaterial(editingId, payload);
        setMessage({ type: 'success', text: 'Study material updated successfully.' });
      } else {
        await LecturerService.createMaterial(payload);
        setMessage({ type: 'success', text: 'Study material published successfully.' });
      }
      setShowModal(false);
      await loadAll();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to save study material.' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this study material permanently?')) return;
    try {
      await LecturerService.deleteMaterial(id);
      setMessage({ type: 'success', text: 'Material deleted.' });
      await loadAll();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Delete failed.' });
    }
  };

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (subjectFilter && String(m.subject_id) !== String(subjectFilter)) return false;
      if (moduleFilter !== 'All' && (m.module || 'General') !== moduleFilter) return false;
      if (typeFilter !== 'All' && m.material_type !== typeFilter) return false;
      if (q) {
        const hay = `${m.title} ${m.original_filename || ''} ${m.subject_code || ''} ${m.subject_name || ''} ${m.module || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, subjectFilter, moduleFilter, typeFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Faculty Study Materials</h2>
            <p className="text-sm text-slate-500">
              Upload, update & manage PDFs, PPTs, textbooks & module notes for your assigned subjects
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Study Material</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-4 rounded-2xl border border-pink-100 shadow-xs">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Search Materials</label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Title or filename..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>
        </div>
        <CustomSelect
          label="Filter by Assigned Subject"
          value={subjectFilter}
          onChange={setSubjectFilter}
          icon={BookOpen}
          clearable
          placeholder="All Assigned Subjects"
          options={[
            { value: '', label: 'All Assigned Subjects' },
            ...assignedSubjects.map((s) => ({ value: String(s.id), label: s.name, badge: s.code })),
          ]}
        />
        <CustomSelect
          label="Filter by Module"
          value={moduleFilter}
          onChange={setModuleFilter}
          icon={Layers}
          options={[{ value: 'All', label: 'All Modules' }, ...MODULE_OPTIONS]}
        />
        <CustomSelect
          label="Filter by Type"
          value={typeFilter}
          onChange={setTypeFilter}
          icon={Tag}
          options={TYPE_OPTIONS}
        />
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
          {filteredMaterials.map((m) => {
            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {m.subject_code || 'VTU'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-pink-50 text-rose-700 border border-pink-200 text-[10px] font-bold">
                        {m.module || 'General'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {m.material_type}
                      </span>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{m.title}</h3>
                  <p className="text-xs text-rose-600 font-medium">{m.subject_name}</p>
                  {m.description && <p className="text-xs text-slate-500 line-clamp-2">{m.description}</p>}
                  {m.original_filename && (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1.5 truncate font-mono">
                        <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="truncate">{m.original_filename}</span>
                      </span>
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded border text-[10px] font-bold ${
                          m.is_available === false
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {m.is_available === false
                          ? 'Missing PDF'
                          : `${m.file_format || 'PDF'}${m.file_size_label && m.file_size > 0 ? ` • ${m.file_size_label}` : ''}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-pink-50 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Uploaded {m.created_at}</span>
                    <span>Sec {m.section} • {m.learner_category}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.is_available === false ? (
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100"
                      >
                        <UploadCloud className="w-3.5 h-3.5" /> Repair / Upload PDF
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleViewPdf(m)}
                          disabled={viewingId === m.id}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-pink-50 text-rose-700 border border-pink-200 text-xs font-bold hover:bg-pink-100 disabled:opacity-60"
                        >
                          <Eye className="w-3.5 h-3.5" /> {viewingId === m.id ? 'Loading...' : 'View'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(m)}
                          disabled={downloadingId === m.id}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold hover:opacity-95 disabled:opacity-60"
                        >
                          <Download className="w-3.5 h-3.5" /> {downloadingId === m.id ? 'Saving...' : 'Download'}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(m)}
                      className="p-2 rounded-xl border border-pink-200 text-slate-600 hover:bg-pink-50 hover:text-rose-600"
                      title="Edit material"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Delete material"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredMaterials.length === 0 && (
            <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-pink-100 text-slate-400">
              No materials found for the selected subject/module.
            </div>
          )}
        </div>
      )}

      {/* Upload / Edit Material Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? 'Update Study Material' : 'Publish Study Material'}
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
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. BCS501 Module 4 Software Testing Notes"
                  className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Assigned Subject"
                  value={String(formData.subject_id)}
                  onChange={(val) => setFormData({ ...formData, subject_id: Number(val) })}
                  icon={BookOpen}
                  options={assignedSubjects.map((s) => ({
                    value: String(s.id),
                    label: s.name,
                    badge: s.code,
                  }))}
                />
                <CustomSelect
                  label="Module"
                  value={formData.module}
                  onChange={(val) => setFormData({ ...formData, module: val })}
                  icon={Layers}
                  options={MODULE_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <CustomSelect
                  label="Section"
                  value={formData.section}
                  onChange={(val) => setFormData({ ...formData, section: val })}
                  options={[
                    { value: 'All', label: 'All Sections' },
                    { value: 'A', label: 'Section A' },
                    { value: 'B', label: 'Section B' },
                    { value: 'C', label: 'Section C' },
                  ]}
                />
                <CustomSelect
                  label="Target Category"
                  value={formData.learner_category}
                  onChange={(val) => setFormData({ ...formData, learner_category: val })}
                  options={[
                    { value: 'All', label: 'All Learners' },
                    { value: 'Fast Learner', label: 'Fast Learner' },
                    { value: 'Average Learner', label: 'Average Learner' },
                    { value: 'Slow Learner', label: 'Slow Learner' },
                  ]}
                />
                <CustomSelect
                  label="Document Type"
                  value={formData.material_type}
                  onChange={(val) => setFormData({ ...formData, material_type: val })}
                  options={[
                    { value: 'Notes', label: 'Notes' },
                    { value: 'Textbook', label: 'Textbook' },
                    { value: 'PPT', label: 'PPT Slides' },
                    { value: 'Question Paper', label: 'Question Paper' },
                    { value: 'Exercise', label: 'Exercise' },
                    { value: 'Study Schedule', label: 'Study Schedule' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief syllabus coverage & topics..."
                  className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-pink-50/50 border border-pink-200/80 space-y-2">
                <label className="block text-xs font-bold text-rose-700">
                  Upload PDF / PPT / Document
                </label>
                <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white border border-dashed border-pink-300 cursor-pointer hover:bg-pink-50 text-xs font-semibold text-slate-700">
                  <UploadCloud className="w-4 h-4 text-pink-500" />
                  <span>{uploading ? 'Uploading...' : 'Choose Academic File (.pdf, .ppt, .pptx, .doc)'}</span>
                  <input type="file" onChange={handleFileUpload} className="hidden" />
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
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95"
                >
                  {editingId ? 'Save Changes' : 'Publish Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PdfPreviewModal
        isOpen={Boolean(previewItem)}
        onClose={() => {
          if (previewItem?.objectUrl) URL.revokeObjectURL(previewItem.objectUrl);
          setPreviewItem(null);
        }}
        title={previewItem?.title}
        subtitle={previewItem?.subtitle}
        fileUrl={previewItem?.fileUrl}
        onDownload={previewItem?.resource ? () => handleDownloadPdf(previewItem.resource) : undefined}
        downloading={Boolean(previewItem?.resource && downloadingId === previewItem.resource.id)}
        fileType={previewItem?.fileType}
      />
    </div>
  );
};
