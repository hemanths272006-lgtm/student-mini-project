import React, { useEffect, useState, useMemo } from 'react';
import {
  UserCheck, CheckCircle2, AlertTriangle, Calendar, BookOpen, Layers, Clock, Save, RefreshCw
} from 'lucide-react';
import { LecturerService } from '../../services/api';
import CustomSelect from '../../components/CustomSelect';

const SESSION_OPTIONS = [
  { value: 'Period 1', label: 'Period 1 (09:00 AM - 09:55 AM)' },
  { value: 'Period 2', label: 'Period 2 (09:55 AM - 10:50 AM)' },
  { value: 'Period 3', label: 'Period 3 (11:10 AM - 12:05 PM)' },
  { value: 'Period 4', label: 'Period 4 (12:05 PM - 01:00 PM)' },
  { value: 'Period 5', label: 'Period 5 (01:45 PM - 02:40 PM)' },
  { value: 'Period 6', label: 'Period 6 (02:40 PM - 03:35 PM)' },
];

export const LecturerAttendance = () => {
  const [activeTab, setActiveTab] = useState('mark'); // 'mark' | 'reports'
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

  // Reports tab state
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
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Subject-Wise Attendance Management</h1>
            <p className="text-sm text-slate-500">
              Record Present / Absent / On Duty & monitor &lt;75% low-attendance warnings
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-pink-50/70 p-1 rounded-xl border border-pink-200/80">
          <button
            type="button"
            onClick={() => setActiveTab('mark')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'mark'
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-rose-700'
            }`}
          >
            Mark Class Attendance
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'reports'
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-rose-700'
            }`}
          >
            Attendance Reports & Alerts
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
        <CustomSelect
          label="Assigned Subject & Section"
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
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Class Session Date
              </label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-pink-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
            </div>

            <CustomSelect
              label="Lecture Period / Session"
              value={sessionLabel}
              onChange={setSessionLabel}
              icon={Clock}
              options={SESSION_OPTIONS}
            />
          </>
        ) : (
          <CustomSelect
            label="Report Format"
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
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'mark' ? (
        <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm space-y-4">
          {alreadyMarked && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Attendance was already recorded for this exact session ({attendanceDate} • {sessionLabel}). Saving updates existing records instead of creating duplicates.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Present: {presentCount}
              </span>
              <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                On Duty: {onDutyCount}
              </span>
              <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                Absent: {absentCount}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => markAllStatus('Present')}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => markAllStatus('Absent')}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
              >
                Mark All Absent
              </button>
              <button
                type="button"
                disabled={saving || !roster.length}
                onClick={handleSaveAttendance}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow-md hover:opacity-95 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : alreadyMarked ? 'Update Session Attendance' : 'Submit Attendance'}</span>
              </button>
            </div>
          </div>

          {loadingRoster ? (
            <div className="py-12 flex justify-center">
              <div className="w-7 h-7 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-pink-100 text-left text-xs uppercase text-slate-400">
                    <th className="py-3 px-3">USN</th>
                    <th className="py-3 px-3">Student Name</th>
                    <th className="py-3 px-3">Subject %</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-50">
                  {roster.map((stu) => (
                    <tr key={stu.student_id} className="hover:bg-pink-50/40">
                      <td className="py-3 px-3 font-mono text-xs font-bold text-slate-700">
                        {stu.usn}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        {stu.name}
                        {stu.low_attendance_warning && (
                          <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                            &lt;75% Alert
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs font-bold">
                        <span className={stu.subject_percentage < 75 ? 'text-rose-600' : 'text-emerald-600'}>
                          {stu.subject_percentage}%
                        </span>{' '}
                        <span className="text-slate-400 font-normal">
                          ({stu.subject_attended}/{stu.subject_conducted})
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                          {['Present', 'Absent', 'On Duty'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStudentStatus(stu.student_id, st)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                stu.status === st
                                  ? st === 'Present'
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : st === 'Absent'
                                    ? 'bg-rose-500 text-white shadow-xs'
                                    : 'bg-sky-500 text-white shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="text"
                          value={stu.remarks || ''}
                          onChange={(e) => setStudentRemarks(stu.student_id, e.target.value)}
                          placeholder="Optional note..."
                          className="w-full min-w-[140px] px-2.5 py-1 text-xs border border-pink-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-300"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {loadingReport ? (
            <div className="py-12 flex justify-center bg-white rounded-2xl border border-pink-100">
              <div className="w-7 h-7 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {reportData?.low_attendance_count > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <p className="text-xs font-semibold text-rose-800">
                    {reportData.low_attendance_count} students in this class currently have below 75% attendance.
                  </p>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm overflow-x-auto">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  Student Attendance Register ({currentClass?.subject_code} • Section {currentClass?.section})
                </h2>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-pink-100 text-left text-xs uppercase text-slate-400">
                      <th className="py-3 px-3">USN</th>
                      <th className="py-3 px-3">Student</th>
                      <th className="py-3 px-3">Conducted</th>
                      <th className="py-3 px-3">Attended</th>
                      <th className="py-3 px-3">On Duty</th>
                      <th className="py-3 px-3">Missed</th>
                      <th className="py-3 px-3">Percentage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-pink-50">
                    {(reportData?.student_summary || []).map((st) => (
                      <tr key={st.student_id} className="hover:bg-pink-50/40">
                        <td className="py-3 px-3 font-mono text-xs font-bold">{st.usn}</td>
                        <td className="py-3 px-3 font-semibold text-slate-900">{st.name}</td>
                        <td className="py-3 px-3">{st.conducted}</td>
                        <td className="py-3 px-3 text-emerald-600 font-bold">{st.attended}</td>
                        <td className="py-3 px-3 text-sky-600 font-semibold">{st.on_duty}</td>
                        <td className="py-3 px-3 text-rose-600 font-semibold">{st.missed}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                              st.low_attendance_warning
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {st.percentage}% {st.low_attendance_warning ? '(Low)' : ''}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
