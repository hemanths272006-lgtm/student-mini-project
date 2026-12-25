import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { StudentPortalService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import {
  ClipboardList, Clock, CheckCircle2, XCircle, AlertCircle, BookOpen,
  ArrowRight, ArrowLeft, Award, RotateCcw, History, BarChart3
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';

export const StudentOnlineTests = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const takeTestId = searchParams.get('take');
  const reviewTestId = searchParams.get('review');

  const [tests, setTests] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [historyData, setHistoryData] = useState({ history: [], subject_summary: [] });
  const [activeTab, setActiveTab] = useState('tests'); // 'tests' | 'history'
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Active Test State
  const [activeTest, setActiveTest] = useState(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Results State
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadTestsAndHistory();
  }, [selectedSubjectId]);

  useEffect(() => {
    if (takeTestId) {
      startTakingTest(parseInt(takeTestId, 10));
    } else if (reviewTestId) {
      loadReviewTest(parseInt(reviewTestId, 10));
    } else {
      setActiveTest(null);
      setTestResult(null);
    }
  }, [takeTestId, reviewTestId]);

  useEffect(() => {
    if (!activeTest || timeLeft <= 0 || testResult) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTest, timeLeft, testResult]);

  const loadTestsAndHistory = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = selectedSubjectId ? { subject_id: Number(selectedSubjectId) } : {};
      const [testsRes, histRes] = await Promise.all([
        StudentPortalService.getTests(params),
        StudentPortalService.getTestHistory(params),
      ]);
      setTests(testsRes || []);
      setHistoryData(histRes || { history: [], subject_summary: [] });
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load subject online tests.');
    } finally {
      setLoading(false);
    }
  };

  const startTakingTest = async (id) => {
    try {
      setLoading(true);
      setErrorMsg('');
      const data = await StudentPortalService.getTestDetails(id);
      setActiveTest(data);
      setCurrentQIndex(0);
      setAnswers({});
      setTimeLeft((data.duration_minutes || 20) * 60);
      setTestResult(null);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Cannot access this test.');
      setSearchParams({});
    } finally {
      setLoading(false);
    }
  };

  const loadReviewTest = async (id) => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await StudentPortalService.getTestResults(id);
      setTestResult(res);
      setActiveTest(null);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Test results not found.');
      setSearchParams({});
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (qId, option) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: option
    }));
  };

  const handleAutoSubmit = () => {
    handleSubmitTest();
  };

  const handleSubmitTest = async () => {
    if (!activeTest) return;
    try {
      setIsSubmitting(true);
      const res = await StudentPortalService.submitTest(activeTest.id, answers);
      setTestResult(res);
      setActiveTest(null);
      await loadTestsAndHistory();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Error submitting test.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Subjects that actually have tests available or belong to VTU syllabus
  const subjectCards = useMemo(() => {
    return subjects.filter((s) =>
      ['BCS501', 'BCS502', 'BCS503', 'BCSL504', 'BRMK557', 'BCS508', 'BCS515x'].includes(s.code)
    );
  }, [subjects]);

  // 1. ACTIVE TEST TAKING VIEW
  if (activeTest) {
    const questions = activeTest.questions || [];
    const currentQ = questions[currentQIndex];
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white p-5 rounded-2xl border border-pink-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-10">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-gradient-to-r from-pink-500 to-rose-500 text-white">
                {activeTest.subject_code || 'VTU'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-pink-50 text-rose-700 border border-pink-200">
                {activeTest.learner_category || 'All'}
              </span>
              <span className="text-xs font-semibold text-rose-700">
                {activeTest.subject_name} (Strictly Subject-Specific)
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-1">{activeTest.title}</h2>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-base font-bold border ${
                timeLeft < 300
                  ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
                  : 'bg-pink-50 text-rose-700 border-pink-200'
              }`}
            >
              <Clock className="w-5 h-5" />
              <span>{formatTimer(timeLeft)}</span>
            </div>

            <button
              type="button"
              onClick={handleSubmitTest}
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:opacity-95 text-white rounded-xl text-sm font-bold shadow-md disabled:opacity-50"
            >
              {isSubmitting ? 'Evaluating...' : 'Submit Assessment'}
            </button>
          </div>
        </div>

        {/* Question Palette */}
        <div className="bg-white p-4 rounded-2xl border border-pink-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              const isCurrent = idx === currentQIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentQIndex(idx)}
                  className={`w-9 h-9 rounded-xl text-xs font-bold border transition-all ${
                    isCurrent
                      ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                      : isAnswered
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-slate-600 border-pink-200 hover:bg-pink-50'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-bold text-slate-500">
            Answered: {answeredCount} / {questions.length}
          </span>
        </div>

        {currentQ && (
          <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 bg-pink-50 px-3 py-1 rounded-full border border-pink-200">
                Question {currentQIndex + 1} of {questions.length}
              </span>
              <span className="text-xs font-bold text-slate-500">{currentQ.marks} Marks</span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
              {currentQ.question_text}
            </h3>

            <div className="space-y-3">
              {['A', 'B', 'C', 'D'].map((optKey) => {
                const text = currentQ[`option_${optKey.toLowerCase()}`];
                const isSelected = answers[currentQ.id] === optKey;
                return (
                  <button
                    key={optKey}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, optKey)}
                    className={`w-full flex items-center gap-3 p-4 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-gradient-to-r from-pink-50 to-rose-50 border-pink-400 ring-2 ring-pink-400/30 shadow-xs'
                        : 'bg-white border-pink-100 hover:border-pink-300 hover:bg-pink-50/30'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        isSelected
                          ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white'
                          : 'bg-pink-50 text-rose-700 border border-pink-200'
                      }`}
                    >
                      {optKey}
                    </span>
                    <span className="text-sm font-medium text-slate-800">{text}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-pink-100">
              <button
                type="button"
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-pink-200 text-xs font-bold text-slate-700 hover:bg-pink-50 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>

              {currentQIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentQIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow-sm"
                >
                  Next Question <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitTest}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                >
                  Finish & Grade Test <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. TEST EVALUATION / RESULTS REVIEW VIEW
  if (testResult) {
    const breakdown = testResult.breakdown || [];
    const correctCount =
      testResult.correct_count ?? breakdown.filter((b) => b.is_correct).length;
    const incorrectCount =
      testResult.incorrect_count ?? breakdown.filter((b) => !b.is_correct).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-pink-100 p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-pink-100 pb-5">
            <div>
              <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold">
                {testResult.subject_code || 'VTU'} • {testResult.subject_name}
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-1.5">{testResult.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Auto-evaluated submission breakdown
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setTestResult(null);
                setSearchParams({});
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Subject Tests
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
            <div className="p-4 rounded-2xl bg-pink-50/60 border border-pink-200">
              <p className="text-[11px] font-bold uppercase text-slate-400">Score</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {testResult.score} / {testResult.total_marks}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-pink-50/60 border border-pink-200">
              <p className="text-[11px] font-bold uppercase text-slate-400">Percentage</p>
              <p className={`text-2xl font-extrabold mt-1 ${testResult.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                {testResult.percentage}%
              </p>
              <span className="text-[11px] font-bold text-slate-500">
                {testResult.passed ? 'PASSED' : 'NEEDS REVIEW'}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <p className="text-[11px] font-bold uppercase text-emerald-700">Correct Answers</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{correctCount}</p>
            </div>
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200">
              <p className="text-[11px] font-bold uppercase text-rose-700">Incorrect Answers</p>
              <p className="text-2xl font-extrabold text-rose-700 mt-1">{incorrectCount}</p>
            </div>
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-4">
          {breakdown.map((q, idx) => (
            <div
              key={q.question_id || idx}
              className={`bg-white rounded-2xl border p-5 shadow-xs space-y-3 ${
                q.is_correct ? 'border-emerald-200' : 'border-rose-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-sm font-bold text-slate-900">
                  Q{idx + 1}. {q.question_text}
                </h4>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                    q.is_correct
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {q.is_correct ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  {q.marks_awarded}/{q.max_marks}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {['A', 'B', 'C', 'D'].map((opt) => {
                  const isChosen = q.chosen_option === opt;
                  const isCorrectOpt = q.correct_option === opt;
                  return (
                    <div
                      key={opt}
                      className={`p-2.5 rounded-xl border font-medium ${
                        isCorrectOpt
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                          : isChosen && !q.is_correct
                          ? 'bg-rose-50 border-rose-300 text-rose-900'
                          : 'bg-slate-50/70 border-slate-200 text-slate-600'
                      }`}
                    >
                      <b>{opt}.</b> {q[`option_${opt.toLowerCase()}`]}
                      {isCorrectOpt && ' ✓'}
                      {isChosen && !isCorrectOpt && ' ✗ (Your Choice)'}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <p className="text-xs text-slate-600 bg-pink-50/50 p-3 rounded-xl border border-pink-100">
                  <b>Explanation:</b> {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. SUBJECT-FILTERED TEST DIRECTORY + ATTEMPT HISTORY VIEW
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Subject-Specific Online MCQ Tests</h2>
            <p className="text-sm text-slate-500">
              Select a VTU subject below — every test contains questions exclusively from that subject’s syllabus
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-64">
            <CustomSelect
              value={selectedSubjectId}
              onChange={setSelectedSubjectId}
              icon={BookOpen}
              clearable
              placeholder="All Enrolled Subjects"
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

          <div className="flex items-center bg-pink-50/70 p-1 rounded-xl border border-pink-200/80">
            <button
              type="button"
              onClick={() => setActiveTab('tests')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'tests'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-rose-700'
              }`}
            >
              Subject Tests ({tests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                activeTab === 'history'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-rose-700'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Attempt History ({historyData.history?.length || 0})
            </button>
          </div>
        </div>
      </div>

      {/* Subject Quick Selector Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedSubjectId('')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
            selectedSubjectId === ''
              ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
              : 'bg-white text-slate-600 border-pink-100 hover:border-pink-300'
          }`}
        >
          All Subjects
        </button>
        {subjectCards.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedSubjectId(String(s.id))}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              String(selectedSubjectId) === String(s.id)
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white border-transparent shadow-sm'
                : 'bg-white text-slate-700 border-pink-100 hover:border-pink-300'
            }`}
          >
            {s.code} • {s.name}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-pink-100">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : activeTab === 'history' ? (
        <div className="space-y-5">
          {/* Subject-wise Test Performance */}
          {historyData.subject_summary?.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {historyData.subject_summary.map((ss) => (
                <div key={ss.subject_id} className="bg-white rounded-2xl border border-pink-100 p-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-pink-50 text-rose-700 border border-pink-200 text-[11px] font-bold">
                      {ss.subject_code}
                    </span>
                    <span className="text-xs font-bold text-slate-400">{ss.attempts} attempts</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-2">{ss.subject_name}</h4>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="text-slate-500">Avg: <b>{ss.avg_percentage}%</b></span>
                    <span className="text-emerald-600 font-bold">Best: {ss.best_percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-pink-100 p-6 shadow-sm overflow-x-auto">
            <h3 className="text-base font-bold text-slate-900 mb-4">Attempt History</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-pink-100 text-left text-xs uppercase text-slate-400">
                  <th className="py-3 px-3">Subject</th>
                  <th className="py-3 px-3">Test Title</th>
                  <th className="py-3 px-3">Score</th>
                  <th className="py-3 px-3">Percentage</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Submitted At</th>
                  <th className="py-3 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-50">
                {(historyData.history || []).map((h) => (
                  <tr key={h.attempt_id} className="hover:bg-pink-50/40">
                    <td className="py-3 px-3 font-bold text-rose-700 text-xs">{h.subject_code}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{h.test_title}</td>
                    <td className="py-3 px-3 font-bold">{h.score} / {h.total_marks}</td>
                    <td className="py-3 px-3 font-bold">{h.percentage}%</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          h.passed
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {h.passed ? 'Passed' : 'Failed'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500">
                      {new Date(h.submitted_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => setSearchParams({ review: h.test_id })}
                        className="text-xs font-bold text-rose-600 hover:underline"
                      >
                        Review Answers
                      </button>
                    </td>
                  </tr>
                ))}
                {!historyData.history?.length && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No test attempts recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tests.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-2xl border border-pink-100 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-bold">
                      {t.subject_code || 'VTU'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-pink-50 text-rose-700 border border-pink-200 text-[10px] font-bold">
                      {t.learner_category || 'All'}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Section {t.section}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">{t.title}</h3>
                <p className="text-xs font-semibold text-rose-600">{t.subject_name}</p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-pink-500" /> {t.duration_minutes} mins
                  </span>
                  <span>• {t.question_count} MCQs</span>
                  <span>• {t.total_marks} Marks</span>
                </div>

                {t.has_attempted && (
                  <div className="p-3 rounded-xl bg-pink-50/70 border border-pink-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Latest: <b>{t.score}/{t.total_marks}</b> ({t.percentage}%)
                    </span>
                    <span className={`font-bold ${t.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {t.attempts_count} attempt{t.attempts_count > 1 ? 's' : ''}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-pink-50 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSearchParams({ take: t.id })}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold shadow-sm hover:opacity-95"
                >
                  {t.has_attempted ? <RotateCcw className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                  <span>{t.has_attempted ? 'Retake Test' : 'Start Test'}</span>
                </button>
                {t.has_attempted && (
                  <button
                    type="button"
                    onClick={() => setSearchParams({ review: t.id })}
                    className="px-3.5 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold"
                  >
                    Results
                  </button>
                )}
              </div>
            </div>
          ))}
          {tests.length === 0 && (
            <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-pink-100 text-slate-400">
              No online tests available for the selected subject right now.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
