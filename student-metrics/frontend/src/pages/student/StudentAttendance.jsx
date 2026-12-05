import React, { useEffect, useState } from 'react';
import {
  UserCheck, AlertTriangle, CheckCircle2, XCircle, Clock, Calendar, BookOpen
} from 'lucide-react';
import { StudentPortalService } from '../../services/api';
import CustomSelect from '../../components/CustomSelect';

const STATUS_BADGE = {
  Present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Duty': 'bg-sky-50 text-sky-700 border-sky-200',
  Absent: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const StudentAttendance = () => {
  const [data, setData] = useState(null);
  const [view, setView] = useState('monthly');
  const [subjectId, setSubjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAttendance = async (v = view, sId = subjectId) => {
    setLoading(true);
    try {
      const params = { view: v };
      if (sId) params.subject_id = Number(sId);
      const res = await StudentPortalService.getAttendance(params);
      setData(res);
    } catch (err) {
      console.error(err);
      setError('Failed to load attendance data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance(view, subjectId);
  }, [view, subjectId]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const overall = data?.overall || {};
  const subjectSummary = data?.subject_summary || [];
  const records = data?.records || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">My Subject-Wise Attendance</h1>
            <p className="text-sm text-slate-500">
              {data?.student?.name} ({data?.student?.usn}) • Section {data?.student?.section}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Format Switcher */}
          <div className="flex items-center bg-pink-50/70 p-1 rounded-xl border border-pink-200/70">
            {[
              { id: 'daily', label: 'Daily' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
              { id: 'all', label: 'All' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  view === tab.id
                    ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-rose-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="w-56">
            <CustomSelect
              value={subjectId}
              onChange={setSubjectId}
              icon={BookOpen}
              placeholder="All Subjects"
              clearable
              options={[
                { value: '', label: 'All Enrolled Subjects' },
                ...subjectSummary.map((s) => ({
                  value: String(s.subject_id),
                  label: s.subject_name,
                  badge: s.subject_code,
                })),
              ]}
            />
          </div>
        </div>
      </div>

      {/* Low Attendance Warning Banner (<75%) */}
      {overall.low_attendance_warning && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-rose-800">
              Low Attendance Alert — Below 75% Requirement ({overall.percentage}%)
            </h3>
            <p className="text-xs text-rose-700 mt-0.5">
              VTU examination eligibility requires at least 75% overall & subject attendance. Please attend upcoming classes regularly or submit On-Duty certificates.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Overall Attendance</p>
          <p className={`text-3xl font-extrabold mt-2 ${overall.percentage < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {overall.percentage ?? 0}%
          </p>
          <p className="text-xs text-slate-500 mt-1">Minimum required: 75%</p>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Classes Conducted</p>
          <p className="text-3xl font-extrabold text-slate-800 mt-2">{overall.total_conducted ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">Across enrolled subjects</p>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Classes Attended</p>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">{overall.attended ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">
            {overall.present ?? 0} Present • {overall.on_duty ?? 0} On Duty
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Classes Missed</p>
          <p className="text-3xl font-extrabold text-rose-600 mt-2">{overall.missed ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">Absent sessions recorded</p>
        </div>
      </div>

      {/* Subject-wise Breakdown Cards */}
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-4">Subject-Wise Attendance Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjectSummary.map((sub) => (
            <div
              key={sub.subject_id}
              className={`p-4 rounded-2xl border transition-all ${
                sub.low_attendance_warning
                  ? 'bg-rose-50/50 border-rose-200'
                  : 'bg-pink-50/30 border-pink-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white">
                  {sub.subject_code}
                </span>
                {sub.low_attendance_warning ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Low (&lt;75%)
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Eligible
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold text-slate-800 line-clamp-1">{sub.subject_name}</h3>
              <div className="flex items-center justify-between text-xs text-slate-600 mt-2">
                <span>
                  Attended: <b>{sub.attended}</b> / {sub.conducted} (Missed: {sub.missed})
                </span>
                <span className={`font-extrabold ${sub.low_attendance_warning ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {sub.percentage}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full rounded-full ${
                    sub.low_attendance_warning
                      ? 'bg-gradient-to-r from-rose-500 to-red-500'
                      : 'bg-gradient-to-r from-pink-500 to-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, sub.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Session-Wise Attendance Log */}
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Session Attendance History ({view.toUpperCase()} View)
          </h2>
          <span className="text-xs text-slate-500">{records.length} sessions displayed</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-pink-100 text-left text-xs uppercase text-slate-400">
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Session</th>
                <th className="py-3 px-3">Subject</th>
                <th className="py-3 px-3">Lecturer</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-50">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-pink-50/40">
                  <td className="py-3 px-3 font-medium text-slate-700 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-pink-500" />
                      {r.attendance_date}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{r.session_label}</td>
                  <td className="py-3 px-3">
                    <span className="font-bold text-rose-700 text-xs mr-1.5">{r.subject_code}</span>
                    <span className="text-slate-800">{r.subject_name}</span>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{r.lecturer_name}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${STATUS_BADGE[r.status] || ''}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-500">{r.remarks || '—'}</td>
                </tr>
              ))}
              {!records.length && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No attendance sessions found for this view filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
