import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { StudentPortalService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  SkeletonTable,
  StatBlock,
  StatRow,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '../../components/ui';

export const StudentOnlineTests = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const takeTestId = searchParams.get('take');
  const reviewTestId = searchParams.get('review');

  const [tests, setTests] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [historyData, setHistoryData] = useState({ history: [], subject_summary: [] });
  const [activeTab, setActiveTab] = useState('tests');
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
      [qId]: option,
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

  const subjectCards = useMemo(() => {
    return subjects.filter((s) =>
      ['BCS501', 'BCS502', 'BCS503', 'BCSL504', 'BRMK557', 'BCS508', 'BCS515x'].includes(s.code)
    );
  }, [subjects]);

  // 1. ACTIVE TEST TAKING VIEW (One question per screen + fixed top timer + plain radio options)
  if (activeTest) {
    const questions = activeTest.questions || [];
    const currentQ = questions[currentQIndex];
    const answeredCount = Object.keys(answers).length;
    const progressPct = questions.length > 0 ? Math.round(((currentQIndex + 1) / questions.length) * 100) : 0;

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Sticky Top Assessment Bar */}
        <div className="sticky top-14 z-10 bg-surface border border-line rounded-lg px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge tone="brand">{activeTest.subject_code || 'VTU'}</Badge>
              <span className="text-xs font-medium text-ink-secondary truncate">
                {activeTest.subject_name}
              </span>
            </div>
            <h2 className="text-base font-semibold text-ink mt-1 truncate">{activeTest.title}</h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-mono text-sm font-semibold tabular-nums ${
                timeLeft < 300
                  ? 'bg-status-danger-bg border-status-danger-border text-status-danger'
                  : 'bg-app border-line text-ink'
              }`}
              aria-label="Remaining time"
            >
              <Clock className="w-4 h-4" />
              <span>{formatTimer(timeLeft)}</span>
            </div>

            <Button onClick={handleSubmitTest} disabled={isSubmitting}>
              {isSubmitting ? 'Evaluating...' : 'Submit assessment'}
            </Button>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="bg-surface border border-line rounded-lg px-5 py-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-ink-secondary">
            <span className="font-medium text-ink">
              Question {currentQIndex + 1} of {questions.length}
            </span>
            <span>
              Answered {answeredCount} of {questions.length}
            </span>
          </div>
          <div className="w-full h-1.5 bg-app rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              const isCurrent = idx === currentQIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentQIndex(idx)}
                  className={`w-7 h-7 rounded text-xs font-medium border transition-colors ${
                    isCurrent
                      ? 'bg-brand text-white border-brand'
                      : isAnswered
                      ? 'bg-status-success-bg text-status-success border-status-success-border'
                      : 'bg-white text-ink-secondary border-line hover:bg-app'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Single Question Card with Plain Radio Options */}
        {currentQ && (
          <Card>
            <CardBody className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Question {currentQIndex + 1}
                </span>
                <Badge tone="neutral">{currentQ.marks} marks</Badge>
              </div>

              <h3 className="text-base font-medium text-ink leading-relaxed">
                {currentQ.question_text}
              </h3>

              <fieldset className="space-y-2.5">
                <legend className="sr-only">Answer choices for question {currentQIndex + 1}</legend>
                {['A', 'B', 'C', 'D'].map((optKey) => {
                  const text = currentQ[`option_${optKey.toLowerCase()}`];
                  const isSelected = answers[currentQ.id] === optKey;
                  return (
                    <label
                      key={optKey}
                      className={`flex items-center gap-3 p-3.5 rounded border cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-brand-tint border-brand'
                          : 'bg-white border-line hover:bg-app'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQ.id}`}
                        value={optKey}
                        checked={isSelected}
                        onChange={() => handleSelectOption(currentQ.id, optKey)}
                        className="w-4 h-4 accent-[#1F4E8C] shrink-0"
                      />
                      <span className="text-xs font-semibold text-ink-secondary w-4 shrink-0">
                        {optKey}.
                      </span>
                      <span className="text-body text-ink">{text}</span>
                    </label>
                  );
                })}
              </fieldset>

              <div className="flex items-center justify-between pt-4 border-t border-line">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentQIndex === 0}
                  onClick={() => setCurrentQIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </Button>

                {currentQIndex < questions.length - 1 ? (
                  <Button
                    type="button"
                    onClick={() => setCurrentQIndex((i) => Math.min(questions.length - 1, i + 1))}
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button type="button" onClick={handleSubmitTest} disabled={isSubmitting}>
                    <CheckCircle2 className="w-4 h-4" />
                    Finish & submit
                  </Button>
                )}
              </div>
            </CardBody>
          </Card>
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
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="brand">{testResult.subject_code || 'VTU'}</Badge>
              <span className="text-xs font-medium text-ink-secondary">{testResult.subject_name}</span>
            </div>
            <h2 className="text-xl font-semibold text-ink mt-1">{testResult.title}</h2>
          </div>

          <Button
            variant="secondary"
            onClick={() => {
              setTestResult(null);
              setSearchParams({});
            }}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to subject tests
          </Button>
        </div>

        <StatRow cols={4}>
          <StatBlock
            label="Score"
            value={`${testResult.score} / ${testResult.total_marks}`}
            delta="Evaluated"
          />
          <StatBlock
            label="Percentage"
            value={`${testResult.percentage}%`}
            delta={testResult.passed ? 'Passed' : 'Needs review'}
            deltaTone={testResult.passed ? 'success' : 'danger'}
          />
          <StatBlock label="Correct answers" value={correctCount} deltaTone="success" />
          <StatBlock label="Incorrect answers" value={incorrectCount} deltaTone="danger" />
        </StatRow>

        <div className="space-y-3">
          {breakdown.map((q, idx) => (
            <Card key={q.question_id || idx}>
              <CardBody className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-body font-semibold text-ink">
                    Q{idx + 1}. {q.question_text}
                  </h4>
                  <Badge tone={q.is_correct ? 'success' : 'danger'}>
                    {q.is_correct ? (
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                    ) : (
                      <XCircle className="w-3 h-3 mr-1" />
                    )}
                    {q.marks_awarded}/{q.max_marks}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {['A', 'B', 'C', 'D'].map((opt) => {
                    const isChosen = q.chosen_option === opt;
                    const isCorrectOpt = q.correct_option === opt;
                    return (
                      <div
                        key={opt}
                        className={`p-2.5 rounded border flex items-center justify-between gap-2 ${
                          isCorrectOpt
                            ? 'bg-status-success-bg border-status-success-border text-status-success font-medium'
                            : isChosen && !q.is_correct
                            ? 'bg-status-danger-bg border-status-danger-border text-status-danger'
                            : 'bg-app border-line text-ink-secondary'
                        }`}
                      >
                        <span>
                          <strong>{opt}.</strong> {q[`option_${opt.toLowerCase()}`]}
                        </span>
                        {isCorrectOpt && <Check className="w-3.5 h-3.5 shrink-0" />}
                        {isChosen && !isCorrectOpt && <X className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <p className="text-xs text-ink-secondary bg-app px-3 py-2 rounded border border-line">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // 3. SUBJECT-FILTERED TEST DIRECTORY + ATTEMPT HISTORY VIEW
  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Online MCQ tests</h2>
          <p className="text-sub text-ink-secondary">
            Every assessment contains questions strictly from its assigned VTU syllabus subject.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-60">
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

          <div className="inline-flex items-center bg-white border border-line rounded p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('tests')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                activeTab === 'tests' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Subject tests ({tests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'history' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Attempts ({historyData.history?.length || 0})
            </button>
          </div>
        </div>
      </div>

      {/* Subject Filter Chips */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedSubjectId('')}
          className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
            selectedSubjectId === ''
              ? 'bg-brand text-white border-brand'
              : 'bg-white text-ink-secondary border-line hover:bg-app'
          }`}
        >
          All subjects
        </button>
        {subjectCards.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedSubjectId(String(s.id))}
            className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
              String(selectedSubjectId) === String(s.id)
                ? 'bg-brand text-white border-brand'
                : 'bg-white text-ink-secondary border-line hover:bg-app'
            }`}
          >
            {s.code} · {s.name}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="px-4 py-2.5 rounded border border-status-danger-border bg-status-danger-bg text-status-danger text-sub flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : activeTab === 'history' ? (
        <div className="space-y-5">
          {historyData.subject_summary?.length > 0 && (
            <TableContainer>
              <Table>
                <Thead>
                  <tr>
                    <Th>Code</Th>
                    <Th>Subject</Th>
                    <Th align="right">Attempts</Th>
                    <Th align="right">Average</Th>
                    <Th align="right">Best score</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {historyData.subject_summary.map((ss) => (
                    <Tr key={ss.subject_id}>
                      <Td>
                        <Badge tone="brand">{ss.subject_code}</Badge>
                      </Td>
                      <Td className="font-medium text-ink">{ss.subject_name}</Td>
                      <Td align="right" className="font-mono text-ink-secondary">{ss.attempts}</Td>
                      <Td align="right" className="font-mono font-medium text-ink">{ss.avg_percentage}%</Td>
                      <Td align="right" className="font-mono font-semibold text-status-success">{ss.best_percentage}%</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          )}

          <Card>
            <CardHeader title="Attempt history" />
            {(historyData.history || []).length === 0 ? (
              <CardBody>
                <EmptyState message="No test attempts recorded yet." />
              </CardBody>
            ) : (
              <TableContainer className="border-0 rounded-none">
                <Table>
                  <Thead>
                    <tr>
                      <Th>Subject</Th>
                      <Th>Test title</Th>
                      <Th align="right">Score</Th>
                      <Th align="right">Percentage</Th>
                      <Th>Status</Th>
                      <Th>Submitted</Th>
                      <Th align="right">Action</Th>
                    </tr>
                  </Thead>
                  <Tbody>
                    {(historyData.history || []).map((h) => (
                      <Tr key={h.attempt_id}>
                        <Td>
                          <Badge tone="brand">{h.subject_code}</Badge>
                        </Td>
                        <Td className="font-medium text-ink">{h.test_title}</Td>
                        <Td align="right" className="font-mono">{h.score} / {h.total_marks}</Td>
                        <Td align="right" className="font-mono font-medium">{h.percentage}%</Td>
                        <Td>
                          <Badge tone={h.passed ? 'success' : 'danger'}>
                            {h.passed ? 'Passed' : 'Failed'}
                          </Badge>
                        </Td>
                        <Td className="text-xs text-ink-secondary">
                          {new Date(h.submitted_at).toLocaleString()}
                        </Td>
                        <Td align="right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSearchParams({ review: h.test_id })}
                          >
                            Review answers
                          </Button>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </TableContainer>
            )}
          </Card>
        </div>
      ) : tests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          message="No online tests available for the selected subject right now."
        />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>Subject</Th>
                <Th>Test title</Th>
                <Th align="right">Questions</Th>
                <Th align="right">Duration</Th>
                <Th>Latest result</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {tests.map((t) => (
                <Tr key={t.id}>
                  <Td>
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">{t.subject_code || 'VTU'}</Badge>
                      <span className="text-xs text-ink-secondary hidden xl:inline truncate max-w-[140px]">
                        {t.subject_name}
                      </span>
                    </div>
                  </Td>
                  <Td>
                    <div className="font-medium text-ink">{t.title}</div>
                    <div className="text-xs text-ink-secondary">Section {t.section} · {t.total_marks} marks</div>
                  </Td>
                  <Td align="right" className="font-mono text-ink-secondary">{t.question_count}</Td>
                  <Td align="right" className="font-mono text-ink-secondary">{t.duration_minutes} min</Td>
                  <Td>
                    {t.has_attempted ? (
                      <Badge tone={t.passed ? 'success' : 'warning'}>
                        {t.score}/{t.total_marks} ({t.percentage}%) · {t.attempts_count}x
                      </Badge>
                    ) : (
                      <span className="text-xs text-ink-muted">Not attempted</span>
                    )}
                  </Td>
                  <Td align="right">
                    <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant={t.has_attempted ? 'secondary' : 'primary'}
                        onClick={() => setSearchParams({ take: t.id })}
                      >
                        {t.has_attempted ? <RotateCcw className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                        {t.has_attempted ? 'Retake' : 'Start test'}
                      </Button>
                      {t.has_attempted && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSearchParams({ review: t.id })}
                        >
                          Results
                        </Button>
                      )}
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
};
