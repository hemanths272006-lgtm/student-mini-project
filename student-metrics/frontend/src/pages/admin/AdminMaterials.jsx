import React, { useState, useEffect, useMemo } from 'react';
import { AdminService, ResourceService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import { Plus, Trash2, Pencil, Eye, Download, BookOpen, Layers, UploadCloud, Search, Tag } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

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

export const AdminMaterials = () => {
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    subject_id: DEFAULT_VTU_SUBJECTS[0].id,
    section: 'All',
    learner_category: 'All',
    material_type: 'Notes',
    module: 'Module 1',
    file_url: '',
    description: '',
  });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadMaterials();
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setSubjects(res);
          setFormData((prev) => ({ ...prev, subject_id: res[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  const loadMaterials = async () => {
    try {
      setLoading(true);
      const data = await AdminService.getMaterials();
      const list = Array.isArray(data) ? data : data.study_materials || [];
      setMaterials(list);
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
      subject_id: subjects[0]?.id || 1,
      section: 'All',
      learner_category: 'All',
      material_type: 'Notes',
      module: 'Module 1',
      file_url: '',
      description: '',
    });
    setShowModal(true);
  };

  const openEditModal = (m) => {
    setEditingId(m.id);
    setFormData({
      title: m.title,
      subject_id: m.subject_id || subjects[0]?.id,
      section: m.section || 'All',
      learner_category: m.learner_category || 'All',
      material_type: m.material_type || 'Notes',
      module: m.module || 'General',
      file_url: m.file_url,
      description: m.description || '',
    });
    setShowModal(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setMessage({ type: 'error', text: 'Invalid PDF file. Only .pdf documents are accepted.' });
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
      setMessage({ type: 'success', text: `PDF '${file.name}' uploaded and validated successfully.` });
      if (editingId) await loadMaterials();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'PDF upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleViewPdf = async (m) => {
    if (m.is_available === false) {
      setMessage({ type: 'error', text: m.status_message || `Missing PDF for '${m.title}'. Click Repair to upload.` });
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
        subtitle: `${m.subject_code} · ${m.module || 'General'}${m.original_filename ? ` · ${m.original_filename}` : ''}`,
        fileUrl: objectUrl,
        fileType: 'pdf',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to open PDF preview.' });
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
      setMessage({ type: 'error', text: 'Please upload or provide a file URL.' });
      return;
    }
    try {
      const payload = { ...formData, subject_id: Number(formData.subject_id) };
      if (editingId) {
        await AdminService.updateMaterial(editingId, payload);
        setMessage({ type: 'success', text: 'Study material updated successfully.' });
      } else {
        await AdminService.createMaterial(payload);
        setMessage({ type: 'success', text: 'Study material published successfully.' });
      }
      setShowModal(false);
      await loadMaterials();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to save material.' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this study material?')) return;
    try {
      await AdminService.deleteMaterial(id);
      setMessage({ type: 'success', text: 'Material deleted successfully.' });
      await loadMaterials();
    } catch (err) {
      setMessage({ type: 'error', text: 'Delete failed.' });
    }
  };

  const filtered = useMemo(() => {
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Study materials</h2>
          <p className="text-sub text-ink-secondary">
            Manage PDFs, module notes, textbooks, and missing-file repairs across all subjects.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4" />
          <span>Add material</span>
        </Button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-line rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1">
          <label className="block text-sub font-medium text-ink">Search</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Title or filename..."
              className="w-full h-9 pl-8 pr-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
            />
          </div>
        </div>
        <CustomSelect
          label="Subject"
          value={subjectFilter}
          onChange={setSubjectFilter}
          icon={BookOpen}
          clearable
          placeholder="All subjects"
          options={[
            { value: '', label: 'All Subjects' },
            ...subjects.map((s) => ({ value: String(s.id), label: s.name, badge: s.code })),
          ]}
        />
        <CustomSelect
          label="Module"
          value={moduleFilter}
          onChange={setModuleFilter}
          icon={Layers}
          options={[{ value: 'All', label: 'All Modules' }, ...MODULE_OPTIONS]}
        />
        <CustomSelect
          label="Type"
          value={typeFilter}
          onChange={setTypeFilter}
          icon={Tag}
          options={TYPE_OPTIONS}
        />
      </div>

      {message && (
        <div
          className={`px-4 py-2.5 rounded border text-sub flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-status-success-bg border-status-success-border text-status-success'
              : 'bg-status-danger-bg border-status-danger-border text-status-danger'
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={8} cols={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          message="No study materials match the current filters."
          actionLabel="Reset filters"
          onAction={() => {
            setSubjectFilter('');
            setModuleFilter('All');
            setTypeFilter('All');
            setSearchQuery('');
          }}
        />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>Title</Th>
                <Th>Subject</Th>
                <Th>Module</Th>
                <Th>Type</Th>
                <Th>Target level</Th>
                <Th>Updated</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {filtered.map((m) => (
                <Tr key={m.id}>
                  <Td>
                    <div className="font-medium text-ink max-w-xs truncate" title={m.title}>
                      {m.title}
                    </div>
                    <div className="text-xs text-ink-secondary font-mono truncate max-w-xs">
                      {m.original_filename || '—'}
                      {m.is_available === false ? (
                        <span className="ml-2 text-status-warning font-sans font-medium">Missing PDF</span>
                      ) : (
                        m.file_size_label && m.file_size > 0 && (
                          <span className="ml-1.5 text-ink-muted font-sans">· {m.file_size_label}</span>
                        )
                      )}
                    </div>
                  </Td>
                  <Td>
                    <Badge tone="brand">{m.subject_code || 'VTU'}</Badge>
                  </Td>
                  <Td className="text-ink-secondary text-sub whitespace-nowrap">{m.module || 'General'}</Td>
                  <Td>
                    <Badge tone="neutral">{m.material_type}</Badge>
                  </Td>
                  <Td className="text-sub text-ink-secondary whitespace-nowrap">{m.learner_category}</Td>
                  <Td className="text-xs text-ink-secondary whitespace-nowrap tabular-nums">
                    {m.created_at}
                  </Td>
                  <Td align="right">
                    <div className="inline-flex items-center gap-1">
                      {m.is_available === false ? (
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(m)}>
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>Repair PDF</span>
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleViewPdf(m)}
                            disabled={viewingId === m.id}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{viewingId === m.id ? 'Opening...' : 'View'}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadPdf(m)}
                            disabled={downloadingId === m.id}
                            aria-label="Download PDF"
                            title="Download PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(m)}
                        aria-label="Edit material"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(m.id)}
                        className="hover:text-status-danger hover:bg-status-danger-bg"
                        aria-label="Delete material"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      )}

      {/* Create / Edit / Repair Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingId ? 'Edit study material' : 'Add study material'}
        maxWidth="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-material-form" disabled={uploading}>
              {editingId ? 'Save changes' : 'Publish material'}
            </Button>
          </>
        }
      >
        <form id="admin-material-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-sub font-medium text-ink">Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              label="Subject"
              value={String(formData.subject_id)}
              onChange={(val) => setFormData({ ...formData, subject_id: Number(val) })}
              icon={BookOpen}
              options={subjects.map((s) => ({ value: String(s.id), label: s.name, badge: s.code }))}
            />
            <CustomSelect
              label="Module"
              value={formData.module}
              onChange={(val) => setFormData({ ...formData, module: val })}
              icon={Layers}
              options={MODULE_OPTIONS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              label="Learner level"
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
              label="Type"
              value={formData.material_type}
              onChange={(val) => setFormData({ ...formData, material_type: val })}
              options={[
                { value: 'Notes', label: 'Notes' },
                { value: 'Textbook', label: 'Textbook' },
                { value: 'PPT', label: 'PPT Slides' },
                { value: 'Question Paper', label: 'Question Paper' },
                { value: 'Exercise', label: 'Exercise' },
              ]}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-sub font-medium text-ink">Description</label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-line-strong rounded focus:border-brand"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-surface-muted border border-line space-y-2">
            <label className="h-9 flex items-center justify-center gap-2 px-4 rounded bg-white border border-dashed border-line-strong cursor-pointer hover:border-brand text-xs font-medium text-ink">
              <UploadCloud className="w-4 h-4 text-brand" />
              <span>{uploading ? 'Uploading PDF...' : 'Upload PDF document'}</span>
              <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
            </label>
            {formData.file_url && (
              <p className="text-xs text-status-success font-medium truncate">
                Stored path: {formData.file_url}
              </p>
            )}
          </div>
        </form>
      </Modal>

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

export default AdminMaterials;
