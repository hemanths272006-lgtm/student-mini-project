import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { StudentPortalService, ResourceService } from '../../services/api';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Download,
  Eye,
  FileText,
  UploadCloud,
} from 'lucide-react';
import PdfPreviewModal from '../../components/PdfPreviewModal';
import { CategoryBadge } from '../../components/Badge';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  SkeletonPage,
  StatBlock,
  StatRow,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '../../components/ui';

export const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [resourceFeedback, setResourceFeedback] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await StudentPortalService.getDashboard();
      setData(res);
    } catch (err) {
      console.error(err);
      setError('Failed to load student dashboard.');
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
      setResourceFeedback(null);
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
      setResourceFeedback({
        type: 'error',
        text: err.message || 'Unable to open PDF preview right now.',
      });
    } finally {
      setViewingId(null);
    }
  };

  const handleDownloadPdf = async (material) => {
    try {
      setResourceFeedback(null);
      setDownloadingId(material.id);
      await ResourceService.triggerPdfDownload(material);
    } catch (err) {
      setResourceFeedback({
        type: 'error',
        text: err.message || 'Download failed.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return <SkeletonPage />;
  }

  if (error || !data) {
    return (
      <Card>
        <CardBody className="text-center py-10 space-y-3">
          <p className="text-body font-medium text-status-danger">{error || 'Unable to load dashboard.'}</p>
          <Button variant="secondary" onClick={loadDashboard}>
            Retry
          </Button>
        </CardBody>
      </Card>
    );
  }

  const {
    student = {},
    kpi = {},
    timetable = [],
    online_tests = [],
    recommended_materials = [],
    proofs = {},
  } = data;

  const attendancePct = kpi.attendance ?? student.attendance ?? 0;
  const classesAttended = kpi.classes_attended ?? 0;
  const classesConducted = kpi.classes_conducted ?? 0;
  const isLowAttendance = Boolean(kpi.low_attendance_warning) || attendancePct < 75;
  const enrolledCount = (student.marks_matrix || []).length;
  const lectureSlots = timetable.filter((s) => s.slot_type !== 'Break' && s.slot_type !== 'Lunch');

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold text-ink">{student.name}</h2>
            <Badge tone="brand">{student.usn}</Badge>
            <CategoryBadge category={student.category} />
          </div>
          <p className="text-sub text-ink-secondary mt-0.5">
            Section {student.section} · Semester {student.semester} · {enrolledCount} enrolled VTU subjects
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/student/report-card">
            <Button variant="secondary" size="sm">
              <FileText className="w-3.5 h-3.5" />
              Report card
            </Button>
          </Link>
          <Link to="/student/proofs">
            <Button size="sm">
              <UploadCloud className="w-3.5 h-3.5" />
              Upload proof
            </Button>
          </Link>
        </div>
      </div>

      {/* Low Attendance Alert */}
      {isLowAttendance && (
        <div className="px-4 py-3 rounded-lg bg-status-danger-bg border border-status-danger-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sub">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-status-danger shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-status-danger">Low attendance notice: </span>
              <span className="text-ink">
                Your attendance is {attendancePct}% ({classesAttended}/{classesConducted} sessions), below the 75% requirement.
              </span>
            </div>
          </div>
          <Link to="/student/attendance" className="text-xs font-medium text-status-danger hover:underline shrink-0">
            View details →
          </Link>
        </div>
      )}

      {/* 4 Compact Stat Blocks */}
      <StatRow cols={4}>
        <StatBlock
          label="Cumulative average"
          value={`${student.overall_average ?? kpi.overall_average ?? 0}%`}
          delta={student.category}
          deltaTone={
            student.category === 'Fast Learner'
              ? 'success'
              : student.category === 'Average Learner'
              ? 'warning'
              : 'danger'
          }
        />
        <StatBlock
          label="Attendance rate"
          value={`${attendancePct}%`}
          delta={`${classesAttended} of ${classesConducted} classes`}
          deltaTone={isLowAttendance ? 'danger' : 'success'}
        />
        <StatBlock
          label="Study proofs verified"
          value={`${proofs.verified ?? kpi.proofs_verified ?? 0} / ${proofs.total ?? 0}`}
          delta={`${proofs.pending ?? kpi.proofs_pending ?? 0} pending review`}
          deltaTone="neutral"
        />
        <StatBlock
          label="Subject tests available"
          value={kpi.total_tests_available ?? online_tests.length}
          delta={`${kpi.tests_completed ?? 0} completed`}
          deltaTone="brand"
        />
      </StatRow>

      {/* Main Uneven Grid: 2/3 Left + 1/3 Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Online Tests */}
          <Card>
            <CardHeader
              title="Subject MCQ assessments"
              subtitle="Attempt tests strictly scoped to your VTU syllabus subjects"
              action={
                <Link to="/student/tests" className="text-xs font-medium text-brand hover:underline">
                  All tests →
                </Link>
              }
            />
            {online_tests.length === 0 ? (
              <CardBody className="text-sub text-ink-secondary py-8 text-center">
                No pending online tests available right now.
              </CardBody>
            ) : (
              <div className="divide-y divide-line">
                {online_tests.slice(0, 5).map((t) => {
                  const pct =
                    t.has_attempted && t.total_marks
                      ? Math.round(((t.score || 0) / t.total_marks) * 100)
                      : null;
                  return (
                    <div
                      key={t.id}
                      className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-app transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="brand">{t.subject_name}</Badge>
                          <span className="text-body font-medium text-ink truncate">{t.title}</span>
                        </div>
                        <p className="text-xs text-ink-secondary mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {t.duration_minutes} mins
                          </span>
                          <span>·</span>
                          <span>{t.total_marks} marks</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {t.has_attempted && (
                          <Badge tone={t.passed ? 'success' : 'warning'}>
                            {t.score}/{t.total_marks} ({pct}%)
                          </Badge>
                        )}
                        <Link to={t.has_attempted ? `/student/tests?review=${t.id}` : `/student/tests?take=${t.id}`}>
                          <Button variant={t.has_attempted ? 'secondary' : 'primary'} size="sm">
                            {t.has_attempted ? 'Review' : 'Start test'}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Weekly Timetable Preview */}
          <Card>
            <CardHeader
              title="Weekly class schedule preview"
              subtitle={`Section ${student.section} • Semester ${student.semester}`}
              action={
                <Link to="/student/timetable" className="text-xs font-medium text-brand hover:underline">
                  Full grid →
                </Link>
              }
            />
            {lectureSlots.length === 0 ? (
              <CardBody className="text-sub text-ink-secondary py-6 text-center">
                No classes scheduled in preview.
              </CardBody>
            ) : (
              <TableContainer className="border-0 rounded-none">
                <Table>
                  <Thead>
                    <tr>
                      <Th>Day / Period</Th>
                      <Th>Subject</Th>
                      <Th>Time</Th>
                      <Th>Room</Th>
                    </tr>
                  </Thead>
                  <Tbody>
                    {lectureSlots.slice(0, 5).map((slot, i) => (
                      <Tr key={slot.id || i}>
                        <Td className="text-xs text-ink-secondary whitespace-nowrap">
                          {slot.day_of_week} · P{slot.period_number}
                        </Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <Badge tone="neutral">{slot.subject_code}</Badge>
                            <span className="font-medium text-ink">{slot.subject_name}</span>
                          </div>
                        </Td>
                        <Td className="text-xs text-ink-secondary font-mono whitespace-nowrap">
                          {slot.start_time} – {slot.end_time}
                        </Td>
                        <Td className="text-xs text-ink-secondary">{slot.room_number}</Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </TableContainer>
            )}
          </Card>
        </div>

        {/* 1/3 Right Sidebar Column */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader
              title="Recommended materials"
              subtitle="Filtered by your learning track"
              action={
                <Link to="/student/materials" className="text-xs font-medium text-brand hover:underline">
                  Library →
                </Link>
              }
            />

            {resourceFeedback && (
              <div className="mx-5 mt-3 px-3 py-2 rounded bg-status-danger-bg border border-status-danger-border text-xs text-status-danger">
                {resourceFeedback.text}
              </div>
            )}

            {recommended_materials.length === 0 ? (
              <CardBody className="text-sub text-ink-secondary py-6 text-center">
                No materials assigned yet.
              </CardBody>
            ) : (
              <div className="divide-y divide-line">
                {recommended_materials.slice(0, 4).map((m) => {
                  const isViewing = viewingId === m.id;
                  const isDownloading = downloadingId === m.id;
                  return (
                    <div key={m.id} className="px-5 py-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="brand">{m.subject_code || 'VTU'}</Badge>
                        <span className="text-[11px] text-ink-muted">{m.module || m.material_type}</span>
                      </div>
                      <p className="text-sub font-medium text-ink leading-snug">{m.title}</p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleViewPdf(m)}
                          disabled={isViewing || isDownloading || m.is_available === false}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {isViewing ? 'Opening...' : 'View'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadPdf(m)}
                          disabled={isDownloading || isViewing || m.is_available === false}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {isDownloading ? 'Saving...' : 'Download'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Quick links" />
            <div className="divide-y divide-line text-sub">
              <Link to="/student/attendance" className="px-5 py-3 flex items-center justify-between hover:bg-app">
                <span className="text-ink font-medium">Subject-wise attendance</span>
                <Calendar className="w-4 h-4 text-ink-muted" />
              </Link>
              <Link to="/student/question-papers" className="px-5 py-3 flex items-center justify-between hover:bg-app">
                <span className="text-ink font-medium">Previous question papers</span>
                <BookOpen className="w-4 h-4 text-ink-muted" />
              </Link>
              <Link to="/student/proofs" className="px-5 py-3 flex items-center justify-between hover:bg-app">
                <span className="text-ink font-medium">My study proof status</span>
                <UploadCloud className="w-4 h-4 text-ink-muted" />
              </Link>
            </div>
          </Card>
        </div>
      </div>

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
