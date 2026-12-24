import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import CustomSelect from '../components/CustomSelect';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { CategoryBadge, TrendBadge } from '../components/Badge';
import { StudentService, DEFAULT_VTU_SUBJECTS } from '../services/api';
import { Button } from '../components/ui/Button';
import { SkeletonPage } from '../components/ui/EmptyState';

const TEST_LIST = ['Test 1', 'Test 2', 'Test 3', 'Test 4'];

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: '6px',
  boxShadow: 'none',
  fontSize: '12px',
  color: '#111827',
};

export default function StudentReport() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [allStudents, setAllStudents] = useState([]);
  const [subjectList, setSubjectList] = useState(DEFAULT_VTU_SUBJECTS.map((s) => s.name));

  const fetchReport = async (studentId) => {
    setLoading(true);
    setError('');
    try {
      const data = await StudentService.getReport(studentId);
      setStudent(data);
    } catch (err) {
      setError('Failed to fetch student report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const targetId = id || '1';
    fetchReport(targetId);

    StudentService.getStudents({ limit: 180 })
      .then((res) => setAllStudents(res.students || []))
      .catch(() => {});

    StudentService.getSubjects()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setSubjectList(res.map((s) => s.name));
        }
      })
      .catch(() => {});
  }, [id]);

  if (loading) {
    return <SkeletonPage />;
  }

  if (error || !student) {
    return (
      <div className="p-8 max-w-lg mx-auto my-8 bg-white border border-line rounded-lg text-center space-y-3">
        <h3 className="text-base font-semibold text-ink">Report not found</h3>
        <p className="text-xs text-ink-secondary">{error || 'Unable to locate student details.'}</p>
        <Button onClick={() => navigate('/admin/students')}>Return to student directory</Button>
      </div>
    );
  }

  const SUBJECT_LIST =
    Object.keys(student.subject_averages || {}).length > 0
      ? Object.keys(student.subject_averages)
      : subjectList;

  const matrix = {};
  SUBJECT_LIST.forEach((s) => {
    matrix[s] = {};
    TEST_LIST.forEach((t) => {
      matrix[s][t] = 0;
    });
  });

  if (student.raw_marks) {
    student.raw_marks.forEach((m) => {
      if (matrix[m.subject_name]) {
        matrix[m.subject_name][m.assessment_name] = m.score;
      }
    });
  }

  const trendChartData = TEST_LIST.map((t) => ({
    test: t,
    score: student.test_averages?.[t] || 0,
  }));

  const subjectChartData = SUBJECT_LIST.map((s) => ({
    subject: s,
    average: student.subject_averages?.[s] || 0,
  }));

  const savedInstitution = JSON.parse(localStorage.getItem('institution_settings') || '{}');
  const institutionName =
    savedInstitution.institutionName || student.institution_name || 'Department of Computer Science & Engineering';
  const collegeName =
    savedInstitution.collegeName || 'Maharaja Institute of Technology Thandavapura';
  const academicYear = savedInstitution.academicYear || student.academic_year || '2026-2027';
  const programName = savedInstitution.programName || student.program || 'Bachelor of Engineering (B.E.)';
  const advisorTitle = savedInstitution.advisorTitle || 'Class Advisor';
  const hodTitle = savedInstitution.hodTitle || 'Head of Department (HOD)';

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Screen-only Toolbar */}
      <div className="no-print bg-white rounded-lg border border-line p-3.5 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Button variant="secondary" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Button>

          <div className="flex-1 md:w-72">
            <CustomSelect
              size="sm"
              searchable
              value={String(student.id)}
              onChange={(val) => navigate(`/reports/${val}`)}
              options={allStudents.map((s) => ({
                value: String(s.id),
                label: `${s.usn} — ${s.name}`,
                badge: `Sec ${s.section}`,
              }))}
            />
          </div>
        </div>

        <Button onClick={() => window.print()}>
          <Printer className="w-4 h-4" />
          <span>Print report</span>
        </Button>
      </div>

      {/* Formal Printable Sheet */}
      <div className="printable-area bg-white rounded-lg border border-line p-6 sm:p-8 space-y-6">
        <div className="border-b-2 border-ink pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              {collegeName}
            </p>
            <h2 className="text-xl font-semibold text-ink uppercase mt-0.5">
              {institutionName}
            </h2>
            <p className="text-xs text-ink-secondary mt-1">
              Academic Performance Report · {programName} · AY {academicYear} · Semester {student.semester}
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <div className="text-xs text-ink-secondary">Generated transcript</div>
            <div className="mt-1">
              <CategoryBadge category={student.category} />
            </div>
          </div>
        </div>

        {/* Student Details Bordered Grid */}
        <div className="border border-line rounded-lg grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-line text-xs">
          <div className="p-3">
            <span className="text-ink-secondary block">Student name</span>
            <span className="text-sm font-semibold text-ink mt-0.5 block">{student.name}</span>
          </div>
          <div className="p-3">
            <span className="text-ink-secondary block">USN</span>
            <span className="text-sm font-semibold text-ink font-mono mt-0.5 block">{student.usn}</span>
          </div>
          <div className="p-3">
            <span className="text-ink-secondary block">Section</span>
            <span className="text-sm font-semibold text-ink mt-0.5 block">Section {student.section}</span>
          </div>
          <div className="p-3">
            <span className="text-ink-secondary block">Attendance</span>
            <span className="text-sm font-semibold text-ink tabular-nums mt-0.5 block">{student.attendance}%</span>
          </div>
          <div className="p-3">
            <span className="text-ink-secondary block">Class rank</span>
            <span className="text-sm font-semibold text-ink tabular-nums mt-0.5 block">
              #{student.class_rank} / {student.total_students}
            </span>
          </div>
          <div className="p-3">
            <span className="text-ink-secondary block">Trend</span>
            <div className="mt-0.5">
              <TrendBadge trend={student.trend} />
            </div>
          </div>
        </div>

        {/* Summary Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-line rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-line">
          <div className="p-4">
            <span className="text-xs text-ink-secondary">Cumulative average</span>
            <div className="text-2xl font-semibold text-ink tabular-nums mt-0.5">{student.overall_average}%</div>
          </div>
          <div className="p-4">
            <span className="text-xs text-ink-secondary">Highest scoring subject</span>
            <div className="text-sm font-semibold text-ink mt-1 truncate">{student.highest_subject}</div>
            <div className="text-xs text-ink-secondary tabular-nums">{student.highest_score}%</div>
          </div>
          <div className="p-4">
            <span className="text-xs text-ink-secondary">Focus area subject</span>
            <div className="text-sm font-semibold text-ink mt-1 truncate">{student.lowest_subject}</div>
            <div className="text-xs text-ink-secondary tabular-nums">{student.lowest_score}%</div>
          </div>
        </div>

        {/* Marks Table */}
        <div>
          <h3 className="text-sm font-semibold text-ink mb-2">Assessment score breakdown</h3>
          <div className="border border-line rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-muted border-b border-line text-ink-secondary font-semibold">
                  <th className="py-2.5 px-3.5">Subject</th>
                  <th className="py-2.5 px-3 text-right">Test 1</th>
                  <th className="py-2.5 px-3 text-right">Test 2</th>
                  <th className="py-2.5 px-3 text-right">Test 3</th>
                  <th className="py-2.5 px-3 text-right">Test 4</th>
                  <th className="py-2.5 px-3.5 text-right">Subject avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {SUBJECT_LIST.map((subj) => (
                  <tr key={subj}>
                    <td className="py-2 px-3.5 font-medium text-ink">{subj}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{matrix[subj]['Test 1']}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{matrix[subj]['Test 2']}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{matrix[subj]['Test 3']}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{matrix[subj]['Test 4']}</td>
                    <td className="py-2 px-3.5 text-right font-semibold text-ink tabular-nums">
                      {student.subject_averages?.[subj] || 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-surface-muted font-semibold text-ink border-t border-line-strong">
                  <td className="py-2.5 px-3.5">Test average</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{student.test_averages?.['Test 1']}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{student.test_averages?.['Test 2']}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{student.test_averages?.['Test 3']}%</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{student.test_averages?.['Test 4']}%</td>
                  <td className="py-2.5 px-3.5 text-right tabular-nums">{student.overall_average}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Print-safe Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-line">
            <h4 className="text-xs font-semibold text-ink mb-2">Assessment progression</h4>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="test" tick={{ fill: '#4B5563', fontSize: 11 }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#4B5563', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Line type="monotone" dataKey="score" name="Test avg" stroke="#1F4E8C" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-line">
            <h4 className="text-xs font-semibold text-ink mb-2">Subject averages</h4>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectChartData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="subject" tick={{ fill: '#4B5563', fontSize: 9 }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#4B5563', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Bar dataKey="average" name="Average %" fill="#1F4E8C" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        {student.suggestions?.length > 0 && (
          <div className="p-4 rounded-lg border border-line bg-surface-muted space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Academic recommendations
            </h3>
            <ul className="list-disc pl-5 text-xs text-ink-secondary space-y-1">
              {student.suggestions.map((sug, idx) => (
                <li key={idx}>{sug}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Signatures */}
        <div className="pt-8 grid grid-cols-3 gap-6 text-center text-xs text-ink-secondary border-t border-line">
          <div>
            <div className="h-8 border-b border-line-strong mb-1" />
            <span className="font-semibold text-ink">{advisorTitle}</span>
          </div>
          <div>
            <div className="h-8 border-b border-line-strong mb-1" />
            <span className="font-semibold text-ink">{hodTitle}</span>
          </div>
          <div>
            <div className="h-8 border-b border-line-strong mb-1" />
            <span className="font-semibold text-ink">Institutional seal</span>
          </div>
        </div>
      </div>
    </div>
  );
}
