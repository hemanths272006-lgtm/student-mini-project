import React, { useState, useEffect } from 'react';
import { LecturerService, resolveFileUrl } from '../../services/api';
import {
  FileText, Plus, Calendar, CheckCircle2, AlertCircle, Trash2, BookOpen, Layers, Users, Eye, X, Award
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

const CATEGORY_OPTIONS = [
  { value: 'All', label: 'All Learners' },
  { value: 'Slow Learner', label: 'Slow Learner (< 50%)' },
  { value: 'Average Learner', label: 'Average Learner (50% - 74.9%)' },
  { value: 'Fast Learner', label: 'Fast Learner (>= 75%)' },
];

const CATEGORY_BADGE = {
  'Fast Learner': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Average Learner': 'bg-amber-50 text-amber-700 border-amber-200',
  'Slow Learner': 'bg-rose-50 text-rose-700 border-rose-200',
  All: 'bg-pink-50 text-rose-700 border-pink-200',
};

export const LecturerAssignments = () => {
  const [assignments, setAssignments] = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [assignedSections, setAssignedSections] = useState(['All', 'A', 'B', 'C']);
  const [categoryFilter, setCategoryFilter] = useState('Everything');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeAssignCat, setActiveAssignCat] = useState('Slow Learner');
  const [form, setForm] = useState({
    subject_id: '',
    section: 'All',
    due_date: '',
  });
  const [assignDrafts, setAssignDrafts] = useState({
    'Slow Learner': { title: '', questions: '', max_marks: 20 },
    'Average Learner': { title: '', questions: '', max_marks: 20 },
    'Fast Learner': { title: '', questions: '', max_marks: 25 },
    All: { title: '', questions: '', max_marks: 20 },
  });

  // Submissions Review Drawer/Modal
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [gradeInputs, setGradeInputs] = useState({});
  const [gradingId, setGradingId] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [categoryFilter]);

  const loadInitial = async () => {
    try {
      const clsRes = await LecturerService.getAssignedClasses();
      const uniqueSubs = [];
      const seen = new Set();
      const secSet = new Set();
      (clsRes || []).forEach((c) => {
        secSet.add(c.section);
        if (!seen.has(c.subject_id)) {
          seen.add(c.subject_id);
          uniqueSubs.push({ id: c.subject_id, name: c.subject_name, code: c.subject_code });
        }
      });
      setAssignedSubjects(uniqueSubs);
      setAssignedSections(['All', ...Array.from(secSet).sort()]);
      const defaultDue = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      setForm((prev) => ({
        ...prev,
        subject_id: prev.subject_id || uniqueSubs[0]?.id || '',
        due_date: prev.due_date || defaultDue,
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const loadAssignments = async () => {
    try {
      setLoading(true);
      const params = categoryFilter !== 'Everything' ? { learner_category: categoryFilter } : {};
      const res = await LecturerService.getAssignments(params);
      setAssignments(res?.assignments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateDraft = (field, value) => {
    setAssignDrafts((prev) => ({
      ...prev,
      [activeAssignCat]: {
        ...prev[activeAssignCat],
        [field]: value,
      },
    }));
  };

  const handleLoadSampleAssignments = () => {
    const subObj = assignedSubjects.find((s) => Number(s.id) === Number(form.subject_id));
    const code = subObj?.code || 'BCS501';
    const name = subObj?.name || 'Subject';
    setAssignDrafts({
      'Slow Learner': {
        title: `${code} Foundational Practice: Core Concepts`,
        questions: `1. Define the key terminology and core building blocks of Module 1 in ${name}.\n2. Draw a clean labeled diagram illustrating the primary workflow with 3 bullet-point notes.`,
        max_marks: 20,
      },
      'Average Learner': {
        title: `${code} Applied Worksheet: Modeling & Problem Solving`,
        questions: `1. Solve two representative VTU examination problems from ${name} showing intermediate steps.\n2. Compare two standard approaches highlighting where each performs better.`,
        max_marks: 20,
      },
      'Fast Learner': {
        title: `${code} Challenge Task: Case Study & Tradeoff Analysis`,
        questions: `1. Design a scalable solution for a real-world engineering scenario in ${name}, justifying complexity & reliability metrics.\n2. Identify failure modes and propose architectural mitigations.`,
        max_marks: 25,
      },
      All: { title: '', questions: '', max_marks: 20 },
    });
    setActiveAssignCat('Slow Learner');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.subject_id) {
      setMessage({ type: 'error', text: 'Select one of your assigned subjects.' });
      return;
    }
    const filled = CATEGORY_OPTIONS.map((c) => [c.value, assignDrafts[c.value]]).filter(
      ([, d]) => d && d.questions.trim()
    );
    if (filled.length === 0) {
      setMessage({ type: 'error', text: 'Enter assignment questions for at least one category (Slow, Average, Fast, or All).' });
      return;
    }
    const subObj = assignedSubjects.find((s) => Number(s.id) === Number(form.subject_id));
    const fallbackSubCode = subObj?.code || 'VTU';
    try {
      setSaving(true);
      for (const [catName, draft] of filled) {
        const finalTitle = draft.title.trim() || `${fallbackSubCode} ${catName} Assignment`;
        await LecturerService.createAssignment({
          title: finalTitle,
          subject_id: Number(form.subject_id),
          section: form.section,
          learner_category: catName,
          questions: draft.questions.trim(),
          max_marks: Number(draft.max_marks || 20),
          due_date: form.due_date,
        });
      }
      setShowCreateModal(false);
      setMessage({
        type: 'success',
        text: `Published ${filled.length} category assignment${filled.length > 1 ? 's' : ''} (${filled.map(([c]) => c.replace(' Learner', '')).join(', ')})!`,
      });
      setAssignDrafts({
        'Slow Learner': { title: '', questions: '', max_marks: 20 },
        'Average Learner': { title: '', questions: '', max_marks: 20 },
        'Fast Learner': { title: '', questions: '', max_marks: 25 },
        All: { title: '', questions: '', max_marks: 20 },
      });
      await loadAssignments();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to create assignment.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this assignment and all student submissions?')) return;
    try {
      await LecturerService.deleteAssignment(id);
      setMessage({ type: 'success', text: 'Assignment deleted.' });
      await loadAssignments();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to delete assignment.' });
    }
  };

  const openSubmissionsModal = async (assignment) => {
    setSelectedAssignment(assignment);
    setSubmissions([]);
    setLoadingSubs(true);
    try {
      const res = await LecturerService.getAssignmentSubmissions(assignment.id);
      const list = res?.submissions || [];
      setSubmissions(list);
      const initial = {};
      list.forEach((s) => {
        initial[s.id] = {
          marks: s.marks ?? '',
          remarks: s.remarks ?? '',
        };
      });
      setGradeInputs(initial);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to load submissions.' });
      setSelectedAssignment(null);
    } finally {
      setLoadingSubs(false);
    }
  };

  const handleGrade = async (subId) => {
    const g = gradeInputs[subId] || {};
    if (g.marks === '' || g.marks === null || g.marks === undefined) {
      setMessage({ type: 'error', text: 'Enter numeric marks before saving grade.' });
      return;
    }
    try {
      setGradingId(subId);
      await LecturerService.gradeAssignmentSubmission(subId, {
        marks: Number(g.marks),
        remarks: g.remarks || '',
      });
      setMessage({ type: 'success', text: 'Submission graded successfully.' });
      if (selectedAssignment) {
        await openSubmissionsModal(selectedAssignment);
      }
      await loadAssignments();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to save marks.' });
    } finally {
      setGradingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Category-Wise Assignments</h2>
            <p className="text-sm text-slate-500">
              Create assignments per learner category with due dates, inspect submissions, and assign marks &amp; remarks
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create Assignment</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[{ value: 'Everything', label: 'All Categories' }, ...CATEGORY_OPTIONS].map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setCategoryFilter(opt.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              categoryFilter === opt.value
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                : 'bg-white text-slate-600 border-pink-100 hover:border-pink-300'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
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
        <div className="p-12 text-center bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-white/95 rounded-2xl border border-pink-100 p-12 text-center text-slate-400">
          No assignments created yet under this category filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assignments.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {a.subject_code || 'VTU'} • Sec {a.section}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        CATEGORY_BADGE[a.learner_category] || CATEGORY_BADGE.All
                      }`}
                    >
                      {a.learner_category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    title="Delete assignment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
                <p className="text-xs font-semibold text-rose-600">{a.subject_name}</p>
                <p className="text-xs text-slate-600 whitespace-pre-line line-clamp-3">{a.questions}</p>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-pink-500" />
                    Due: {a.due_date ? new Date(a.due_date).toLocaleDateString() : '—'}
                  </span>
                  <span className="font-bold text-slate-700">{a.max_marks} Marks</span>
                </div>
              </div>

              <div className="pt-3 border-t border-pink-50">
                <button
                  type="button"
                  onClick={() => openSubmissionsModal(a)}
                  className="w-full py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Award className="w-4 h-4" />
                  View Submissions ({a.submissions_count} · {a.graded_count} graded)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Assignment Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Create Category Assignments</h3>
                <p className="text-xs text-slate-500">
                  Author separate questions for Slow, Average, Fast, or All learners before publishing
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <CustomSelect
                  label="Assigned Subject"
                  value={String(form.subject_id)}
                  onChange={(val) => setForm({ ...form, subject_id: Number(val) })}
                  icon={BookOpen}
                  options={assignedSubjects.map((s) => ({
                    value: String(s.id),
                    label: s.name,
                    badge: s.code,
                  }))}
                />
                <CustomSelect
                  label="Target Section"
                  value={form.section}
                  onChange={(val) => setForm({ ...form, section: val })}
                  icon={Layers}
                  options={assignedSections.map((s) => ({
                    value: s,
                    label: s === 'All' ? 'All Sections' : `Section ${s}`,
                  }))}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
              </div>

              {/* Category Tabs for Slow / Average / Fast / All */}
              <div className="p-3 rounded-2xl bg-pink-50/60 border border-pink-100 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-rose-600" />
                    Learner Category &amp; Separate Questions
                  </span>
                  <button
                    type="button"
                    onClick={handleLoadSampleAssignments}
                    className="px-3 py-1 rounded-xl bg-white hover:bg-pink-100 text-rose-700 border border-pink-200 text-[11px] font-bold"
                  >
                    Fill Sample Questions (Slow / Avg / Fast)
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CATEGORY_OPTIONS.map((opt) => {
                    const draft = assignDrafts[opt.value];
                    const ready = Boolean(draft?.questions?.trim());
                    const active = activeAssignCat === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setActiveAssignCat(opt.value)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                          active
                            ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                            : 'bg-white text-slate-700 border-pink-200 hover:border-pink-400'
                        }`}
                      >
                        <span>{opt.value.replace(' Learner', '')}</span>
                        {ready && (
                          <span
                            className={`w-2 h-2 rounded-full ${active ? 'bg-white' : 'bg-emerald-500'}`}
                            title="Questions ready"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(() => {
                const currentDraft = assignDrafts[activeAssignCat] || { title: '', questions: '', max_marks: 20 };
                return (
                  <div className="space-y-3 p-4 rounded-2xl bg-pink-50/30 border border-pink-100">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          {activeAssignCat} Assignment Title
                        </label>
                        <input
                          type="text"
                          value={currentDraft.title}
                          onChange={(e) => updateDraft('title', e.target.value)}
                          placeholder={`e.g. BCS501 ${activeAssignCat} Assignment`}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Max Marks</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={currentDraft.max_marks}
                          onChange={(e) => updateDraft('max_marks', Number(e.target.value))}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Assignment Questions for {activeAssignCat}
                      </label>
                      <textarea
                        rows={4}
                        value={currentDraft.questions}
                        onChange={(e) => updateDraft('questions', e.target.value)}
                        placeholder={`Enter assignment questions for ${activeAssignCat}...\n1. Question 1...\n2. Question 2...`}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                      />
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md disabled:opacity-60"
                >
                  {saving ? 'Publishing...' : 'Publish Assignment(s)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grade Submissions Modal */}
      {selectedAssignment && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedAssignment(null)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedAssignment.title}</h3>
                <p className="text-xs text-slate-500">
                  {selectedAssignment.subject_code} • {selectedAssignment.learner_category} • Max Marks:{' '}
                  {selectedAssignment.max_marks}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAssignment(null)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingSubs ? (
              <div className="p-10 text-center">
                <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : submissions.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No student submissions received yet.</p>
            ) : (
              <div className="space-y-4">
                {submissions.map((s) => {
                  const g = gradeInputs[s.id] || { marks: '', remarks: '' };
                  return (
                    <div key={s.id} className="p-4 rounded-2xl border border-pink-100 bg-pink-50/30 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-sm text-slate-900">{s.student_name}</span>
                          <span className="ml-2 font-mono text-xs text-rose-600">
                            {s.usn} • Sec {s.section}
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            s.status === 'Graded'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {s.status}
                          {s.status === 'Graded' && s.marks !== null ? ` • ${s.marks}/${selectedAssignment.max_marks}` : ''}
                        </span>
                      </div>

                      {s.submission_text && (
                        <div className="p-3 rounded-xl bg-white border border-pink-100 text-xs text-slate-700 whitespace-pre-line">
                          {s.submission_text}
                        </div>
                      )}

                      {s.file_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: `${selectedAssignment.title} — ${s.student_name}`,
                              subtitle: `${s.usn} • Attached ${s.file_type || 'document'}`,
                              fileUrl: resolveFileUrl(s.file_url),
                              fileType: s.file_type,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview Uploaded Attachment
                        </button>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-pink-100 items-center">
                        <input
                          type="number"
                          min={0}
                          max={selectedAssignment.max_marks}
                          step="0.5"
                          placeholder={`Marks (0-${selectedAssignment.max_marks})`}
                          value={g.marks}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [s.id]: { ...g, marks: e.target.value },
                            }))
                          }
                          className="sm:col-span-3 px-3 py-2 text-xs bg-white border border-pink-200 rounded-xl"
                        />
                        <input
                          type="text"
                          placeholder="Lecturer feedback / remarks..."
                          value={g.remarks}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [s.id]: { ...g, remarks: e.target.value },
                            }))
                          }
                          className="sm:col-span-6 px-3 py-2 text-xs bg-white border border-pink-200 rounded-xl"
                        />
                        <button
                          type="button"
                          disabled={gradingId === s.id}
                          onClick={() => handleGrade(s.id)}
                          className="sm:col-span-3 py-2 px-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow-xs disabled:opacity-60"
                        >
                          {gradingId === s.id ? 'Saving...' : 'Save Grade'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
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
export default LecturerAssignments;
