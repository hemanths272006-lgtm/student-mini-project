import React, { useState, useEffect } from 'react';
import { StudentPortalService } from '../../services/api';
import { AlertTriangle, BookOpen, Calendar, CheckCircle2, Clock, XCircle } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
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

const VIEW_TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all', label: 'All' },
];

const STATUS_BADGE = {
  Present: 'success',
  'On Duty': 'brand',
  Absent: 'danger',
};

export const StudentAttendance = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');

  useEffect(() => {
    loadAttendance();
  }, [view, selectedSubjectId]);

  const loadAttendance = async () => {
    try {
      setLoading(true);
      const params = { view };
      if (selectedSubjectId) params.subject_id = Number(selectedSubjectId);
      const res = await StudentPortalService.getAttendance(params);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !data) {
    return <SkeletonPage />;
  }

  const summary = data?.overall || data?.summary || {};
  const breakdown = data?.subject_summary || data?.subject_breakdown || [];
  const records = data?.records || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-ink">Attendance record</h2>
          <p className="text-sub text-ink-secondary">
            Subject-wise classes conducted, attended sessions, and daily/weekly/monthly logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-56">
            <CustomSelect
              value={selectedSubjectId}
              onChange={setSelectedSubjectId}
              icon={BookOpen}
              clearable
              placeholder="All Subjects"
              options={[
                { value: '', label: 'All Enrolled Subjects' },
                ...breakdown.map((b) => ({
                  value: String(b.subject_id),
                  label: b.subject_name,
                  badge: b.subject_code,
                })),
              ]}
            />
          </div>

          <div className="inline-flex items-center bg-white border border-line rounded p-0.5">
            {VIEW_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  view === t.id
                    ? 'bg-brand text-white'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Low attendance warning banner */}
      {summary.low_attendance_warning && (
        <div className="px-4 py-3 rounded-lg bg-status-danger-bg border border-status-danger-border flex items-start gap-2.5 text-sub">
          <AlertTriangle className="w-4 h-4 text-status-danger shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-status-danger">Below 75% requirement: </span>
            <span className="text-ink">
              Overall attendance is {summary.percentage}%. Attend upcoming sessions consistently to qualify for examinations.
            </span>
          </div>
        </div>
      )}

      {/* Overall Summary KPI Row */}
      <StatRow cols={4}>
        <StatBlock
          label="Overall attendance"
          value={`${summary.percentage ?? 0}%`}
          delta={summary.low_attendance_warning ? 'Below 75%' : 'Eligible status'}
          deltaTone={summary.low_attendance_warning ? 'danger' : 'success'}
        />
        <StatBlock
          label="Total classes conducted"
          value={summary.total_conducted ?? summary.total ?? 0}
          delta={`Filter: ${view}`}
        />
        <StatBlock
          label="Attended / On Duty"
          value={summary.attended ?? 0}
          delta={`${summary.present ?? 0} Present · ${summary.on_duty ?? 0} On Duty`}
          deltaTone="success"
        />
        <StatBlock
          label="Classes missed"
          value={summary.missed ?? 0}
          delta="Absent sessions"
          deltaTone="danger"
        />
      </StatRow>

      {/* Subject-wise Breakdown Table */}
      <Card>
        <CardHeader
          title="Subject-wise breakdown"
          subtitle="75% minimum attendance threshold per VTU course"
        />
        {breakdown.length === 0 ? (
          <CardBody>
            <EmptyState message="No subject attendance summary available yet." />
          </CardBody>
        ) : (
          <TableContainer className="border-0 rounded-none">
            <Table>
              <Thead>
                <tr>
                  <Th>Code</Th>
                  <Th>Subject</Th>
                  <Th align="right">Conducted</Th>
                  <Th align="right">Attended</Th>
                  <Th align="right">Missed</Th>
                  <Th align="right">Percentage</Th>
                  <Th>Status</Th>
                </tr>
              </Thead>
              <Tbody>
                {breakdown.map((sub) => (
                  <Tr key={sub.subject_id}>
                    <Td>
                      <Badge tone="brand">{sub.subject_code}</Badge>
                    </Td>
                    <Td className="font-medium text-ink">{sub.subject_name}</Td>
                    <Td align="right" className="font-mono text-ink-secondary">{sub.conducted ?? sub.total}</Td>
                    <Td align="right" className="font-mono text-ink">{sub.attended}</Td>
                    <Td align="right" className="font-mono text-ink-secondary">{sub.missed}</Td>
                    <Td align="right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="w-16 h-1.5 bg-app rounded-full overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              (sub.low_attendance_warning ?? sub.low_attendance) ? 'bg-status-danger' : 'bg-status-success'
                            }`}
                            style={{ width: `${Math.min(100, sub.percentage)}%` }}
                          />
                        </div>
                        <span
                          className={`font-semibold tabular-nums ${
                            (sub.low_attendance_warning ?? sub.low_attendance) ? 'text-status-danger' : 'text-status-success'
                          }`}
                        >
                          {sub.percentage}%
                        </span>
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={(sub.low_attendance_warning ?? sub.low_attendance) ? 'danger' : 'success'}>
                        {(sub.low_attendance_warning ?? sub.low_attendance) ? 'Low (<75%)' : 'Regular'}
                      </Badge>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Attendance Session History */}
      <Card>
        <CardHeader
          title="Session-wise history"
          subtitle={`${records.length} recorded class sessions`}
        />
        {records.length === 0 ? (
          <CardBody>
            <EmptyState icon={Calendar} message="No attendance records found for this view period." />
          </CardBody>
        ) : (
          <TableContainer className="border-0 rounded-none">
            <Table>
              <Thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Session</Th>
                  <Th>Subject</Th>
                  <Th>Lecturer</Th>
                  <Th>Status</Th>
                  <Th>Remarks</Th>
                </tr>
              </Thead>
              <Tbody>
                {records.map((r) => (
                  <Tr key={r.id}>
                    <Td className="font-mono text-xs text-ink whitespace-nowrap">
                      {r.attendance_date || r.date || '—'}
                    </Td>
                    <Td className="text-xs text-ink-secondary whitespace-nowrap">
                      {r.session_label || r.session_slot || 'Regular'}
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <Badge tone="brand">{r.subject_code || 'VTU'}</Badge>
                        <span className="font-medium text-ink">{r.subject_name}</span>
                      </div>
                    </Td>
                    <Td className="text-xs text-ink-secondary">{r.lecturer_name || 'Faculty'}</Td>
                    <Td>
                      <Badge tone={STATUS_BADGE[r.status] || 'neutral'}>
                        {r.status === 'Present' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                        {r.status === 'On Duty' && <Clock className="w-3 h-3 mr-1" />}
                        {r.status === 'Absent' && <XCircle className="w-3 h-3 mr-1" />}
                        {r.status}
                      </Badge>
                    </Td>
                    <Td className="text-xs text-ink-secondary">{r.remarks || '—'}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </div>
  );
};
