import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/api';
import { Search, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CategoryBadge, TrendBadge } from '../../components/Badge';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/Table';
import { Button } from '../../components/ui/Button';
import { EmptyState, SkeletonTable } from '../../components/ui/EmptyState';

export const AdminSections = () => {
  const [activeSection, setActiveSection] = useState('A');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadSectionData(activeSection);
  }, [activeSection]);

  const loadSectionData = async (sec) => {
    try {
      setLoading(true);
      const res = await AdminService.getSectionAnalytics(sec);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const students = data?.students || [];
  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.usn.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Sections</h2>
          <p className="text-sub text-ink-secondary">
            Compare academic standing and cohort distribution across Sections A, B, and C.
          </p>
        </div>

        <div className="inline-flex items-center bg-white border border-line rounded p-0.5">
          {['A', 'B', 'C'].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setActiveSection(sec)}
              className={`h-8 px-3.5 rounded-sm text-xs font-medium transition-colors duration-150 ${
                activeSection === sec
                  ? 'bg-brand text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Section {sec}
            </button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <SkeletonTable rows={8} cols={7} />
      ) : (
        <>
          <div className="bg-white border border-line rounded-lg grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-line">
            <div className="px-4 py-3.5">
              <div className="text-xs text-ink-secondary">Enrolled</div>
              <div className="text-xl font-semibold text-ink tabular-nums mt-0.5">{data.total_students}</div>
            </div>
            <div className="px-4 py-3.5">
              <div className="text-xs text-ink-secondary">Class average</div>
              <div className="text-xl font-semibold text-brand tabular-nums mt-0.5">{data.average_score}%</div>
            </div>
            <div className="px-4 py-3.5">
              <div className="text-xs text-ink-secondary">Fast learners (≥75%)</div>
              <div className="text-xl font-semibold text-status-success tabular-nums mt-0.5">{data.fast_learners}</div>
            </div>
            <div className="px-4 py-3.5">
              <div className="text-xs text-ink-secondary">Average (50–74%)</div>
              <div className="text-xl font-semibold text-status-warning tabular-nums mt-0.5">{data.average_learners}</div>
            </div>
            <div className="px-4 py-3.5">
              <div className="text-xs text-ink-secondary">Slow learners (&lt;50%)</div>
              <div className="text-xl font-semibold text-status-danger tabular-nums mt-0.5">{data.slow_learners}</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-sm">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={`Search Section ${activeSection} by name or USN...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 pl-8 pr-3 bg-white border border-line-strong rounded text-sm focus:border-brand"
              />
            </div>
            <span className="text-xs text-ink-secondary">
              Showing {filteredStudents.length} of {students.length} students
            </span>
          </div>

          {filteredStudents.length === 0 ? (
            <EmptyState
              message="No students match your search query."
              actionLabel="Clear search"
              onAction={() => setSearch('')}
            />
          ) : (
            <TableContainer>
              <Table>
                <Thead>
                  <tr>
                    <Th>USN</Th>
                    <Th>Student name</Th>
                    <Th align="right">Attendance</Th>
                    <Th align="right">Overall avg</Th>
                    <Th>Category</Th>
                    <Th>Trend</Th>
                    <Th align="right">Report</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {filteredStudents.map((s) => (
                    <Tr key={s.id}>
                      <Td className="font-mono text-xs text-ink-secondary">{s.usn}</Td>
                      <Td className="font-medium text-ink">{s.name}</Td>
                      <Td numeric>{s.attendance}%</Td>
                      <Td numeric className="font-semibold">{s.overall_average}%</Td>
                      <Td>
                        <CategoryBadge category={s.category} />
                      </Td>
                      <Td>
                        <TrendBadge trend={s.trend} />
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
        </>
      )}
    </div>
  );
};

export default AdminSections;
