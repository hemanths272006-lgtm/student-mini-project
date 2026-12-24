import React, { useState, useEffect } from 'react';
import { LecturerService } from '../../services/api';
import { Plus, Trash2, BookOpen, Layers } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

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

export const LecturerTests = () => {
  const [tests, setTests] = useState([]);
  const [assignedSubjects, setAssignedSubjects] = useState([]);
  const [assignedSections, setAssignedSections] = useState(['All', 'A', 'B', 'C']);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [testForm, setTestForm] = useState({
    title: '',
    subject_id: '',
    section: 'All',
    duration_minutes: 20,
    total_marks: 10,
    passing_marks: 5,
    questions: [EMPTY_Q()],
  });
  const [message, setMessage] = useState(null);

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

  const handleAddQuestion = () => {
    setTestForm((prev) => ({
      ...prev,
      questions: [...prev.questions, EMPTY_Q()],
    }));
  };

  const handleQuestionChange = (index, field, value) => {
    const updated = [...testForm.questions];
    updated[index][field] = value;
    setTestForm({ ...testForm, questions: updated });
  };

  const handleRemoveQuestion = (index) => {
    if (testForm.questions.length <= 1) return;
    setTestForm({ ...testForm, questions: testForm.questions.filter((_, i) => i !== index) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!testForm.subject_id) {
      setMessage({ type: 'error', text: 'Select one of your assigned subjects.' });
      return;
    }
    try {
      const total = testForm.questions.reduce((acc, q) => acc + Number(q.marks || 2), 0);
      await LecturerService.createTest({
        ...testForm,
        subject_id: Number(testForm.subject_id),
        total_marks: total,
      });
      setShowModal(false);
      setMessage({ type: 'success', text: 'Online test published.' });
      await loadAll();
      setTestForm({
        title: '',
        subject_id: assignedSubjects[0]?.id || '',
        section: 'All',
        duration_minutes: 20,
        total_marks: 10,
        passing_marks: 5,
        questions: [EMPTY_Q()],
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to publish test.' });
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Online MCQ tests</h2>
          <p className="text-sub text-ink-secondary">
            Publish subject-specific online assessments strictly scoped to your assigned courses.
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4" />
          <span>Create test</span>
        </Button>
      </div>

      {message && (
        <div
          className={`px-4 py-2.5 rounded border text-sub flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-status-success-bg border-status-success-border text-status-success'
              : 'bg-status-danger-bg border-status-danger-border text-status-danger'
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : tests.length === 0 ? (
        <EmptyState
          message="No online tests have been created for your assigned subjects."
          actionLabel="Create test"
          onAction={() => setShowModal(true)}
        />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>Test title</Th>
                <Th>Subject</Th>
                <Th>Section</Th>
                <Th align="right">Questions</Th>
                <Th align="right">Attempts</Th>
                <Th align="right">Avg score</Th>
                <Th align="right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {tests.map((t) => (
                <Tr key={t.id}>
                  <Td>
                    <div className="font-medium text-ink">{t.title}</div>
                    <div className="text-xs text-ink-secondary">{t.subject_name}</div>
                  </Td>
                  <Td><Badge tone="brand">{t.subject_code || 'VTU'}</Badge></Td>
                  <Td><Badge tone="neutral">Sec {t.section}</Badge></Td>
                  <Td numeric>{t.questions_count}</Td>
                  <Td numeric>{t.attempts_count}</Td>
                  <Td numeric className="font-semibold text-ink">{t.average_score}</Td>
                  <Td align="right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteTest(t.id)}
                      className="hover:text-status-danger hover:bg-status-danger-bg"
                      aria-label={`Delete ${t.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create subject test"
        subtitle="Questions are strictly restricted to the selected subject"
        maxWidth="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" form="create-test-form">Publish test</Button>
          </>
        }
      >
        <form id="create-test-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-sub font-medium text-ink">Test title *</label>
            <input
              type="text"
              required
              value={testForm.title}
              onChange={(e) => setTestForm({ ...testForm, title: e.target.value })}
              placeholder="e.g. BCS501 Module 2 Requirements Quiz"
              className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              label="Assigned subject"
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
              label="Target section"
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
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Duration (minutes)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={testForm.duration_minutes}
                onChange={(e) => setTestForm({ ...testForm, duration_minutes: Number(e.target.value) })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Passing marks</label>
              <input
                type="number"
                min={1}
                value={testForm.passing_marks}
                onChange={(e) => setTestForm({ ...testForm, passing_marks: Number(e.target.value) })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sub font-semibold text-ink">
                MCQ questions ({testForm.questions.length})
              </h4>
              <Button variant="secondary" size="sm" onClick={handleAddQuestion}>
                + Add question
              </Button>
            </div>

            {testForm.questions.map((q, idx) => (
              <div key={idx} className="p-3.5 rounded-lg bg-surface-muted border border-line space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Question {idx + 1}</span>
                  {testForm.questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="text-xs text-status-danger hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Question text..."
                  value={q.question_text}
                  onChange={(e) => handleQuestionChange(idx, 'question_text', e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
                />
                <div className="grid grid-cols-2 gap-2">
                  {['a', 'b', 'c', 'd'].map((opt) => (
                    <input
                      key={opt}
                      type="text"
                      required
                      placeholder={`Option ${opt.toUpperCase()}`}
                      value={q[`option_${opt}`]}
                      onChange={(e) => handleQuestionChange(idx, `option_${opt}`, e.target.value)}
                      className="h-8 px-2.5 text-xs bg-white border border-line-strong rounded focus:border-brand"
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <CustomSelect
                    label="Correct option"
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
                  <div className="space-y-1">
                    <label className="block text-sub font-medium text-ink">Marks</label>
                    <input
                      type="number"
                      min={1}
                      value={q.marks}
                      onChange={(e) => handleQuestionChange(idx, 'marks', Number(e.target.value))}
                      className="w-full h-8 px-2.5 text-xs bg-white border border-line-strong rounded focus:border-brand"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default LecturerTests;
