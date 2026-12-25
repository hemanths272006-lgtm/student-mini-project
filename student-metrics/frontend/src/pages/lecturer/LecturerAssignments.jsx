import React, { useState, useEffect, useMemo } from 'react';
import { LecturerService, resolveFileUrl } from '../../services/api';
import {
  FileText, Plus, Calendar, CheckCircle2, AlertCircle, Trash2, BookOpen, Layers, Users, Eye, X, Award, Search, UserCheck, UserX
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import PdfPreviewModal from '../../components/PdfPreviewModal';

const CATEGORY_OPTIONS = [
  { value: 'All', label: 'All Learners' },
  { value: 'Slow Learner', label: 'Slow Learner (< 50%)' },
  { value: 'Average Learner', label: 'Average Learner (50% - 74.9%)' },
  { value: 'Fast Learner', label: 'Fast Learner (>= 75%)' },
];

const THREE_PORTALS = ['Slow Learner', 'Average Learner', 'Fast Learner'];

const CATEGORY_BADGE = {
  'Fast Learner': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Average Learner': 'bg-amber-50 text-amber-700 border-amber-200',
  'Slow Learner': 'bg-rose-50 text-rose-700 border-rose-200',
  All: 'bg-pink-50 text-rose-700 border-pink-200',
};

export const LecturerAssignments = () => {
  const [viewMode, setViewMode] = useState('assignments'); // 'assignments' | 'tracker'
  const [assignments, setAssignments] = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [assignedSections, setAssignedSections] = useState(['All', 'A', 'B', 'C']);
  const [categoryFilter, setCategoryFilter] = useState('Everything');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);

  // Tracker state across Slow, Average, and Fast Learners
  const [trackerPortals, setTrackerPortals] = useState(null);
  const [trackerLoading, setTrackerLoading] = useState(false);
  const [trackerSubjectId, setTrackerSubjectId] = useState('');
  const [trackerSection, setTrackerSection] = useState('All');
  const [trackerPortalTab, setTrackerPortalTab] = useState('Slow Learner');
  const [trackerStatusTab, setTrackerStatusTab] = useState('all'); // 'all' | 'submitted' | 'not_submitted'
  const [trackerSearch, setTrackerSearch] = useState('');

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

  // Submissions + Not Submitted Modal
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [notSubmittedStudents, setNotSubmittedStudents] = useState([]);
  const [subsSummary, setSubsSummary] = useState(null);
  const [modalStatusFilter, setModalStatusFilter] = useState('all'); // 'all' | 'submitted' | 'not_submitted'
  const [modalCategoryFilter, setModalCategoryFilter] = useState('All');
  const [modalSearch, setModalSearch] = useState('');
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

  useEffect(() => {
    if (viewMode === 'tracker') {
      loadTracker();
    }
  }, [viewMode, trackerSubjectId, trackerSection]);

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

  const loadTracker = async () => {
    try {
      setTrackerLoading(true);
      const params = {};
      if (trackerSubjectId) params.subject_id = Number(trackerSubjectId);
      if (trackerSection && trackerSection !== 'All') params.section = trackerSection;
      const res = await LecturerService.getAssignmentsTracker(params);
      setTrackerPortals(res?.portals || null);
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to load student submission tracker.' });
    } finally {
      setTrackerLoading(false);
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
      setMessage({
        type: 'error',
        text: 'Enter assignment questions for at least one category (Slow, Average, Fast, or All).',
      });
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
        text: `Published ${filled.length} category assignment${filled.length > 1 ? 's' : ''} (${filled
          .map(([c]) => c.replace(' Learner', ''))
          .join(', ')})!`,
      });
      setAssignDrafts({
        'Slow Learner': { title: '', questions: '', max_marks: 20 },
        'Average Learner': { title: '', questions: '', max_marks: 20 },
        'Fast Learner': { title: '', questions: '', max_marks: 25 },
        All: { title: '', questions: '', max_marks: 20 },
      });
      await loadAssignments();
      if (viewMode === 'tracker') await loadTracker();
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
      if (viewMode === 'tracker') await loadTracker();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to delete assignment.' });
    }
  };

  const openSubmissionsModal = async (assignment) => {
    setSelectedAssignment(assignment);
    setSubmissions([]);
    setNotSubmittedStudents([]);
    setSubsSummary(null);
    setModalStatusFilter('all');
    setModalCategoryFilter('All');
    setModalSearch('');
    setLoadingSubs(true);
    try {
      const res = await LecturerService.getAssignmentSubmissions(assignment.id);
      const list = res?.submitted_students || res?.submissions || [];
      const pendingList = res?.not_submitted_students || [];
      setSubmissions(list);
      setNotSubmittedStudents(pendingList);
      setSubsSummary(res?.summary || null);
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

  const openAssignmentById = async (assignmentId) => {
    const found = assignments.find((a) => a.id === assignmentId);
    if (found) {
      await openSubmissionsModal(found);
      return;
    }
    await openSubmissionsModal({ id: assignmentId, title: 'Assignment Submissions', learner_category: 'All', max_marks: 20 });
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
      if (viewMode === 'tracker') await loadTracker();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to save marks.' });
    } finally {
      setGradingId(null);
    }
  };

  const filteredSubmitted = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    return submissions.filter((s) => {
      if (modalCategoryFilter !== 'All' && s.learner_category !== modalCategoryFilter) return false;
      if (q && !`${s.student_name} ${s.usn} ${s.section}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [submissions, modalCategoryFilter, modalSearch]);

  const filteredNotSubmitted = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    return notSubmittedStudents.filter((s) => {
      if (modalCategoryFilter !== 'All' && s.learner_category !== modalCategoryFilter) return false;
      if (q && !`${s.student_name} ${s.usn} ${s.section}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [notSubmittedStudents, modalCategoryFilter, modalSearch]);

  const filterTrackerRows = (rows = []) => {
    const q = trackerSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.student_name} ${r.usn} ${r.section} ${r.assignment_title} ${r.subject_code}`.toLowerCase().includes(q)
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Category-Wise Assignments</h2>
            <p className="text-sm text-slate-500">
              Create Slow / Average / Fast assignments and track every student who has submitted or not submitted
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-pink-50/80 p-1 border border-pink-100">
            <button
              type="button"
              onClick={() => setViewMode('assignments')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'assignments'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-rose-700'
              }`}
            >
              Assignments
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tracker')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'tracker'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-rose-700'
              }`}
            >
              Submitted &amp; Not Submitted (3 Portals)
            </button>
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

      {viewMode === 'assignments' ? (
        <>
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

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5" />
                          Submitted
                        </span>
                        <span>{a.submissions_count ?? 0}</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-700 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <UserX className="w-3.5 h-3.5" />
                          Not Sub
                        </span>
                        <span>{a.not_submitted_count ?? 0}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-pink-50">
                    <button
                      type="button"
                      onClick={() => openSubmissionsModal(a)}
                      className="w-full py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <Award className="w-4 h-4" />
                      View Submitted &amp; Not Submitted ({a.submissions_count ?? 0} / {a.target_students_count ?? a.submissions_count ?? 0})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* THREE-PORTAL STUDENT SUBMISSION TRACKER (SLOW, AVERAGE, FAST) */
        <div className="space-y-5">
          {/* Filters */}
          <div className="bg-white/95 rounded-2xl border border-pink-100 p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
            <CustomSelect
              value={trackerSubjectId}
              onChange={setTrackerSubjectId}
              icon={BookOpen}
              clearable
              placeholder="All Assigned Subjects"
              options={[
                { value: '', label: 'All Assigned Subjects' },
                ...assignedSubjects.map((s) => ({
                  value: String(s.id),
                  label: s.name,
                  badge: s.code,
                })),
              ]}
            />
            <CustomSelect
              value={trackerSection}
              onChange={setTrackerSection}
              icon={Layers}
              options={assignedSections.map((s) => ({
                value: s,
                label: s === 'All' ? 'All Sections' : `Section ${s}`,
              }))}
            />
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-rose-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={trackerSearch}
                onChange={(e) => setTrackerSearch(e.target.value)}
                placeholder="Search student name, USN, assignment..."
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
            </div>
          </div>

          {trackerLoading ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-pink-100">
              <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          ) : !trackerPortals ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-pink-100 text-slate-400">
              No assignment tracking records available.
            </div>
          ) : (
            <>
              {/* 3 Portal Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {THREE_PORTALS.map((cat) => {
                  const pdata = trackerPortals[cat] || {
                    submitted_count: 0,
                    not_submitted_count: 0,
                    graded_count: 0,
                    assignments_count: 0,
                  };
                  const isActive = trackerPortalTab === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTrackerPortalTab(cat)}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        isActive
                          ? 'bg-gradient-to-br from-white to-pink-50 border-pink-400 ring-2 ring-pink-300/60 shadow-md'
                          : 'bg-white border-pink-100 hover:border-pink-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${CATEGORY_BADGE[cat]}`}>
                          {cat} Portal
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {pdata.assignments_count} Assignment{pdata.assignments_count === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
                          <div className="text-[10px] font-bold uppercase text-emerald-600">Submitted</div>
                          <div className="text-lg font-extrabold text-emerald-800">{pdata.submitted_count}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200">
                          <div className="text-[10px] font-bold uppercase text-rose-600">Not Submitted</div>
                          <div className="text-lg font-extrabold text-rose-800">{pdata.not_submitted_count}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Status Sub-tabs (Both / Submitted / Not Submitted) */}
              {(() => {
                const portal = trackerPortals[trackerPortalTab] || { submitted: [], not_submitted: [] };
                const subRows = filterTrackerRows(portal.submitted || []);
                const pendingRows = filterTrackerRows(portal.not_submitted || []);
                return (
                  <div className="bg-white rounded-3xl border border-pink-100 p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 pb-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {trackerPortalTab} Portal — Student Submission List
                        </h3>
                        <p className="text-xs text-slate-500">
                          {subRows.length} submitted · {pendingRows.length} not submitted
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {[
                          { id: 'all', label: `All (${subRows.length + pendingRows.length})` },
                          { id: 'submitted', label: `Submitted (${subRows.length})` },
                          { id: 'not_submitted', label: `Not Submitted (${pendingRows.length})` },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTrackerStatusTab(tab.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                              trackerStatusTab === tab.id
                                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent'
                                : 'bg-white text-slate-600 border-pink-200 hover:border-pink-400'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Submitted Students Table */}
                    {(trackerStatusTab === 'all' || trackerStatusTab === 'submitted') && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                          <UserCheck className="w-4 h-4" />
                          Submitted Students ({subRows.length})
                        </h4>
                        {subRows.length === 0 ? (
                          <p className="text-xs text-slate-400 py-3 px-4 rounded-xl bg-pink-50/30 border border-pink-100">
                            No submitted students matching your filter in {trackerPortalTab}.
                          </p>
                        ) : (
                          <div className="overflow-x-auto rounded-2xl border border-pink-100">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-emerald-50/60 border-b border-pink-100 text-slate-600">
                                  <th className="py-2.5 px-3 font-bold">Student</th>
                                  <th className="py-2.5 px-3 font-bold">USN · Sec</th>
                                  <th className="py-2.5 px-3 font-bold">Sub Avg</th>
                                  <th className="py-2.5 px-3 font-bold">Assignment</th>
                                  <th className="py-2.5 px-3 font-bold">Status / Marks</th>
                                  <th className="py-2.5 px-3 font-bold text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-pink-50">
                                {subRows.map((r, idx) => (
                                  <tr key={`${r.assignment_id}-${r.student_id}-${idx}`} className="hover:bg-pink-50/30">
                                    <td className="py-2.5 px-3 font-bold text-slate-900">{r.student_name}</td>
                                    <td className="py-2.5 px-3 font-mono text-rose-600">
                                      {r.usn} • Sec {r.section}
                                    </td>
                                    <td className="py-2.5 px-3 font-semibold text-slate-700">
                                      {r.subject_average !== null && r.subject_average !== undefined ? `${r.subject_average}%` : 'No marks'}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-700">
                                      <span className="font-bold text-rose-600 mr-1">{r.subject_code}</span>
                                      {r.assignment_title}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <span
                                        className={`px-2 py-0.5 rounded-full font-bold border ${
                                          r.status === 'Graded'
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : 'bg-amber-50 text-amber-700 border-amber-200'
                                        }`}
                                      >
                                        {r.status}
                                        {r.status === 'Graded' && r.marks !== null ? ` (${r.marks}/${r.max_marks})` : ''}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-right">
                                      <button
                                        type="button"
                                        onClick={() => openAssignmentById(r.assignment_id)}
                                        className="px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 font-bold"
                                      >
                                        Inspect / Grade
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Not Submitted Students Table */}
                    {(trackerStatusTab === 'all' || trackerStatusTab === 'not_submitted') && (
                      <div className="space-y-2 pt-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                          <UserX className="w-4 h-4" />
                          Not Submitted Students ({pendingRows.length})
                        </h4>
                        {pendingRows.length === 0 ? (
                          <p className="text-xs text-emerald-700 py-3 px-4 rounded-xl bg-emerald-50 border border-emerald-200 font-medium">
                            All students in {trackerPortalTab} have submitted!
                          </p>
                        ) : (
                          <div className="overflow-x-auto rounded-2xl border border-pink-100">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-rose-50/70 border-b border-pink-100 text-slate-600">
                                  <th className="py-2.5 px-3 font-bold">Student</th>
                                  <th className="py-2.5 px-3 font-bold">USN · Sec</th>
                                  <th className="py-2.5 px-3 font-bold">Sub Avg</th>
                                  <th className="py-2.5 px-3 font-bold">Pending Assignment</th>
                                  <th className="py-2.5 px-3 font-bold">Due Date</th>
                                  <th className="py-2.5 px-3 font-bold">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-pink-50">
                                {pendingRows.map((r, idx) => (
                                  <tr key={`${r.assignment_id}-${r.student_id}-${idx}`} className="hover:bg-pink-50/30">
                                    <td className="py-2.5 px-3 font-bold text-slate-900">{r.student_name}</td>
                                    <td className="py-2.5 px-3 font-mono text-rose-600">
                                      {r.usn} • Sec {r.section}
                                    </td>
                                    <td className="py-2.5 px-3 font-semibold text-slate-700">
                                      {r.subject_average !== null && r.subject_average !== undefined ? `${r.subject_average}%` : 'No marks'}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-700">
                                      <span className="font-bold text-rose-600 mr-1">{r.subject_code}</span>
                                      {r.assignment_title}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-500">
                                      {r.due_date ? new Date(r.due_date).toLocaleDateString() : '—'}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                                        Not Submitted
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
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

      {/* Submissions & Not Submitted Students Modal */}
      {selectedAssignment && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedAssignment(null)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-4xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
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
            ) : (
              <div className="space-y-4">
                {/* Summary KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-2xl bg-pink-50/50 border border-pink-100">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Target Students</p>
                    <p className="text-lg font-extrabold text-slate-900">
                      {subsSummary?.total_students ?? submissions.length + notSubmittedStudents.length}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">Submitted</p>
                    <p className="text-lg font-extrabold text-emerald-800">{submissions.length}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                    <p className="text-[10px] font-bold uppercase text-rose-700">Not Submitted</p>
                    <p className="text-lg font-extrabold text-rose-800">{notSubmittedStudents.length}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                    <p className="text-[10px] font-bold uppercase text-amber-700">Graded</p>
                    <p className="text-lg font-extrabold text-amber-800">
                      {subsSummary?.graded_count ?? submissions.filter((s) => s.status === 'Graded').length}
                    </p>
                  </div>
                </div>

                {/* Filter Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-pink-50/40 p-3 rounded-2xl border border-pink-100">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: `All (${filteredSubmitted.length + filteredNotSubmitted.length})` },
                      { id: 'submitted', label: `Submitted (${filteredSubmitted.length})` },
                      { id: 'not_submitted', label: `Not Submitted (${filteredNotSubmitted.length})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setModalStatusFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                          modalStatusFilter === tab.id
                            ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent'
                            : 'bg-white text-slate-600 border-pink-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedAssignment.learner_category === 'All' && (
                      <div className="flex flex-wrap gap-1">
                        {['All', ...THREE_PORTALS].map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setModalCategoryFilter(cat)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                              modalCategoryFilter === cat
                                ? 'bg-rose-600 text-white border-transparent'
                                : 'bg-white text-slate-600 border-pink-200'
                            }`}
                          >
                            {cat === 'All' ? 'All 3' : cat.replace(' Learner', '')}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="relative flex items-center">
                      <Search className="w-3.5 h-3.5 text-rose-400 absolute left-2.5 pointer-events-none" />
                      <input
                        type="text"
                        value={modalSearch}
                        onChange={(e) => setModalSearch(e.target.value)}
                        placeholder="Search student / USN..."
                        className="pl-8 pr-2.5 py-1.5 text-xs bg-white border border-pink-200 rounded-xl w-44"
                      />
                    </div>
                  </div>
                </div>

                {/* Submitted Students Section */}
                {(modalStatusFilter === 'all' || modalStatusFilter === 'submitted') && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4" />
                      Submitted Students ({filteredSubmitted.length})
                    </h4>
                    {filteredSubmitted.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center rounded-2xl border border-pink-100">
                        No submitted students in this filter.
                      </p>
                    ) : (
                      filteredSubmitted.map((s) => {
                        const g = gradeInputs[s.id] || { marks: '', remarks: '' };
                        return (
                          <div key={s.id} className="p-4 rounded-2xl border border-pink-100 bg-pink-50/30 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-slate-900">{s.student_name}</span>
                                <span className="font-mono text-xs text-rose-600">
                                  {s.usn} • Sec {s.section}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    CATEGORY_BADGE[s.learner_category] || CATEGORY_BADGE.All
                                  }`}
                                >
                                  {s.learner_category}
                                  {s.subject_average !== null && s.subject_average !== undefined ? ` (${s.subject_average}%)` : ''}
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
                      })
                    )}
                  </div>
                )}

                {/* Not Submitted Students Section */}
                {(modalStatusFilter === 'all' || modalStatusFilter === 'not_submitted') && (
                  <div className="space-y-2.5 pt-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                      <UserX className="w-4 h-4" />
                      Not Submitted Students ({filteredNotSubmitted.length})
                    </h4>
                    {filteredNotSubmitted.length === 0 ? (
                      <p className="text-xs text-emerald-700 py-3 px-4 rounded-xl bg-emerald-50 border border-emerald-200 font-medium">
                        Every student matching this filter has submitted!
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-pink-100 max-h-72 overflow-y-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 bg-rose-50 z-10">
                            <tr className="border-b border-pink-100 text-slate-600">
                              <th className="py-2.5 px-3 font-bold">Student Name</th>
                              <th className="py-2.5 px-3 font-bold">USN</th>
                              <th className="py-2.5 px-3 font-bold">Section</th>
                              <th className="py-2.5 px-3 font-bold">Learner Category</th>
                              <th className="py-2.5 px-3 font-bold">Sub Avg</th>
                              <th className="py-2.5 px-3 font-bold">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-pink-50">
                            {filteredNotSubmitted.map((s) => (
                              <tr key={s.student_id} className="hover:bg-pink-50/30">
                                <td className="py-2 px-3 font-bold text-slate-900">{s.student_name}</td>
                                <td className="py-2 px-3 font-mono text-rose-600">{s.usn}</td>
                                <td className="py-2 px-3 font-semibold text-slate-700">Sec {s.section}</td>
                                <td className="py-2 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      CATEGORY_BADGE[s.learner_category] || CATEGORY_BADGE.All
                                    }`}
                                  >
                                    {s.learner_category}
                                  </span>
                                </td>
                                <td className="py-2 px-3 font-semibold text-slate-700">
                                  {s.subject_average !== null && s.subject_average !== undefined ? `${s.subject_average}%` : 'No marks'}
                                </td>
                                <td className="py-2 px-3">
                                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                    Not Submitted
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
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
