import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { LecturerService } from '../../services/api';
import { Search, ArrowUpDown, Download, Eye } from 'lucide-react';
import CustomSelect from '../../components/CustomSelect';
import { CategoryBadge, TrendBadge } from '../../components/Badge';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { StatRow, StatBlock } from '../../components/ui/StatBlock';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

export const LecturerClassification = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const currentCategory = searchParams.get('category') || 'All';
  const currentSection = searchParams.get('section') || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('marks_desc');

  useEffect(() => {
    loadClassificationData();
  }, [currentCategory, currentSection]);

  const loadClassificationData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (currentCategory && currentCategory !== 'All') params.category = currentCategory;
      if (currentSection) params.section = currentSection;
      const res = await LecturerService.getLearnerClassification(params);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCategorySelect = (cat) => {
    const newParams = new URLSearchParams(searchParams);
    if (cat === 'All') newParams.delete('category');
    else newParams.set('category', cat);
    setSearchParams(newParams);
  };

  const handleSectionSelect = (sec) => {
    const newParams = new URLSearchParams(searchParams);
    if (!sec) newParams.delete('section');
    else newParams.set('section', sec);
    setSearchParams(newParams);
  };

  let students = data?.students || [];
  if (search.trim()) {
    const q = search.toLowerCase();
    students = students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.usn.toLowerCase().includes(q)
    );
  }

  students = [...students].sort((a, b) => {
    if (sortBy === 'marks_desc') return b.overall_average - a.overall_average;
    if (sortBy === 'marks_asc') return a.overall_average - b.overall_average;
    if (sortBy === 'attendance_desc') return b.attendance - a.attendance;
    if (sortBy === 'attendance_asc') return a.attendance - b.attendance;
    return 0;
  });

  const exportCSV = () => {
    if (!students.length) return;
    const headers = ['Rank', 'USN', 'Name', 'Section', 'Attendance %', 'Overall Average %', 'Category', 'Trend', 'Highest Subject', 'Lowest Subject'];
    const rows = students.map((s, idx) => [
      idx + 1,
      s.usn,
      `"${s.name}"`,
      s.section,
      s.attendance,
      s.overall_average,
      s.category,
      s.trend,
      `"${s.highest_subject || ''}"`,
      `"${s.lowest_subject || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Learner_Classification_${currentCategory}_Section_${currentSection || 'All'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const summary = data?.summary || { total: 0, fast: 0, average: 0, slow: 0 };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Learner analytics</h2>
          <p className="text-sub text-ink-secondary">
            Filter cohorts by Fast (≥75%), Average (50–74%), or Slow (&lt;50%) learner classification.
          </p>
        </div>
        <Button variant="secondary" onClick={exportCSV} disabled={students.length === 0}>
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </Button>
      </div>

      {/* Interactive Cohort Stat Bar */}
      <StatRow>
        <StatBlock
          label="All students"
          value={summary.total}
          delta={currentCategory === 'All' ? 'Selected' : 'Filter'}
          deltaTone={currentCategory === 'All' ? 'brand' : 'neutral'}
          onClick={() => handleCategorySelect('All')}
          className={currentCategory === 'All' ? 'bg-brand-tint/50' : ''}
        />
        <StatBlock
          label="Fast learners (≥75%)"
          value={summary.fast}
          delta={currentCategory === 'Fast' ? 'Selected' : 'Filter'}
          deltaTone="success"
          onClick={() => handleCategorySelect('Fast')}
          className={currentCategory === 'Fast' ? 'bg-status-success-bg/60' : ''}
        />
        <StatBlock
          label="Average (50–74%)"
          value={summary.average}
          delta={currentCategory === 'Average' ? 'Selected' : 'Filter'}
          deltaTone="warning"
          onClick={() => handleCategorySelect('Average')}
          className={currentCategory === 'Average' ? 'bg-status-warning-bg/60' : ''}
        />
        <StatBlock
          label="Slow learners (<50%)"
          value={summary.slow}
          delta={currentCategory === 'Slow' ? 'Selected' : 'Filter'}
          deltaTone="danger"
          onClick={() => handleCategorySelect('Slow')}
          className={currentCategory === 'Slow' ? 'bg-status-danger-bg/60' : ''}
        />
      </StatRow>

      {/* Filter Toolbar */}
      <div className="bg-white border border-line rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search student by name or USN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-8 pr-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-44">
            <CustomSelect
              value={currentSection}
              onChange={handleSectionSelect}
              options={[
                { value: '', label: 'All Sections' },
                { value: 'A', label: 'Section A' },
                { value: 'B', label: 'Section B' },
                { value: 'C', label: 'Section C' },
              ]}
            />
          </div>
          <div className="w-48">
            <CustomSelect
              icon={ArrowUpDown}
              value={sortBy}
              onChange={setSortBy}
              options={[
                { value: 'marks_desc', label: 'Highest Marks First' },
                { value: 'marks_asc', label: 'Lowest Marks First' },
                { value: 'attendance_desc', label: 'Highest Attendance' },
                { value: 'attendance_asc', label: 'Lowest Attendance' },
              ]}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={8} cols={8} />
      ) : students.length === 0 ? (
        <EmptyState
          message="No students match the selected category and filters."
          actionLabel="Show all students"
          onAction={() => {
            setSearch('');
            handleCategorySelect('All');
          }}
        />
      ) : (
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th align="right">Rank</Th>
                <Th>Student</Th>
                <Th>Section</Th>
                <Th align="right">Attendance</Th>
                <Th align="right">Overall avg</Th>
                <Th>Category</Th>
                <Th>Trend</Th>
                <Th>Strongest / Weakest</Th>
                <Th align="right">Report</Th>
              </tr>
            </Thead>
            <Tbody>
              {students.map((s, idx) => (
                <Tr key={s.id}>
                  <Td numeric className="text-ink-secondary font-medium">#{idx + 1}</Td>
                  <Td>
                    <div className="font-medium text-ink">{s.name}</div>
                    <div className="font-mono text-xs text-ink-secondary">{s.usn}</div>
                  </Td>
                  <Td><Badge tone="neutral">Sec {s.section}</Badge></Td>
                  <Td numeric>{s.attendance}%</Td>
                  <Td numeric className="font-semibold text-ink">{s.overall_average}%</Td>
                  <Td><CategoryBadge category={s.category} /></Td>
                  <Td><TrendBadge trend={s.trend} /></Td>
                  <Td>
                    <div className="text-xs leading-tight max-w-[150px] truncate">
                      <span className="text-status-success block truncate">+ {s.highest_subject || 'N/A'}</span>
                      <span className="text-status-danger block truncate">- {s.lowest_subject || 'N/A'}</span>
                    </div>
                  </Td>
                  <Td align="right">
                    <Button variant="secondary" size="sm" onClick={() => navigate(`/report/${s.id}`)}>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Report</span>
                    </Button>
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

export default LecturerClassification;
