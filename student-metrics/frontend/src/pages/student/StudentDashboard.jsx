import React, { useState, useEffect } from 'react';
import { StudentPortalService, ResourceService } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import PdfPreviewModal from '../../components/PdfPreviewModal';
import {
  GraduationCap,
  Award,
  TrendingUp,
  AlertTriangle,
  ClipboardList,
  UploadCloud,
  BookOpenCheck,
  CalendarDays,
  ArrowRight,
  Clock,
  CheckCircle2,
  UserCheck
} from 'lucide-react';

export const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState(null);
  const [openingId, setOpeningId] = useState(null);
  const [resourceError, setResourceError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (previewItem?.objectUrl) URL.revokeObjectURL(previewItem.objectUrl);
    };
  }, [previewItem]);

  const handleOpenRecommended = async (m) => {
    if (m.is_available === false) {
      setResourceError(m.status_message || `PDF unavailable for '${m.title}'.`);
      return;
    }
    try {
      setResourceError(null);
      setOpeningId(m.id);
      const blob = await ResourceService.fetchPdfBlob(m.id, 'view');
      const objectUrl = URL.createObjectURL(blob);
      setPreviewItem({
        resource: m,
        objectUrl,
        title: m.title,
        subtitle: `${m.subject_code || ''} ${m.subject_name} • ${m.module || 'General'}`,
        fileUrl: objectUrl,
        fileType: 'pdf',
      });
    } catch (err) {
      setResourceError(err.message || 'Unable to open PDF.');
    } finally {
      setOpeningId(null);
    }
  };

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
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const student = data?.student || {};
  const kpi = data?.kpi || {
    tests_completed: 0,
    proofs_verified: 0
  };
  const online_tests = data?.online_tests || [];
  const proofs = data?.proofs || {};
  const recommended_materials = data?.recommended_materials || [];
  const timetable = data?.timetable || [];

  return (
    <div className="space-y-6">
      {/* Student Profile Hero Banner */}
      <div className="bg-gradient-to-r from-pink-600 via-rose-500 to-pink-500 rounded-2xl p-6 text-white shadow-lg shadow-pink-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border-2 border-white/50 text-white font-bold text-2xl shadow-sm">
            {student.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold">{student.name}</h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-white/20 text-white border border-white/30">
                {student.usn}
              </span>
            </div>
            <p className="text-xs text-pink-100 mt-0.5">
              Section {student.section} &bull; Semester {student.semester} &bull; Computer Science & Engineering
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  student.category === 'Fast Learner'
                    ? 'bg-emerald-500 text-white'
                    : student.category === 'Average Learner'
                    ? 'bg-white text-rose-600'
                    : 'bg-red-600 text-white'
                }`}
              >
                {student.category}
              </span>
              <span className="text-xs text-pink-100">
                Trend: <strong className="text-white">{student.trend}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-pink-100 uppercase font-semibold">Overall Average</p>
            <p className="text-3xl font-extrabold text-white">{student.overall_average}%</p>
          </div>
          <div className="h-10 w-[1px] bg-white/30"></div>
          <div className="text-right cursor-pointer" onClick={() => navigate('/student/attendance')}>
            <p className="text-xs text-pink-100 uppercase font-semibold">Attendance</p>
            <p className="text-3xl font-extrabold text-white">{kpi.attendance ?? student.attendance}%</p>
            {kpi.low_attendance_warning && (
              <span className="inline-block text-[10px] font-bold bg-rose-700 text-white px-2 py-0.5 rounded-full mt-0.5">
                Below 75% Alert
              </span>
            )}
          </div>
        </div>
      </div>

      {kpi.low_attendance_warning && (
        <div
          onClick={() => navigate('/student/attendance')}
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 cursor-pointer hover:bg-rose-100/60 transition-colors"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <p className="text-xs sm:text-sm font-semibold text-rose-800">
              Low Attendance Warning: Your attendance is {kpi.attendance ?? student.attendance}% (&lt;75% VTU requirement). Click to view subject-wise attendance.
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-rose-600 shrink-0" />
        </div>
      )}

      {/* Quick KPI Stats + 1-Click Navigation */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => navigate('/student/attendance')}
          className="bg-white/95 p-4 rounded-xl border border-pink-100 shadow-sm hover:border-pink-300 cursor-pointer flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-pink-50 text-rose-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Attendance</p>
            <p className="text-lg font-bold text-slate-900">
              {kpi.classes_attended ?? 0}/{kpi.classes_conducted ?? 0} ({kpi.attendance ?? student.attendance}%)
            </p>
          </div>
        </div>

        <div
          onClick={() => navigate('/student/tests')}
          className="bg-white/95 p-4 rounded-xl border border-pink-100 shadow-sm hover:border-pink-300 cursor-pointer flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-pink-50 text-rose-600 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Online Tests</p>
            <p className="text-lg font-bold text-slate-900">{kpi.tests_completed} Completed</p>
          </div>
        </div>

        <div
          onClick={() => navigate('/student/proofs')}
          className="bg-white/95 p-4 rounded-xl border border-pink-100 shadow-sm hover:border-pink-300 cursor-pointer flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Study Proofs</p>
            <p className="text-lg font-bold text-emerald-700">{kpi.proofs_verified} Approved</p>
          </div>
        </div>

        <div
          onClick={() => navigate('/student/report-card')}
          className="bg-white/95 p-4 rounded-xl border border-pink-100 shadow-sm hover:border-pink-300 cursor-pointer flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Strongest Subject</p>
            <p className="text-sm font-bold text-slate-900 truncate max-w-[120px]">{student.highest_subject || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Online Tests & Recommended Materials */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Online MCQ Tests Available */}
        <div className="lg:col-span-7 bg-white/95 p-6 rounded-2xl border border-pink-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-slate-800 text-base">Online MCQ Assessments</h3>
                <p className="text-xs text-slate-500">Timed practice tests with automated scoring</p>
              </div>
              <button
                onClick={() => navigate('/student/tests')}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
              >
                <span>View All</span> <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {online_tests?.length > 0 ? (
                online_tests.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-xl border border-pink-100 hover:border-pink-300 transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-pink-50 text-rose-700 border border-pink-100">
                          {t.subject_name}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="w-3 h-3" /> {t.duration_minutes} Mins
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm">{t.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Total Marks: {t.total_marks} &bull; Passing: {t.passing_marks}</p>
                    </div>

                    <div>
                      {t.has_attempted ? (
                        <div className="text-right">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${t.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                            Score: {t.score}/{t.total_marks}
                          </span>
                          <button
                            onClick={() => navigate(`/student/tests?review=${t.id}`)}
                            className="block text-[11px] text-rose-600 font-semibold hover:underline mt-1 text-right"
                          >
                            Review Answers
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => navigate(`/student/tests?take=${t.id}`)}
                          className="px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-pink-500/20"
                        >
                          Start Test
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400 py-6 text-center">No assessments scheduled at this time.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Recommended Study Materials */}
        <div className="lg:col-span-5 bg-white/95 p-6 rounded-2xl border border-pink-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-slate-800 text-base">Recommended for You</h3>
                <p className="text-xs text-slate-500">Targeted for {student.category}</p>
              </div>
              <button
                onClick={() => navigate('/student/materials')}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
              >
                <span>Browse All</span> <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {resourceError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {resourceError}
              </div>
            )}
            <div className="space-y-3">
              {recommended_materials?.length > 0 ? (
                recommended_materials.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl border border-pink-100 hover:border-pink-300 transition-all flex items-start justify-between gap-3"
                  >
                    <div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-pink-50 text-rose-700">
                        {m.subject_name} &bull; {m.material_type}
                      </span>
                      <h4 className="font-bold text-slate-900 text-xs mt-1 leading-snug">{m.title}</h4>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{m.description || 'Reference notes'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenRecommended(m)}
                      disabled={openingId === m.id}
                      className="px-3 py-1.5 bg-pink-50 hover:bg-pink-100 text-rose-700 rounded-lg text-xs font-semibold shrink-0 disabled:opacity-60"
                    >
                      {openingId === m.id ? 'Loading...' : 'View PDF'}
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400 py-6 text-center">No customized materials found.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Subject-Wise Learner Categories */}
      {student.marks_matrix?.length > 0 && (
        <div className="bg-white/95 p-6 rounded-2xl border border-pink-100 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base">Subject-Wise Learner Categories</h3>
              <p className="text-xs text-slate-500">
                Fast (&ge;75%), Average (50%&ndash;74.9%, default if ungraded), and Slow (&lt;50%) calculated per subject
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/student/study-timetable')}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              Personalized Study Timetable &rarr;
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {student.marks_matrix.map((sub) => {
              const cat = sub.subject_category || 'Average Learner';
              const badgeCls =
                cat === 'Fast Learner'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : cat === 'Average Learner'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200';
              return (
                <div
                  key={sub.subject_id}
                  className="p-3.5 rounded-xl bg-gradient-to-br from-white to-pink-50/60 border border-pink-100 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 block">
                      {sub.subject_code || 'VTU'}
                    </span>
                    <p className="text-xs font-bold text-slate-900 truncate">{sub.subject_name}</p>
                    <p className="text-[11px] text-slate-500">
                      {sub.has_marks ? `Avg: ${sub.subject_average}%` : 'No marks yet (default Average)'}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${badgeCls}`}>
                    {cat.replace(' Learner', '')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Row: Weekly Section Timetable */}
      <div className="bg-white/95 p-6 rounded-2xl border border-pink-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-800 text-base">Weekly Class Timetable (Section {student.section})</h3>
            <p className="text-xs text-slate-500">Regular lecture periods and lab room numbers</p>
          </div>
          <button
            onClick={() => navigate('/student/timetable')}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700"
          >
            View Full Schedule
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {timetable?.slice(0, 6).map((item) => (
            <div key={item.id} className="p-3 rounded-xl bg-gradient-to-b from-white to-pink-50/70 border border-pink-100 text-center">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">{item.day_of_week}</span>
              <p className="font-mono text-xs text-rose-600 font-bold mt-1">{item.start_time}</p>
              <h5 className="font-bold text-slate-900 text-xs mt-1 truncate">{item.subject_name}</h5>
              <p className="text-[10px] text-slate-500 truncate mt-0.5">{item.lecturer_name}</p>
              <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-semibold bg-white border border-pink-100 text-slate-600 mt-1.5">
                {item.room_number}
              </span>
            </div>
          ))}
        </div>
      </div>

      <PdfPreviewModal
        isOpen={Boolean(previewItem)}
        onClose={() => {
          if (previewItem?.objectUrl) URL.revokeObjectURL(previewItem.objectUrl);
          setPreviewItem(null);
        }}
        title={previewItem?.title}
        subtitle={previewItem?.subtitle}
        fileUrl={previewItem?.fileUrl}
        onDownload={previewItem?.resource ? () => ResourceService.triggerPdfDownload(previewItem.resource) : undefined}
        fileType={previewItem?.fileType}
      />
    </div>
  );
};

