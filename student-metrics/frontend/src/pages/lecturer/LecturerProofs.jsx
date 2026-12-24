import React, { useState, useEffect } from 'react';
import { LecturerService, resolveFileUrl } from '../../services/api';
import { Eye } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

const STATUS_FILTERS = [
  { value: 'All', label: 'All Submissions' },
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
        text: `Please enter a rejection reason for "${proof.title}" before rejecting.`,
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

  const statusTone = (status) => {
    if (status === 'Verified' || status === 'Approved') return 'success';
    if (status === 'Pending') return 'warning';
    return 'danger';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Study proofs</h2>
          <p className="text-sub text-ink-secondary">
            Review submitted notes or assignments, open files inline, and approve or request corrections.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <CustomSelect value={statusFilter} onChange={setStatusFilter} options={STATUS_FILTERS} />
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
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : proofs.length === 0 ? (
        <EmptyState message="No study proofs found under this status filter." />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>Student</Th>
                <Th>Submission</Th>
                <Th>Subject</Th>
                <Th>Status</Th>
                <Th>Verification remarks</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {proofs.map((p) => (
                <Tr key={p.id}>
                  <Td>
                    <div className="font-medium text-ink">{p.student_name}</div>
                    <div className="text-xs text-ink-secondary font-mono">
                      {p.usn} · Sec {p.section}
                    </div>
                  </Td>
                  <Td>
                    <div className="font-medium text-ink max-w-[190px] truncate" title={p.title}>
                      {p.title}
                    </div>
                    <div className="text-xs text-ink-secondary">
                      {p.study_duration_minutes} mins · {p.submitted_at}
                    </div>
                  </Td>
                  <Td>
                    <Badge tone="brand">{p.subject_code || 'VTU'}</Badge>
                  </Td>
                  <Td>
                    <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                  </Td>
                  <Td>
                    <input
                      type="text"
                      value={feedbackMap[p.id] ?? (p.feedback || '')}
                      onChange={(e) => setFeedbackMap({ ...feedbackMap, [p.id]: e.target.value })}
                      placeholder="Remark (if rejecting)"
                      className="w-36 h-8 px-2 text-xs bg-white border border-line-strong rounded focus:border-brand"
                    />
                  </Td>
                  <Td align="right">
                    <div className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        title="Preview study proof"
                        onClick={() =>
                          setPreviewItem({
                            title: p.title,
                            subtitle: `${p.student_name} (${p.usn}) · ${p.subject_name}`,
                            fileUrl: resolveFileUrl(p.file_url),
                            fileType: p.file_type,
                          })
                        }
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={actionLoading === p.id}
                        onClick={() => handleVerify(p, 'Verified')}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={actionLoading === p.id}
                        onClick={() => handleVerify(p, 'Resubmission Required')}
                      >
                        Resubmit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={actionLoading === p.id}
                        onClick={() => handleVerify(p, 'Rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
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
