import React, { useState, useEffect } from 'react';
import { LecturerService, StudentService, DEFAULT_VTU_SUBJECTS } from '../../services/api';
import { Save, Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { EmptyState, SkeletonPage } from '../../components/ui/EmptyState';

export const LecturerMarks = () => {
  const [section, setSection] = useState('A');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [marksGrid, setMarksGrid] = useState({});
  const [message, setMessage] = useState(null);
  const [subjects, setSubjects] = useState(DEFAULT_VTU_SUBJECTS.map((s) => s.name));
  const assessments = ['Test 1', 'Test 2', 'Test 3', 'Test 4'];

  useEffect(() => {
    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setSubjects(res.map((s) => s.name));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadStudents();
  }, [section]);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const res = await LecturerService.getStudents({ section });
      setStudents(res);
      if (res.length > 0) {
        selectStudent(res[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectStudent = (st) => {
    setSelectedStudent(st);
    const grid = {};
    st.marks_matrix?.forEach((m) => {
      grid[`${m.subject_name}_${m.assessment_name}`] = m.score;
    });
    setMarksGrid(grid);
  };

  const handleScoreChange = (sub, ass, val) => {
    const num = Math.min(100, Math.max(0, parseFloat(val) || 0));
    setMarksGrid((prev) => ({
      ...prev,
      [`${sub}_${ass}`]: num,
    }));
  };

  const handleSaveMarks = async () => {
    if (!selectedStudent) return;
    try {
      setSaving(true);
      const origLookup = {};
      selectedStudent.marks_matrix?.forEach((m) => {
        origLookup[`${m.subject_name}_${m.assessment_name}`] = m.score;
      });

      const changedList = [];
      subjects.forEach((sub) => {
        assessments.forEach((ass) => {
          const key = `${sub}_${ass}`;
          if (marksGrid[key] !== undefined && marksGrid[key] !== origLookup[key]) {
            changedList.push({
              student_id: selectedStudent.id,
              subject: sub,
              test: ass,
              score: marksGrid[key],
            });
          }
        });
      });

      if (changedList.length === 0) {
        setMessage({ type: 'success', text: 'No mark changes detected.' });
        return;
      }

      await Promise.all(changedList.map((item) => LecturerService.saveMarks(item)));
      setMessage({ type: 'success', text: `Saved ${changedList.length} updated mark(s) for ${selectedStudent.name}.` });
      loadStudents();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to update marks.' });
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.usn.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Marks entry</h2>
          <p className="text-sub text-ink-secondary">
            Record continuous assessment scores (0–100) across Tests 1–4.
          </p>
        </div>

        <div className="inline-flex items-center bg-white border border-line rounded p-0.5 self-start sm:self-auto">
          {['A', 'B', 'C'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSection(s)}
              className={`h-8 px-3.5 rounded-sm text-xs font-medium transition-colors duration-150 ${
                section === s ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Section {s}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div
          className={`px-4 py-2.5 rounded border text-sub ${
            message.type === 'success'
              ? 'bg-status-success-bg border-status-success-border text-status-success'
              : 'bg-status-danger-bg border-status-danger-border text-status-danger'
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <SkeletonPage />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Student List (1/3 width) */}
          <div className="lg:col-span-4 bg-white rounded-lg border border-line overflow-hidden flex flex-col max-h-[640px]">
            <div className="p-3 border-b border-line bg-surface-muted">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Filter by name or USN..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 bg-white border border-line-strong rounded text-sm focus:border-brand"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-line">
              {filteredStudents.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectStudent(st)}
                  className={`w-full px-3.5 py-2.5 text-left transition-colors duration-150 border-l-2 ${
                    selectedStudent?.id === st.id
                      ? 'bg-brand-tint border-brand'
                      : 'border-transparent hover:bg-surface-muted'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink text-sm truncate">{st.name}</span>
                    <span className="font-semibold text-xs text-ink tabular-nums">{st.overall_average}%</span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5 text-xs text-ink-secondary">
                    <span className="font-mono">{st.usn}</span>
                    <span>{st.category}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Marks Grid (2/3 width) */}
          <div className="lg:col-span-8 bg-white rounded-lg border border-line overflow-hidden">
            {selectedStudent ? (
              <>
                <div className="px-5 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-ink">{selectedStudent.name}</h3>
                    <p className="text-xs text-ink-secondary mt-0.5">
                      USN: <span className="font-mono font-medium text-ink">{selectedStudent.usn}</span> · Section{' '}
                      {selectedStudent.section} · Current average:{' '}
                      <strong className="text-ink tabular-nums">{selectedStudent.overall_average}%</strong>
                    </p>
                  </div>
                  <Button onClick={handleSaveMarks} disabled={saving}>
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save marks'}</span>
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-surface-muted border-b border-line text-xs text-ink-secondary font-semibold">
                      <tr>
                        <th className="px-4 py-2.5">Subject</th>
                        {assessments.map((ass) => (
                          <th key={ass} className="px-3 py-2.5 text-right">
                            {ass}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {subjects.map((sub) => (
                        <tr key={sub} className="hover:bg-surface-muted">
                          <td className="px-4 py-2.5 font-medium text-ink">{sub}</td>
                          {assessments.map((ass) => {
                            const val = marksGrid[`${sub}_${ass}`] ?? 0;
                            return (
                              <td key={ass} className="px-3 py-2 text-right">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.5"
                                  value={val}
                                  onChange={(e) => handleScoreChange(sub, ass, e.target.value)}
                                  className="w-16 h-8 text-right px-2 rounded border border-line-strong bg-white text-sm font-medium text-ink tabular-nums focus:border-brand"
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="px-5 py-3 bg-surface-muted border-t border-line text-xs text-ink-secondary flex items-center justify-between">
                  <span>Saving automatically recalculates learner classification and trend metrics.</span>
                  <span>Max score: 100</span>
                </div>
              </>
            ) : (
              <div className="p-8">
                <EmptyState message="Select a student from the list to view or edit assessment marks." />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LecturerMarks;
