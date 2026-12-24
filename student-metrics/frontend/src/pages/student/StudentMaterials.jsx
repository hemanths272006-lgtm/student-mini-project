import React, { useState, useEffect, useMemo } from 'react';
import { StudentPortalService, StudentService, ResourceService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import { AlertCircle, BookOpen, Download, Eye, FileText, Layers, Search } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SkeletonTable,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '../../components/ui';

const TYPE_OPTIONS = [
  { value: 'All', label: 'All Formats' },
  { value: 'Notes', label: 'Notes' },
  { value: 'Textbook', label: 'Textbook' },
  { value: 'Question Bank', label: 'Question Bank' },
  { value: 'Exercise', label: 'Exercise' },
  { value: 'Study Schedule', label: 'Study Schedule' },
];

const MODULE_OPTIONS = [
  { value: 'All', label: 'All Modules' },
  { value: 'Module 1', label: 'Module 1' },
  { value: 'Module 2', label: 'Module 2' },
  { value: 'Module 3', label: 'Module 3' },
  { value: 'Module 4', label: 'Module 4' },
  { value: 'Module 5', label: 'Module 5' },
  { value: 'Complete Notes', label: 'Complete Notes' },
  { value: 'Question Bank', label: 'Question Bank' },
];

export const StudentMaterials = () => {
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [subjectId, setSubjectId] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [materialType, setMaterialType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [subjectId, moduleFilter, materialType]);

  const loadMaterials = async () => {
    try {
      setLoading(true);
      setFeedback(null);
      const params = {};
      if (subjectId) params.subject_id = Number(subjectId);
      if (moduleFilter !== 'All') params.module = moduleFilter;
      if (materialType !== 'All') params.material_type = materialType;
      const data = await StudentPortalService.getMaterials(params);
      const list = Array.isArray(data)
        ? data
        : data?.materials || data?.resources || [];
      setMaterials(list);
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', text: 'Failed to load study materials from server.' });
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

  const handleViewPdf = async (material) => {
    try {
      setFeedback(null);
      setViewingId(material.id);
      const { blobUrl } = await ResourceService.fetchPdfBlob(material.id, 'view');
      setPreviewItem({
        resource: material,
        title: material.title,
        subtitle: `${material.subject_code || 'VTU'} • ${material.module || 'Module'} • ${material.original_filename || 'document.pdf'}`,
        fileUrl: blobUrl,
        objectUrl: blobUrl,
        fileType: 'pdf',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Unable to open PDF preview.',
      });
    } finally {
      setViewingId(null);
    }
  };

  const handleDownloadPdf = async (material) => {
    try {
      setFeedback(null);
      setDownloadingId(material.id);
      await ResourceService.triggerPdfDownload(material);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Download failed.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const displayedMaterials = useMemo(() => {
    if (!searchQuery.trim()) return materials;
    const q = searchQuery.toLowerCase();
    return materials.filter(
      (m) =>
        (m.title || '').toLowerCase().includes(q) ||
        (m.subject_code || '').toLowerCase().includes(q) ||
        (m.subject_name || '').toLowerCase().includes(q) ||
        (m.module || '').toLowerCase().includes(q) ||
        (m.original_filename || '').toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q)
    );
  }, [materials, searchQuery]);

  const moduleCounts = useMemo(() => {
    const counts = {};
    materials.forEach((m) => {
      const mod = m.module || 'General';
      counts[mod] = (counts[mod] || 0) + 1;
    });
    return counts;
  }, [materials]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-ink">Study materials</h2>
        <p className="text-sub text-ink-secondary">
          Recommended PDF notes, textbooks, and question banks aligned with your subjects and learner track.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <Input
              label="Search"
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Title, subject code, or PDF filename..."
            />
          </div>
          <div className="md:col-span-4">
            <CustomSelect
              label="Subject"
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
          <div className="md:col-span-3">
            <CustomSelect
              label="Format"
              value={materialType}
              onChange={setMaterialType}
              icon={Layers}
              options={TYPE_OPTIONS}
            />
          </div>
        </div>

        <div className="px-4 pb-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
          {MODULE_OPTIONS.map((mod) => (
            <button
              key={mod.value}
              type="button"
              onClick={() => setModuleFilter(mod.value)}
              className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                moduleFilter === mod.value
                  ? 'bg-brand text-white border-brand'
                  : 'bg-white text-ink-secondary border-line hover:bg-app'
              }`}
            >
              {mod.label}
              {mod.value !== 'All' && moduleCounts[mod.value] ? ` (${moduleCounts[mod.value]})` : ''}
            </button>
          ))}
        </div>
      </Card>

      {feedback && (
        <div className="px-4 py-2.5 rounded border border-status-danger-border bg-status-danger-bg text-status-danger text-sub flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs underline shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : displayedMaterials.length === 0 ? (
        <EmptyState
          icon={FileText}
          message="No study materials matched your subject, module, or search filter."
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
                <Th>Updated</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {displayedMaterials.map((m) => {
                const isViewing = viewingId === m.id;
                const isDownloading = downloadingId === m.id;
                const unavailable = m.is_available === false;

                return (
                  <Tr key={m.id}>
                    <Td>
                      <div className="font-medium text-ink max-w-[230px] truncate" title={m.title}>
                        {m.title}
                      </div>
                      <div className="text-xs text-ink-secondary flex flex-wrap items-center gap-1.5 mt-0.5 max-w-[230px] truncate">
                        {m.original_filename && <span className="font-mono truncate">{m.original_filename}</span>}
                        {m.file_size_label && m.file_size > 0 && <span>· {m.file_size_label}</span>}
                        {unavailable && <Badge tone="warning">File missing</Badge>}
                      </div>
                    </Td>
                    <Td>
                      <Badge tone="brand">{m.subject_code || 'VTU'}</Badge>
                    </Td>
                    <Td className="text-xs text-ink-secondary whitespace-nowrap">{m.module || 'General'}</Td>
                    <Td>
                      <Badge tone="neutral">{m.material_type}</Badge>
                    </Td>
                    <Td className="text-xs text-ink-secondary whitespace-nowrap">
                      {m.created_at
                        ? new Date(m.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: '2-digit',
                            year: 'numeric',
                          })
                        : '—'}
                    </Td>
                    <Td align="right">
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleViewPdf(m)}
                          disabled={isViewing || isDownloading}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {isViewing ? 'Opening...' : 'View'}
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleDownloadPdf(m)}
                          disabled={isDownloading || isViewing}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {isDownloading ? 'Saving...' : 'Download'}
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </TableContainer>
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
