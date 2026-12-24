import React, { useState, useEffect } from 'react';
import {
  StudentPortalService,
  UploadService,
  StudentService,
  DEFAULT_VTU_SUBJECTS,
  resolveFileUrl,
} from '../../services/api';
import { AlertCircle, BookOpen, CheckCircle2, Eye, Plus, RotateCcw, UploadCloud } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  SkeletonTable,
  Table,
  TableContainer,
  Tbody,
  Td,
  Textarea,
  Th,
  Thead,
  Tr,
} from '../../components/ui';

const STATUS_TONE = {
  Verified: 'success',
  Approved: 'success',
  Pending: 'warning',
  Rejected: 'danger',
  'Resubmission Required': 'danger',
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
    study_duration_minutes: 60,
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
      study_duration_minutes: 60,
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
      study_duration_minutes: proof.study_duration_minutes || 60,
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
        setMessage({ type: 'success', text: 'Corrected study proof resubmitted for verification.' });
      } else {
        await StudentPortalService.submitProof(payload);
        setMessage({ type: 'success', text: 'Study proof submitted for lecturer verification.' });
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Study proofs</h2>
          <p className="text-sub text-ink-secondary">
            Submit handwritten notes, assignments, or study photos and monitor faculty verification remarks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
          <Button onClick={openSubmitModal}>
            <Plus className="w-4 h-4" />
            Upload study proof
          </Button>
        </div>
      </div>

      {message && (
        <div
          className={`px-4 py-2.5 rounded border text-sub flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-status-success-bg border-status-success-border text-status-success'
              : 'bg-status-danger-bg border-status-danger-border text-status-danger'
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
        <SkeletonTable rows={5} cols={6} />
      ) : filteredProofs.length === 0 ? (
        <EmptyState
          icon={UploadCloud}
          message="No study proof submissions found."
          action={
            <Button size="sm" onClick={openSubmitModal}>
              Upload study proof
            </Button>
          }
        />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>Title</Th>
                <Th>Subject</Th>
                <Th>Duration</Th>
                <Th>Status</Th>
                <Th>Lecturer remarks</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {filteredProofs.map((p) => {
                const canResubmit =
                  p.status === 'Rejected' || p.status === 'Resubmission Required' || p.status === 'Pending';
                const isRejected = p.status === 'Rejected' || p.status === 'Resubmission Required';

                return (
                  <Tr key={p.id}>
                    <Td>
                      <div className="font-medium text-ink max-w-[180px] truncate" title={p.title}>{p.title}</div>
                      <div className="text-xs text-ink-secondary truncate max-w-[180px]">
                        {p.description}
                      </div>
                    </Td>
                    <Td>
                      <Badge tone="brand">{p.subject_code || 'VTU'}</Badge>
                    </Td>
                    <Td className="text-xs text-ink-secondary whitespace-nowrap">
                      {p.study_duration_minutes} mins · {new Date(p.created_at).toLocaleDateString()}
                    </Td>
                    <Td>
                      <Badge tone={STATUS_TONE[p.status] || 'neutral'}>{p.status}</Badge>
                    </Td>
                    <Td className="text-xs text-ink-secondary max-w-[150px] truncate" title={p.feedback || ''}>
                      {p.feedback ? (
                        <span className={isRejected ? 'text-status-danger font-medium' : 'text-ink'}>
                          {p.feedback}
                        </span>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td align="right">
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setPreviewItem({
                              title: p.title,
                              subtitle: `${p.subject_name} • ${p.status}`,
                              fileUrl: resolveFileUrl(p.file_url),
                              fileType: p.file_type,
                            })
                          }
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
                        </Button>
                        {canResubmit && (
                          <Button
                            variant={isRejected ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={() => openResubmitModal(p)}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            {isRejected ? 'Fix & resubmit' : 'Edit'}
                          </Button>
                        )}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </TableContainer>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingProofId ? 'Correct & resubmit study proof' : 'Submit study proof'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <CustomSelect
            label="Subject"
            value={String(formData.subject_id)}
            onChange={(val) => setFormData({ ...formData, subject_id: Number(val) })}
            icon={BookOpen}
            options={subjects.map((s) => ({ value: String(s.id), label: s.name, badge: s.code }))}
          />

          <Input
            label="Proof title"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. BCS501 Module 2 Use Case Diagram Notes"
          />

          <Textarea
            label="Study summary / description"
            rows={2}
            required
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe the completed assignment, handwritten notes, or solved exercises..."
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Study duration (mins)"
              type="number"
              min={10}
              max={480}
              value={formData.study_duration_minutes}
              onChange={(e) =>
                setFormData({ ...formData, study_duration_minutes: Number(e.target.value) })
              }
            />
            <CustomSelect
              label="Evidence format"
              value={formData.file_type}
              onChange={(val) => setFormData({ ...formData, file_type: val })}
              options={[
                { value: 'image', label: 'Photograph / Image' },
                { value: 'pdf', label: 'PDF Document' },
              ]}
            />
          </div>

          <div className="p-3 rounded border border-line bg-app space-y-2">
            <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-white border border-dashed border-line-strong cursor-pointer hover:bg-surface text-xs font-medium text-ink">
              <UploadCloud className="w-4 h-4 text-brand" />
              <span>{uploading ? 'Uploading...' : 'Attach image or PDF study proof'}</span>
              <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
            </label>
            {formData.file_url && (
              <p className="text-xs text-status-success font-medium truncate">
                Attached: {formData.file_url}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading}>
              {editingProofId ? 'Resubmit proof' : 'Submit proof'}
            </Button>
          </div>
        </form>
      </Modal>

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
