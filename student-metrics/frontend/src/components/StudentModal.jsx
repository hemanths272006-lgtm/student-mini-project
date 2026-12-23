import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import { CategoryBadge } from './Badge';
import { StudentService, DEFAULT_VTU_SUBJECTS } from '../services/api';
import CustomSelect from './CustomSelect';

const TESTS = ["Test 1", "Test 2", "Test 3", "Test 4"];

export default function StudentModal({ isOpen, onClose, onSave, student = null }) {
  const isEdit = !!student;
  const [SUBJECTS, setSUBJECTS] = useState(DEFAULT_VTU_SUBJECTS.map((s) => s.name));

  const [formData, setFormData] = useState({
    usn: '',
    name: '',
    section: 'A',
    semester: 5,
    attendance: 85.0,
  });

  // Marks matrix: { [subjectName]: { "Test 1": 75, ... }, ... }
  const [marksMatrix, setMarksMatrix] = useState({});
  const [activeTestTab, setActiveTestTab] = useState('Test 1');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setSUBJECTS(res.map((s) => s.name));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (student) {
      setFormData({
        usn: student.usn || '',
        name: student.name || '',
        section: student.section || 'A',
        semester: student.semester || 5,
        attendance: student.attendance !== undefined ? student.attendance : 85.0,
      });

      // Populate existing marks if any
      const matrix = {};
      SUBJECTS.forEach((sub) => {
        matrix[sub] = {};
        TESTS.forEach((t) => {
          matrix[sub][t] = 65.0; // default fallback
        });
      });

      if (student.marks && Array.isArray(student.marks)) {
        student.marks.forEach((m) => {
          const sName = m.subject_name || m.subject;
          const tName = m.assessment_name || m.test;
          if (matrix[sName] && matrix[sName][tName] !== undefined) {
            matrix[sName][tName] = m.score;
          }
        });
      }
      setMarksMatrix(matrix);
    } else {
      // Fresh new student
      setFormData({
        usn: '',
        name: '',
        section: 'A',
        semester: 5,
        attendance: 85.0,
      });
      const matrix = {};
      SUBJECTS.forEach((sub) => {
        matrix[sub] = {};
        TESTS.forEach((t) => {
          matrix[sub][t] = 70.0;
        });
      });
      setMarksMatrix(matrix);
    }
    setError('');
  }, [student, isOpen, SUBJECTS]);

  if (!isOpen) return null;

  // Calculate live average
  let totalScore = 0;
  let count = 0;
  SUBJECTS.forEach((s) => {
    TESTS.forEach((t) => {
      const val = parseFloat(marksMatrix[s]?.[t]);
      if (!isNaN(val)) {
        totalScore += val;
        count += 1;
      }
    });
  });
  const liveAvg = count > 0 ? (totalScore / count).toFixed(1) : 0;
  let liveCategory = 'Slow Learner';
  if (liveAvg >= 75) liveCategory = 'Fast Learner';
  else if (liveAvg >= 50) liveCategory = 'Average Learner';

  const handleMarkChange = (subject, test, val) => {
    const num = parseFloat(val);
    setMarksMatrix((prev) => ({
      ...prev,
      [subject]: {
        ...prev[subject],
        [test]: isNaN(num) ? '' : num,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Please provide student name.');
      return;
    }
    if (!formData.usn.trim()) {
      setError('Please provide valid USN.');
      return;
    }
    if (formData.attendance < 0 || formData.attendance > 100) {
      setError('Attendance must be between 0% and 100%.');
      return;
    }

    // Flatten marks matrix to array of MarkItem
    const marksArray = [];
    for (const sub of SUBJECTS) {
      for (const t of TESTS) {
        const score = parseFloat(marksMatrix[sub]?.[t]);
        if (isNaN(score) || score < 0 || score > 100) {
          setError(`Invalid mark for ${sub} in ${t}. Score must be between 0 and 100.`);
          return;
        }
        marksArray.push({
          subject: sub,
          test: t,
          score: score,
        });
      }
    }

    setLoading(true);
    try {
      await onSave({
        ...formData,
        marks: marksArray,
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Error saving student');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="bg-white rounded-lg shadow-popover border border-line w-full max-w-3xl my-8 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="h-14 px-5 border-b border-line flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-ink">
              {isEdit ? 'Edit student details' : 'Add student'}
            </h3>
            <p className="text-xs text-ink-secondary">
              {isEdit ? `USN: ${student.usn}` : 'Register a student and enter assessment marks'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="p-3 bg-status-danger-bg border border-status-danger-border text-status-danger text-xs rounded flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Student Basic Information Grid */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-3">
              Student information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sub font-medium text-ink mb-1">
                  Student name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand transition-colors duration-150"
                />
              </div>

              <div>
                <label className="block text-sub font-medium text-ink mb-1">
                  USN *
                </label>
                <input
                  type="text"
                  required
                  disabled={isEdit}
                  placeholder="e.g. 1MS24CS201"
                  value={formData.usn}
                  onChange={(e) => setFormData({ ...formData, usn: e.target.value.toUpperCase() })}
                  className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand transition-colors duration-150 disabled:opacity-60 disabled:bg-surface-muted disabled:cursor-not-allowed uppercase font-mono"
                />
              </div>

              <div>
                <CustomSelect
                  label="Section *"
                  value={formData.section}
                  onChange={(val) => setFormData({ ...formData, section: val })}
                  options={[
                    { value: 'A', label: 'Section A' },
                    { value: 'B', label: 'Section B' },
                    { value: 'C', label: 'Section C' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-sub font-medium text-ink mb-1">
                  Semester
                </label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={formData.semester}
                  onChange={(e) => setFormData({ ...formData, semester: parseInt(e.target.value) || 4 })}
                  className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand transition-colors duration-150"
                />
              </div>

              <div>
                <label className="block text-sub font-medium text-ink mb-1">
                  Attendance (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={formData.attendance}
                  onChange={(e) => setFormData({ ...formData, attendance: parseFloat(e.target.value) || 0 })}
                  className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand transition-colors duration-150"
                />
              </div>

              {/* Live Classification Summary */}
              <div className="bg-surface-muted border border-line rounded-lg px-3.5 py-2.5 flex flex-col justify-center">
                <span className="text-xs font-medium text-ink-secondary">Computed category</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-base font-semibold text-ink tabular-nums">{liveAvg}%</span>
                  <CategoryBadge category={liveCategory} size="sm" />
                </div>
              </div>
            </div>
          </div>

          {/* Marks Entry Section */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Assessment marks (out of 100)
              </h4>
              <div className="flex gap-1 bg-surface-muted border border-line p-0.5 rounded">
                {TESTS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTestTab(t)}
                    className={`h-7 px-2.5 text-xs font-medium rounded-sm transition-colors duration-150 ${
                      activeTestTab === t
                        ? 'bg-brand text-white'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-surface-muted border border-line rounded-lg p-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {SUBJECTS.map((sub) => {
                  const currentScore = marksMatrix[sub]?.[activeTestTab] ?? 70;
                  return (
                    <div key={sub} className="bg-white p-3 rounded border border-line">
                      <label className="block text-xs font-medium text-ink-secondary mb-1 truncate">
                        {sub}
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="100"
                          value={currentScore}
                          onChange={(e) => handleMarkChange(sub, activeTestTab, e.target.value)}
                          className="w-full h-9 px-3 pr-12 text-sm font-medium text-ink bg-white border border-line-strong rounded focus:border-brand tabular-nums"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-ink-muted">/ 100</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-surface-muted border-t border-line flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 text-sub font-medium text-ink bg-white border border-line-strong rounded hover:bg-surface-muted transition-colors duration-150"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="h-9 inline-flex items-center gap-1.5 px-4 text-sub font-medium text-white bg-brand hover:bg-brand-hover rounded transition-colors duration-150 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving...' : isEdit ? 'Save changes' : 'Create student'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

