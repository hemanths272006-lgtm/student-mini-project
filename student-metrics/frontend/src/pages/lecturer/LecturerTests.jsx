import React, { useState, useEffect, useMemo } from 'react';
import { LecturerService } from '../../services/api';
import {
  ClipboardCheck, Plus, CheckCircle2, Trash2, AlertCircle, BookOpen, Layers, X, Users
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';

const EMPTY_Q = () => ({
  question_text: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_option: 'A',
  explanation: '',
  marks: 2.0,
});

const CATEGORY_TABS = [
  { value: 'All', label: 'All Learners', short: 'All' },
  { value: 'Slow Learner', label: 'Slow Learner', short: 'Slow' },
  { value: 'Average Learner', label: 'Average Learner', short: 'Average' },
  { value: 'Fast Learner', label: 'Fast Learner', short: 'Fast' },
];

const CATEGORY_BADGE = {
  'Fast Learner': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Average Learner': 'bg-amber-50 text-amber-700 border-amber-200',
  'Slow Learner': 'bg-rose-50 text-rose-700 border-rose-200',
  All: 'bg-pink-50 text-rose-700 border-pink-200',
};

export const LecturerTests = () => {
  const [tests, setTests] = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [assignedSections, setAssignedSections] = useState(['All', 'A', 'B', 'C']);
  const [categoryFilter, setCategoryFilter] = useState('Everything');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [testForm, setTestForm] = useState({
    title: '',
    subject_id: '',
    section: 'All',
    learner_category: 'All',
    duration_minutes: 20,
    passing_marks: 5,
  });

  // Separate question lists per learner category inside the test builder
  const [questionsByCategory, setQuestionsByCategory] = useState({
    All: [EMPTY_Q()],
    'Slow Learner': [EMPTY_Q()],
    'Average Learner': [EMPTY_Q()],
    'Fast Learner': [EMPTY_Q()],
  });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleLoadSampleQuestions = () => {
    const subObj = assignedSubjects.find((s) => Number(s.id) === Number(testForm.subject_id));
    const subCode = subObj?.code || 'Subject';
    const subName = subObj?.name || 'Course Syllabus';
    setTestForm((prev) => ({
      ...prev,
      title: prev.title.trim() || `${subCode} Module Assessment`,
    }));
    setQuestionsByCategory({
      All: [EMPTY_Q()],
      'Slow Learner': [
        {
          question_text: `[${subCode} Foundational] Which document formally captures the core objectives and scope of ${subName}?`,
          option_a: 'Requirements & Fundamentals Specification',
          option_b: 'Unstructured Draft Notes',
          option_c: 'Hardware Driver Log',
          option_d: 'Deprecated Binary Dump',
          correct_option: 'A',
          explanation: 'Clear foundational specification guides early design and verification.',
          marks: 2,
        },
        {
          question_text: `[${subCode} Basics] Why is step-by-step verification performed at early milestones?`,
          option_a: 'To increase rework cost',
          option_b: 'To catch conceptual gaps before implementation grows complex',
          option_c: 'To skip testing completely',
          option_d: 'To remove documentation',
          correct_option: 'B',
          explanation: 'Early checks detect defects cheaply.',
          marks: 2,
        },
      ],
      'Average Learner': [
        {
          question_text: `[${subCode} Applied] When comparing two valid design models in ${subName}, which criterion matters most?`,
          option_a: 'Random naming',
          option_b: 'Maintainability, modularity, and testability against requirements',
          option_c: 'Ignoring edge cases',
          option_d: 'Longest file length',
          correct_option: 'B',
          explanation: 'Practical engineering balances modularity, maintainability, and testable behavior.',
          marks: 2,
        },
        {
          question_text: `[${subCode} Practice] Which validation approach checks system behavior against boundary inputs?`,
          option_a: 'Boundary Value Analysis',
          option_b: 'Skipping edge inputs',
          option_c: 'Visual color picking',
          option_d: 'Manual guesswork',
          correct_option: 'A',
          explanation: 'Boundary Value Analysis systematically probes input limits.',
          marks: 2,
        },
      ],
      'Fast Learner': [
        {
          question_text: `[${subCode} Advanced] What is the primary architectural benefit of loose coupling and high cohesion?`,
          option_a: 'Tighter cross-module side effects',
          option_b: 'Independent evolution, fault isolation, and clean unit testing',
          option_c: 'Single global mutable state',
          option_d: 'Higher cyclomatic complexity',
          correct_option: 'B',
          explanation: 'High cohesion + low coupling isolates change blast radius.',
          marks: 2,
        },
        {
          question_text: `[${subCode} Challenge] How does quantitative complexity analysis improve reliability in critical systems?`,
          option_a: 'Identifies independent execution paths needing targeted test coverage',
          option_b: 'Eliminates integration testing',
          option_c: 'Forces linear waterfall freezes',
          option_d: 'Reduces CPU clock frequency',
          correct_option: 'A',
          explanation: 'Independent path metrics reveal complex modules requiring deeper test suites.',
          marks: 2,
        },
      ],
    });
    setTestForm((prev) => ({ ...prev, learner_category: 'Slow Learner' }));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [testsRes, clsRes] = await Promise.all([
        LecturerService.getTests(),
        LecturerService.getAssignedClasses(),
      ]);
      setTests(testsRes || []);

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
      if (uniqueSubs.length && !testForm.subject_id) {
        setTestForm((prev) => ({ ...prev, subject_id: uniqueSubs[0].id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const activeCategory = testForm.learner_category || 'All';
  const activeQuestions = questionsByCategory[activeCategory] || [];

  const handleSelectBuilderCategory = (cat) => {
    setTestForm((prev) => ({ ...prev, learner_category: cat }));
    setQuestionsByCategory((prev) => ({
      ...prev,
      [cat]: prev[cat]?.length ? prev[cat] : [EMPTY_Q()],
    }));
  };

  const handleAddQuestion = () => {
    setQuestionsByCategory((prev) => ({
      ...prev,
      [activeCategory]: [...(prev[activeCategory] || []), EMPTY_Q()],
    }));
  };

  const handleQuestionChange = (index, field, value) => {
    setQuestionsByCategory((prev) => {
      const updated = [...(prev[activeCategory] || [])];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, [activeCategory]: updated };
    });
  };

  const handleRemoveQuestion = (index) => {
    if (activeQuestions.length <= 1) return;
    setQuestionsByCategory((prev) => ({
      ...prev,
      [activeCategory]: prev[activeCategory].filter((_, i) => i !== index),
    }));
  };

  const isQuestionValid = (q) =>
    q.question_text.trim() && q.option_a.trim() && q.option_b.trim() && q.option_c.trim() && q.option_d.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!testForm.subject_id) {
      setMessage({ type: 'error', text: 'Select one of your assigned subjects.' });
      return;
    }

    // Collect every category tab that has filled questions (allows publishing Slow, Average, Fast with separate questions at once!)
    const filledCategories = Object.entries(questionsByCategory)
      .map(([cat, qs]) => [cat, (qs || []).filter(isQuestionValid)])
      .filter(([, qs]) => qs.length > 0);

    if (filledCategories.length === 0) {
      setMessage({ type: 'error', text: 'Complete at least one MCQ question before publishing.' });
      return;
    }

    try {
      setSaving(true);
      for (const [cat, qs] of filledCategories) {
        const total = qs.reduce((acc, q) => acc + Number(q.marks || 2), 0);
        const titleSuffix =
          filledCategories.length > 1 && cat !== 'All' ? ` (${cat.replace(' Learner', '')})` : '';
        await LecturerService.createTest({
          title: `${testForm.title.trim()}${titleSuffix}`,
          subject_id: Number(testForm.subject_id),
          section: testForm.section,
          learner_category: cat,
          duration_minutes: Number(testForm.duration_minutes),
          passing_marks: Math.min(Number(testForm.passing_marks), total),
          total_marks: total,
          questions: qs,
        });
      }

      setShowModal(false);
      setMessage({
        type: 'success',
        text: `Published ${filledCategories.length} category-specific online MCQ test${filledCategories.length > 1 ? 's' : ''} successfully!`,
      });
      await loadAll();
      setTestForm({
        title: '',
        subject_id: assignedSubjects[0]?.id || '',
        section: 'All',
        learner_category: 'All',
        duration_minutes: 20,
        passing_marks: 5,
      });
      setQuestionsByCategory({
        All: [EMPTY_Q()],
        'Slow Learner': [EMPTY_Q()],
        'Average Learner': [EMPTY_Q()],
        'Fast Learner': [EMPTY_Q()],
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to publish test.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTest = async (id) => {
    if (!window.confirm('Delete this online test and its questions?')) return;
    try {
      await LecturerService.deleteTest(id);
      setMessage({ type: 'success', text: 'Online test deleted.' });
      await loadAll();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to delete test.' });
    }
  };

  const visibleTests = useMemo(() => {
    if (categoryFilter === 'Everything') return tests;
    return tests.filter((t) => (t.learner_category || 'All') === categoryFilter);
  }, [tests, categoryFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Category-Wise Online MCQ Tests</h2>
            <p className="text-sm text-slate-500">
              Author syllabus-pure online quizzes for Slow, Average, Fast, or All learners with separate question banks
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create Category Test</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[{ value: 'Everything', label: 'All Published Tests' }, ...CATEGORY_TABS].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setCategoryFilter(tab.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              categoryFilter === tab.value
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                : 'bg-white text-slate-600 border-pink-100 hover:border-pink-300'
            }`}
          >
            {tab.label}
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleTests.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                    {t.subject_code || 'VTU'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      CATEGORY_BADGE[t.learner_category || 'All'] || CATEGORY_BADGE.All
                    }`}
                  >
                    {t.learner_category || 'All'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500">Sec {t.section}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteTest(t.id)}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    title="Delete test"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
              <p className="text-xs font-semibold text-rose-600">{t.subject_name}</p>

              <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                <div className="p-2 rounded-xl bg-pink-50/50 border border-pink-100">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Questions</p>
                  <p className="text-sm font-extrabold text-slate-800">{t.questions_count}</p>
                </div>
                <div className="p-2 rounded-xl bg-pink-50/50 border border-pink-100">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Attempts</p>
                  <p className="text-sm font-extrabold text-slate-800">{t.attempts_count}</p>
                </div>
                <div className="p-2 rounded-xl bg-pink-50/50 border border-pink-100">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Avg Score</p>
                  <p className="text-sm font-extrabold text-emerald-600">{t.average_score}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-3xl border border-pink-100 shadow-2xl w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Create Category-Wise MCQ Test</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl hover:bg-pink-50 text-slate-400 hover:text-rose-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Test Title</label>
                <input
                  type="text"
                  required
                  value={testForm.title}
                  onChange={(e) => setTestForm({ ...testForm, title: e.target.value })}
                  placeholder="e.g. BCS501 Module 2 Requirements Engineering Quiz"
                  className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <CustomSelect
                  label="Assigned Subject (Strictly Scoped)"
                  value={String(testForm.subject_id)}
                  onChange={(val) => setTestForm({ ...testForm, subject_id: Number(val) })}
                  icon={BookOpen}
                  options={assignedSubjects.map((s) => ({
                    value: String(s.id),
                    label: s.name,
                    badge: s.code,
                  }))}
                />
                <CustomSelect
                  label="Target Section"
                  value={testForm.section}
                  onChange={(val) => setTestForm({ ...testForm, section: val })}
                  icon={Layers}
                  options={assignedSections.map((s) => ({
                    value: s,
                    label: s === 'All' ? 'All Assigned Sections' : `Section ${s}`,
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Duration (Minutes)</label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={testForm.duration_minutes}
                    onChange={(e) => setTestForm({ ...testForm, duration_minutes: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Passing Marks</label>
                  <input
                    type="number"
                    min={1}
                    value={testForm.passing_marks}
                    onChange={(e) => setTestForm({ ...testForm, passing_marks: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm border border-pink-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
              </div>

              {/* Learner Category Selector with Separate Questions per Category */}
              <div className="p-3.5 rounded-2xl bg-pink-50/60 border border-pink-100 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-rose-600" />
                    Learner Category &amp; Separate Question Bank
                  </span>
                  <button
                    type="button"
                    onClick={handleLoadSampleQuestions}
                    className="px-3 py-1 rounded-xl bg-white hover:bg-pink-100 text-rose-700 border border-pink-200 text-[11px] font-bold"
                  >
                    Fill Sample MCQs (Slow / Avg / Fast)
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CATEGORY_TABS.map((tab) => {
                    const count = (questionsByCategory[tab.value] || []).filter(isQuestionValid).length;
                    const isActive = activeCategory === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => handleSelectBuilderCategory(tab.value)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border text-center transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                            : 'bg-white text-slate-700 border-pink-200 hover:border-pink-400'
                        }`}
                      >
                        {tab.short}
                        {count > 0 ? ` (${count})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-800">
                    Questions for {activeCategory} ({activeQuestions.length})
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-3 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
                  >
                    + Add Question
                  </button>
                </div>

                {activeQuestions.map((q, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-pink-50/40 border border-pink-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-rose-700">
                        {activeCategory} • Question {idx + 1}
                      </span>
                      {activeQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(idx)}
                          className="text-xs text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Enter subject-specific question..."
                      value={q.question_text}
                      onChange={(e) => handleQuestionChange(idx, 'question_text', e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-pink-200 rounded-xl"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {['a', 'b', 'c', 'd'].map((opt) => (
                        <input
                          key={opt}
                          type="text"
                          placeholder={`Option ${opt.toUpperCase()}`}
                          value={q[`option_${opt}`]}
                          onChange={(e) => handleQuestionChange(idx, `option_${opt}`, e.target.value)}
                          className="px-3 py-1.5 text-xs bg-white border border-pink-200 rounded-lg"
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <CustomSelect
                        label="Correct Option"
                        size="sm"
                        value={q.correct_option}
                        onChange={(val) => handleQuestionChange(idx, 'correct_option', val)}
                        options={[
                          { value: 'A', label: 'Option A' },
                          { value: 'B', label: 'Option B' },
                          { value: 'C', label: 'Option C' },
                          { value: 'D', label: 'Option D' },
                        ]}
                      />
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Marks</label>
                        <input
                          type="number"
                          min={1}
                          value={q.marks}
                          onChange={(e) => handleQuestionChange(idx, 'marks', Number(e.target.value))}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-pink-200 rounded-xl"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-sm font-semibold shadow-md disabled:opacity-60"
                >
                  {saving ? 'Publishing...' : 'Publish Test(s)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
