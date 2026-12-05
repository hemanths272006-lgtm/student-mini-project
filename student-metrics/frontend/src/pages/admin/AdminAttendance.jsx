import React, { useEffect, useState } from 'react';
import { UserCheck, AlertTriangle, Layers, BookOpen, Calendar } from 'lucide-react';
import { AdminService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import CustomSelect from '../../components/CustomSelect';

export const AdminAttendance = () => {
  const [section, setSection] = useState('All');
  const [subjectId, setSubjectId] = useState('');
  const [view, setView] = useState('monthly');
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => Array.isArray(res) && res.length && setSubjects(res))
      .catch(() => {});
  }, []);

  const loadAttendance = async () => {
    setLoading(true);
    try {
      const params = { view };
      if (section !== 'All') params.section = section;
      if (subjectId) params.subject_id = Number(subjectId);
      const res = await AdminService.getAttendance(params);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [section, subjectId, view]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">College-Wide Attendance Analytics</h1>
            <p className="text-sm text-slate-500">
              Monitor daily, weekly & monthly subject-wise attendance across Sections A, B & C
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-40">
            <CustomSelect
              value={section}
              onChange={setSection}
              icon={Layers}
              options={[
                { value: 'All', label: 'All Sections' },
                { value: 'A', label: 'Section A' },
                { value: 'B', label: 'Section B' },
                { value: 'C', label: 'Section C' },
              ]}
            />
          </div>
          <div className="w-56">
            <CustomSelect
              value={subjectId}
              onChange={setSubjectId}
              icon={BookOpen}
              placeholder="All Subjects"
              clearable
              options={[
                { value: '', label: 'All Subjects' },
                ...subjects.map((s) => ({ value: String(s.id), label: s.name, badge: s.code })),
              ]}
            />
          </div>
          <div className="w-40">
            <CustomSelect
              value={view}
              onChange={setView}
              icon={Calendar}
              options={[
                { value: 'daily', label: 'Daily View' },
                { value: 'weekly', label: 'Weekly View' },
                { value: 'monthly', label: 'Monthly View' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Section Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(data?.section_summary || []).map((sec) => (
          <div key={sec.section} className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 bg-pink-50 px-2.5 py-1 rounded-full border border-pink-200">
                Section {sec.section}
              </span>
              <span className={`text-2xl font-extrabold ${sec.percentage < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {sec.percentage}%
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-3">
              Attended Logs: <b>{sec.attended}</b> / {sec.conducted} • Missed: <b>{sec.absent}</b>
            </p>
          </div>
        ))}
      </div>

      {data?.low_attendance_count > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <p className="text-xs font-bold text-rose-800">
            {data.low_attendance_count} students flagged with &lt;75% attendance under the current filter.
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12 bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm overflow-x-auto">
          <h2 className="text-base font-bold text-slate-900 mb-4">Student Attendance Standing</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-pink-100 text-left text-xs uppercase text-slate-400">
                <th className="py-3 px-3">USN</th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3">Section</th>
                <th className="py-3 px-3">Conducted</th>
                <th className="py-3 px-3">Attended</th>
                <th className="py-3 px-3">Missed</th>
                <th className="py-3 px-3">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-50">
              {(data?.student_summary || []).slice(0, 100).map((st) => (
                <tr key={st.student_id} className="hover:bg-pink-50/40">
                  <td className="py-3 px-3 font-mono text-xs font-bold">{st.usn}</td>
                  <td className="py-3 px-3 font-semibold text-slate-900">{st.name}</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-pink-50 text-rose-700 text-xs font-bold border border-pink-200">
                      Sec {st.section}
                    </span>
                  </td>
                  <td className="py-3 px-3">{st.conducted}</td>
                  <td className="py-3 px-3 text-emerald-600 font-bold">{st.attended}</td>
                  <td className="py-3 px-3 text-rose-600 font-semibold">{st.missed}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                        st.low_attendance_warning
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {st.percentage}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
