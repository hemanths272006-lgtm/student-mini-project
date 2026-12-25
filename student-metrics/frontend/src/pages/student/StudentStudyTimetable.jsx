import React, { useState, useEffect } from 'react';
import { StudentPortalService, StudentService, ResourceService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import { CalendarClock, Clock, BookOpen, ExternalLink, Eye, AlertCircle } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

const CATEGORY_BADGE = {
  'Fast Learner': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Average Learner': 'bg-amber-50 text-amber-700 border-amber-200',
  'Slow Learner': 'bg-rose-50 text-rose-700 border-rose-200',
};

export const StudentStudyTimetable = () => {
  const [data, setData] = useState({ student: {}, subject_categories: {}, entries: [] });
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [subjectId, setSubjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState(null);
  const [openingId, setOpeningId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadTimetable();
  }, [subjectId]);

  const loadTimetable = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = subjectId ? { subject_id: Number(subjectId) } : {};
      const res = await StudentPortalService.getStudyTimetables(params);
      setData(res || { student: {}, subject_categories: {}, entries: [] });
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load your personalized study timetable.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenMaterial = async (entry) => {
    if (!entry.material_id) return;
    try {
      setErrorMsg('');
      setOpeningId(entry.id);
      const blob = await ResourceService.fetchPdfBlob(entry.material_id, 'view');
      const objectUrl = URL.createObjectURL(blob);
      setPreviewItem({
        objectUrl,
        title: entry.material_title || entry.topic,
        subtitle: `${entry.subject_code} • ${entry.learner_category}`,
        fileUrl: objectUrl,
        materialId: entry.material_id,
        fileType: 'pdf',
      });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to preview linked material.');
    } finally {
      setOpeningId(null);
    }
  };

  const entries = data.entries || [];

  return (
    <div className="space-y-6">
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <CalendarClock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">My Personalized Study Timetable</h2>
            <p className="text-sm text-slate-500">
              Showing faculty study plans matched to your subject-wise learner category in Section {data.student?.section || 'A'}
            </p>
          </div>
        </div>

        <div className="w-full lg:w-72">
          <CustomSelect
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
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white/95 rounded-2xl border border-pink-100 p-12 text-center text-slate-400">
          No study timetable entries published yet for your section &amp; subject categories.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {entries.map((e) => (
            <div
              key={e.id}
              className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                    {e.subject_code || 'VTU'}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${CATEGORY_BADGE[e.learner_category] || ''}`}>
                    {e.learner_category}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-rose-600">{e.subject_name}</p>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">{e.topic}</h3>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{e.activity}</p>

                <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                  <Clock className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                  <span className="font-semibold text-slate-700">{e.day_of_week}</span>
                  <span>•</span>
                  <span className="font-mono">{e.time_slot}</span>
                </div>
              </div>

              {(e.material_id || e.material_url) && (
                <div className="pt-3 border-t border-pink-50 flex flex-wrap gap-2">
                  {e.material_id && (
                    <button
                      type="button"
                      onClick={() => handleOpenMaterial(e)}
                      disabled={openingId === e.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold disabled:opacity-60"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {openingId === e.id ? 'Opening...' : 'View Linked PDF'}
                    </button>
                  )}
                  {e.material_url && (
                    <a
                      href={e.material_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold hover:opacity-95"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Resource
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <PdfPreviewModal
        isOpen={Boolean(previewItem)}
        onClose={() => {
          if (previewItem?.objectUrl) URL.revokeObjectURL(previewItem.objectUrl);
          setPreviewItem(null);
        }}
        title={previewItem?.title}
        subtitle={previewItem?.subtitle}
        fileUrl={previewItem?.fileUrl}
        fileType={previewItem?.fileType}
      />
    </div>
  );
};
export default StudentStudyTimetable;
