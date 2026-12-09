import React, { useState, useEffect, useMemo } from 'react';
import {
  ResourceService, StudentService, DEFAULT_VTU_SUBJECTS
} from '../../services/api';
import {
  BookOpenCheck, Eye, Download, FileText, Layers, BookOpen, Calendar, Search, Tag, AlertCircle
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
  { value: 'All', label: 'All Modules' },
  { value: 'Module 1', label: 'Module 1' },
  { value: 'Module 2', label: 'Module 2' },
  { value: 'Module 3', label: 'Module 3' },
  { value: 'Module 4', label: 'Module 4' },
  { value: 'Module 5', label: 'Module 5' },
  { value: 'Complete Notes', label: 'Complete Notes' },
  { value: 'General', label: 'General Reference' },
];

export const StudentMaterials = () => {
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [studentCategory, setStudentCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedModule, setSelectedModule] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [selectedSubject, selectedModule]);

  useEffect(() => {
    return () => {
      if (previewItem?.objectUrl) {
        URL.revokeObjectURL(previewItem.objectUrl);
      }
    };
  }, [previewItem]);

  const loadMaterials = async () => {
    try {
      setLoading(true);
      setFeedback(null);
      const params = {};
      if (selectedSubject) params.subject_id = Number(selectedSubject);
      if (selectedModule && selectedModule !== 'All') params.module = selectedModule;

      const res = await ResourceService.list(params);
      setMaterials(res.resources || []);
      setStudentCategory(res.student_category || '');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.detail || 'Server connection failed while loading study materials.',
      });
    } finally {
      setLoading(false);
    }
  };

  const closePreviewModal = () => {
    if (previewItem?.objectUrl) {
      URL.revokeObjectURL(previewItem.objectUrl);
    }
    setPreviewItem(null);
  };

  const handleViewPdf = async (m) => {
    if (!m.is_available) {
      setFeedback({
        type: 'error',
        text: m.status_message || `PDF not found: '${m.original_filename || m.title}' is unavailable.`,
      });
      return;
    }
    try {
      setFeedback(null);
      setViewingId(m.id);
      const blob = await ResourceService.fetchPdfBlob(m.id, 'view');
      const objectUrl = URL.createObjectURL(blob);
      setPreviewItem({
        resource: m,
        objectUrl,
        title: m.title,
        subtitle: `${m.subject_code} ${m.subject_name} • ${m.module || 'General'}${m.original_filename ? ` • ${m.original_filename}` : ''}`,
        fileUrl: objectUrl,
        fileType: 'pdf',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to open PDF preview.',
      });
    } finally {
      setViewingId(null);
    }
  };

  const handleDownloadPdf = async (m) => {
    if (!m.is_available) {
      setFeedback({
        type: 'error',
        text: m.status_message || `Download failed: original PDF for '${m.title}' is unavailable.`,
      });
      return;
    }
    try {
      setFeedback(null);
      setDownloadingId(m.id);
      await ResourceService.triggerPdfDownload(m);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Download failed. Please try again.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const moduleCounts = useMemo(() => {
    const counts = {};
    materials.forEach((m) => {
      const mod = m.module || 'General';
      counts[mod] = (counts[mod] || 0) + 1;
    });
    return counts;
  }, [materials]);

  const displayedMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (selectedType !== 'All' && m.material_type !== selectedType) return false;
      if (q) {
        const hay = `${m.title} ${m.original_filename || ''} ${m.subject_code || ''} ${m.subject_name || ''} ${m.module || ''} ${m.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, selectedType, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <BookOpenCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Recommended Study Materials</h2>
            <p className="text-sm text-slate-500">
              Official VTU PDFs, Textbooks, Lecture Notes & Practice Sets organized by Subject & Module
            </p>
          </div>
        </div>

        {/* Custom Dropdown & Search Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, filename..."
              className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div className="w-60">
            <CustomSelect
              value={selectedSubject}
              onChange={setSelectedSubject}
              icon={BookOpen}
              placeholder="All Enrolled Subjects"
              clearable
              options={[
                { value: '', label: 'All Enrolled Subjects' },
                ...subjects.map((sub) => ({
                  value: String(sub.id),
                  label: sub.name,
                  badge: sub.code,
                })),
              ]}
            />
          </div>

          <div className="w-40">
            <CustomSelect
              value={selectedModule}
              onChange={setSelectedModule}
              icon={Layers}
              options={MODULE_OPTIONS}
            />
          </div>

          <div className="w-40">
            <CustomSelect
              value={selectedType}
              onChange={setSelectedType}
              icon={Tag}
              options={TYPE_OPTIONS}
            />
          </div>

          {studentCategory && (
            <span className="px-3.5 py-2.5 rounded-xl bg-pink-50/70 border border-pink-200 text-xs font-semibold text-rose-700">
              Level: General + {studentCategory}
            </span>
          )}
        </div>
      </div>

      {/* Quick Module Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {MODULE_OPTIONS.map((mod) => (
          <button
            key={mod.value}
            type="button"
            onClick={() => setSelectedModule(mod.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
              selectedModule === mod.value
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                : 'bg-white text-slate-600 border-pink-100 hover:border-pink-300'
            }`}
          >
            {mod.label}
            {mod.value !== 'All' && moduleCounts[mod.value] ? ` (${moduleCounts[mod.value]})` : ''}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{feedback.text}</span>
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs underline shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : displayedMaterials.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-pink-100 text-slate-400">
          No study materials matched your subject, module, or search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedMaterials.map((m) => {
            const isViewing = viewingId === m.id;
            const isDownloading = downloadingId === m.id;

            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md hover:border-pink-200 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{m.title}</h3>
                    <p className="text-[11px] font-semibold text-rose-600 mt-0.5">{m.subject_name}</p>
                  </div>

                  {m.description && (
                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {m.description}
                    </p>
                  )}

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

                <div className="pt-3 border-t border-pink-50 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-pink-400" />
                      {m.created_at ? new Date(m.created_at).toLocaleDateString() : ''} • {m.uploader_name || 'Faculty'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-pink-50/70 text-rose-600 font-medium">
                      {m.learner_category === 'All' ? 'All Learners' : m.learner_category}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleViewPdf(m)}
                      disabled={isViewing || isDownloading}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors disabled:opacity-60 ${
                        m.is_available === false
                          ? 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                          : 'bg-pink-50 hover:bg-pink-100 text-rose-700 border-pink-200'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isViewing ? 'Loading...' : 'View PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(m)}
                      disabled={isDownloading || isViewing}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-all disabled:opacity-60 ${
                        m.is_available === false
                          ? 'bg-slate-300 text-slate-600 hover:bg-slate-400'
                          : 'bg-gradient-to-r from-pink-500 to-rose-500 text-white hover:opacity-95'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isDownloading ? 'Saving...' : 'Download'}</span>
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
        onClose={closePreviewModal}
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
export default StudentMaterials;
