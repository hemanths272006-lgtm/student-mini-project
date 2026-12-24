import React, { useEffect, useState, useMemo } from 'react';
import { BookOpen, Clock, Calendar, Save, AlertTriangle } from 'lucide-react';
import { LecturerService } from '../../services/api';
import CustomSelect from '../../components/CustomSelect';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

const SESSION_OPTIONS = [
  { value: 'Period 1', label: 'Period 1 (09:00 AM - 09:55 AM)' },
  { value: 'Period 2', label: 'Period 2 (09:55 AM - 10:50 AM)' },
  { value: 'Period 3', label: 'Period 3 (11:10 AM - 12:05 PM)' },
  { value: 'Period 4', label: 'Period 4 (12:05 PM - 01:00 PM)' },
  { value: 'Period 5', label: 'Period 5 (01:45 PM - 02:40 PM)' },
  { value: 'Period 6', label: 'Period 6 (02:40 PM - 03:35 PM)' },
];

export const LecturerAttendance = () => {
  const [activeTab, setActiveTab] = useState('mark');
  const [assignments, setAssignments] = useState([]);
  const [selectedAssignmentIdx, setSelectedAssignmentIdx] = useState('0');
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [sessionLabel, setSessionLabel] = useState('Period 1');

  const [roster, setRoster] = useState([]);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [allowUpdate, setAllowUpdate] = useState(false);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');

  const [reportView, setReportView] = useState('monthly');
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await LecturerService.getAssignedClasses();
        setAssignments(res || []);
      } catch (err) {
        console.error(err);
        setError('Failed to load your assigned classes.');
      }
    };
    loadClasses();
  }, []);

  const currentClass = useMemo(
    () => assignments[Number(selectedAssignmentIdx)] || assignments[0] || null,
    [assignments, selectedAssignmentIdx]
  );

  const loadRoster = async () => {
    if (!currentClass) return;
    setLoadingRoster(true);
    setError('');
    try {
      const res = await LecturerService.getAttendanceRoster({
        subject_id: currentClass.subject_id,
        section: currentClass.section,
        attendance_date: attendanceDate,
        session_label: sessionLabel,
      });
      setRoster(res.roster || []);
      setAlreadyMarked(Boolean(res.already_marked));
      setAllowUpdate(Boolean(res.already_marked));
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load student roster.');
    } finally {
      setLoadingRoster(false);
    }
  };

  useEffect(() => {
    if (currentClass && activeTab === 'mark') {
      loadRoster();
    }
  }, [currentClass, attendanceDate, sessionLabel, activeTab]);

  const loadReports = async () => {
    if (!currentClass) return;
    setLoadingReport(true);
    try {
      const res = await LecturerService.getAttendance({
        subject_id: currentClass.subject_id,
        section: currentClass.section,
        view: reportView,
      });
      setReportData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    if (currentClass && activeTab === 'reports') {
      loadReports();
    }
  }, [currentClass, reportView, activeTab]);

  const setStudentStatus = (studentId, statusVal) => {
    setRoster((prev) =>
      prev.map((row) => (row.student_id === studentId ? { ...row, status: statusVal } : row))
    );
  };

  const setStudentRemarks = (studentId, remarksVal) => {
    setRoster((prev) =>
      prev.map((row) => (row.student_id === studentId ? { ...row, remarks: remarksVal } : row))
    );
  };

  const markAllStatus = (statusVal) => {
    setRoster((prev) => prev.map((row) => ({ ...row, status: statusVal })));
  };

  const handleSaveAttendance = async () => {
    if (!currentClass || !roster.length) return;
    setSaving(true);
    setError('');
    setBanner('');
    try {
      const res = await LecturerService.markAttendance({
        subject_id: currentClass.subject_id,
        section: currentClass.section,
        attendance_date: attendanceDate,
        session_label: sessionLabel,
        allow_update: allowUpdate,
        records: roster.map((r) => ({
          student_id: r.student_id,
          status: r.status,
          remarks: r.remarks || null,
        })),
      });
      setBanner(res.message || 'Attendance recorded successfully.');
      await loadRoster();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const presentCount = roster.filter((r) => r.status === 'Present').length;
  const onDutyCount = roster.filter((r) => r.status === 'On Duty').length;
  const absentCount = roster.filter((r) => r.status === 'Absent').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Attendance</h2>
          <p className="text-sub text-ink-secondary">
            Record Present, Absent, or On Duty status per session and inspect class alerts.
          </p>
        </div>

        <div className="inline-flex items-center bg-white border border-line rounded p-0.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('mark')}
            className={`h-8 px-3.5 rounded-sm text-xs font-medium transition-colors duration-150 ${
              activeTab === 'mark' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Mark attendance
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`h-8 px-3.5 rounded-sm text-xs font-medium transition-colors duration-150 ${
              activeTab === 'reports' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Attendance reports
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="bg-white rounded-lg border border-line p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <CustomSelect
          label="Assigned subject & section"
          value={selectedAssignmentIdx}
          onChange={setSelectedAssignmentIdx}
          icon={BookOpen}
          options={assignments.map((a, idx) => ({
            value: String(idx),
            label: `${a.subject_name} (Sec ${a.section})`,
            badge: a.subject_code,
          }))}
        />

        {activeTab === 'mark' ? (
          <>
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Session date</label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>

            <CustomSelect
              label="Lecture period"
              value={sessionLabel}
              onChange={setSessionLabel}
              icon={Clock}
              options={SESSION_OPTIONS}
            />
          </>
        ) : (
          <CustomSelect
            label="Report format"
            value={reportView}
            onChange={setReportView}
            icon={Calendar}
            options={[
              { value: 'daily', label: 'Daily Session View' },
              { value: 'weekly', label: 'Weekly Summary (Last 7 Days)' },
              { value: 'monthly', label: 'Monthly Register (Last 30 Days)' },
            ]}
          />
        )}
      </div>

      {banner && (
        <div className="px-4 py-2.5 rounded bg-status-success-bg border border-status-success-border text-status-success text-sub">
          {banner}
        </div>
      )}

      {error && (
        <div className="px-4 py-2.5 rounded bg-status-danger-bg border border-status-danger-border text-status-danger text-sub">
          {error}
        </div>
      )}

      {activeTab === 'mark' ? (
        <div className="space-y-3">
          {alreadyMarked && (
            <div className="px-4 py-2.5 rounded bg-status-warning-bg border border-status-warning-border text-status-warning text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Session already recorded for {attendanceDate} ({sessionLabel}). Submitting updates existing rows cleanly without creating duplicates.
              </span>
            </div>
          )}

          <div className="bg-white border border-line rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="success">Present: {presentCount}</Badge>
              <Badge tone="brand">On Duty: {onDutyCount}</Badge>
              <Badge tone="danger">Absent: {absentCount}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => markAllStatus('Present')}>
                Mark all present
              </Button>
              <Button variant="secondary" size="sm" onClick={() => markAllStatus('Absent')}>
                Mark all absent
              </Button>
              <Button disabled={saving || !roster.length} onClick={handleSaveAttendance}>
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : alreadyMarked ? 'Update attendance' : 'Submit attendance'}</span>
              </Button>
            </div>
          </div>

          {loadingRoster ? (
            <SkeletonTable rows={8} cols={5} />
          ) : roster.length === 0 ? (
            <EmptyState message="No enrolled students found for the selected class." />
          ) : (
            <TableContainer>
              <Table>
                <Thead>
                  <tr>
                    <Th>USN</Th>
                    <Th>Student name</Th>
                    <Th align="right">Subject %</Th>
                    <Th>Status</Th>
                    <Th>Remarks</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {roster.map((stu) => (
                    <Tr key={stu.student_id}>
                      <Td className="font-mono text-xs text-ink-secondary">{stu.usn}</Td>
                      <Td>
                        <span className="font-medium text-ink">{stu.name}</span>
                        {stu.low_attendance_warning && (
                          <span className="ml-2">
                            <Badge tone="danger">&lt;75%</Badge>
                          </span>
                        )}
                      </Td>
                      <Td numeric>
                        <span className={stu.subject_percentage < 75 ? 'text-status-danger font-medium' : 'text-ink font-medium'}>
                          {stu.subject_percentage}%
                        </span>{' '}
                        <span className="text-xs text-ink-secondary">
                          ({stu.subject_attended}/{stu.subject_conducted})
                        </span>
                      </Td>
                      <Td>
                        <div className="inline-flex items-center gap-0.5 bg-surface-muted p-0.5 rounded border border-line">
                          {['Present', 'Absent', 'On Duty'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStudentStatus(stu.student_id, st)}
                              className={`h-7 px-2.5 rounded-sm text-xs font-medium transition-colors duration-150 ${
                                stu.status === st
                                  ? st === 'Present'
                                    ? 'bg-status-success text-white'
                                    : st === 'Absent'
                                    ? 'bg-status-danger text-white'
                                    : 'bg-brand text-white'
                                  : 'text-ink-secondary hover:text-ink'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </Td>
                      <Td>
                        <input
                          type="text"
                          value={stu.remarks || ''}
                          onChange={(e) => setStudentRemarks(stu.student_id, e.target.value)}
                          placeholder="Optional remark"
                          className="w-full min-w-[140px] h-8 px-2.5 text-xs bg-white border border-line-strong rounded focus:border-brand"
                        />
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {loadingReport ? (
            <SkeletonTable rows={8} cols={7} />
          ) : (
            <>
              {reportData?.low_attendance_count > 0 && (
                <div className="px-4 py-2.5 rounded bg-status-danger-bg border border-status-danger-border flex items-center gap-2 text-sub font-medium text-status-danger">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{reportData.low_attendance_count} students currently have below 75% attendance.</span>
                </div>
              )}

              <TableContainer>
                <Table>
                  <Thead>
                    <tr>
                      <Th>USN</Th>
                      <Th>Student</Th>
                      <Th align="right">Conducted</Th>
                      <Th align="right">Attended</Th>
                      <Th align="right">On Duty</Th>
                      <Th align="right">Missed</Th>
                      <Th align="right">Percentage</Th>
                    </tr>
                  </Thead>
                  <Tbody>
                    {(reportData?.student_summary || []).map((st) => (
                      <Tr key={st.student_id}>
                        <Td className="font-mono text-xs text-ink-secondary">{st.usn}</Td>
                        <Td className="font-medium text-ink">{st.name}</Td>
                        <Td numeric>{st.conducted}</Td>
                        <Td numeric className="text-status-success font-medium">{st.attended}</Td>
                        <Td numeric className="text-brand font-medium">{st.on_duty}</Td>
                        <Td numeric className="text-status-danger font-medium">{st.missed}</Td>
                        <Td align="right">
                          <Badge tone={st.low_attendance_warning ? 'danger' : 'success'}>
                            {st.percentage}%
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </TableContainer>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default LecturerAttendance;
