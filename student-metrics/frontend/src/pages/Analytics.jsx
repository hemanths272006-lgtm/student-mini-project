import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import { CategoryBadge, TrendBadge } from '../components/Badge';
import { StudentService } from '../services/api';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { TableContainer, Table, Thead, Th, Tbody, Tr, Td } from '../components/ui/Table';
import { SkeletonPage } from '../components/ui/EmptyState';

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: '6px',
  boxShadow: 'none',
  fontSize: '12px',
  color: '#111827',
};

export default function Analytics() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const data = await StudentService.getAnalytics();
      setAnalytics(data);
      setError('');
    } catch (err) {
      setError('Failed to load performance analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return <SkeletonPage />;
  }

  if (error || !analytics) {
    return (
      <div className="bg-white border border-status-danger-border rounded-lg p-6 text-center max-w-md mx-auto my-8 space-y-3">
        <p className="text-sm font-medium text-status-danger">{error || 'Unable to load analytics.'}</p>
        <Button onClick={fetchAnalytics}>Try again</Button>
      </div>
    );
  }

  const { section_comparison, trend_distribution, top_10_students, support_needed_students } = analytics;

  const trendPieData = [
    { name: 'Improving', value: trend_distribution.Improving || 0, color: '#15803D' },
    { name: 'Consistent', value: trend_distribution.Consistent || 0, color: '#6B7280' },
    { name: 'Declining', value: trend_distribution.Declining || 0, color: '#B91C1C' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">Analytics & trends</h2>
          <p className="text-sub text-ink-secondary">
            Section comparisons, test-progression trajectories, top performers, and intervention list.
          </p>
        </div>
        <Button variant="secondary" onClick={fetchAnalytics}>
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Uneven Grid: 2/3 Bar Chart + 1/3 Trend Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader
              title="Section benchmarking (A vs B vs C)"
              subtitle="Mean assessment marks and attendance percentage across sections"
            />
            <CardBody>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={section_comparison} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                    <XAxis dataKey="section" tick={{ fill: '#4B5563', fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#E5E7EB' }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#4B5563', fontSize: 12 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="average" name="Average marks (%)" fill="#1F4E8C" radius={[4, 4, 0, 0]} barSize={28} />
                    <Bar dataKey="attendance" name="Attendance (%)" fill="#6B7280" radius={[4, 4, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader title="Cohort learning trends" subtitle="Test 1–2 vs Test 3–4" />
            <CardBody className="space-y-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={trendPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={68}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {trendPieData.map((entry, index) => (
                        <Cell key={`trend-cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="border border-line rounded-lg divide-y divide-line text-sm">
                <div className="px-3.5 py-2 flex items-center justify-between">
                  <span className="text-status-success font-medium">Improving</span>
                  <span className="font-semibold text-ink tabular-nums">{trend_distribution.Improving}</span>
                </div>
                <div className="px-3.5 py-2 flex items-center justify-between">
                  <span className="text-ink-secondary font-medium">Consistent</span>
                  <span className="font-semibold text-ink tabular-nums">{trend_distribution.Consistent}</span>
                </div>
                <div className="px-3.5 py-2 flex items-center justify-between">
                  <span className="text-status-danger font-medium">Declining</span>
                  <span className="font-semibold text-ink tabular-nums">{trend_distribution.Declining}</span>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Top 10 Leaderboard Table */}
      <div className="space-y-2.5">
        <div>
          <h3 className="text-base font-semibold text-ink">Top 10 performing students</h3>
          <p className="text-xs text-ink-secondary">Ranked by cumulative assessment average.</p>
        </div>
        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th align="right">Rank</Th>
                <Th>USN</Th>
                <Th>Student name</Th>
                <Th>Section</Th>
                <Th align="right">Cumulative avg</Th>
                <Th>Category</Th>
                <Th>Trend</Th>
                <Th align="right">Attendance</Th>
                <Th align="right">Report</Th>
              </tr>
            </Thead>
            <Tbody>
              {top_10_students.map((student) => (
                <Tr key={student.id}>
                  <Td numeric className="font-medium text-ink-secondary">#{student.rank}</Td>
                  <Td className="font-mono text-xs text-ink-secondary">{student.usn}</Td>
                  <Td className="font-medium text-ink">{student.name}</Td>
                  <Td>
                    <Badge tone="neutral">Sec {student.section}</Badge>
                  </Td>
                  <Td numeric className="font-semibold text-brand">{student.overall_average}%</Td>
                  <Td><CategoryBadge category={student.category} /></Td>
                  <Td><TrendBadge trend={student.trend} /></Td>
                  <Td numeric>{student.attendance}%</Td>
                  <Td align="right">
                    <Button variant="secondary" size="sm" onClick={() => navigate(`/reports/${student.id}`)}>
                      Inspect
                    </Button>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      </div>

      {/* Intervention Table */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-ink">Academic support list</h3>
            <p className="text-xs text-ink-secondary">
              Students flagged for Slow Learner classification, attendance under 75%, or declining test scores.
            </p>
          </div>
          <Badge tone="danger">{support_needed_students.length} flagged</Badge>
        </div>

        <TableContainer>
          <Table>
            <Thead>
              <tr>
                <Th>Student</Th>
                <Th>Section</Th>
                <Th align="right">Average</Th>
                <Th align="right">Attendance</Th>
                <Th>Weakest subject</Th>
                <Th>Flags</Th>
                <Th align="right">Report</Th>
              </tr>
            </Thead>
            <Tbody>
              {support_needed_students.map((student) => (
                <Tr key={student.id}>
                  <Td>
                    <div className="font-medium text-ink">{student.name}</div>
                    <div className="font-mono text-xs text-ink-secondary">{student.usn}</div>
                  </Td>
                  <Td><Badge tone="neutral">Sec {student.section}</Badge></Td>
                  <Td numeric className="font-semibold text-status-danger">{student.overall_average}%</Td>
                  <Td numeric className={student.attendance < 75 ? 'font-semibold text-status-danger' : ''}>
                    {student.attendance}%
                  </Td>
                  <Td className="text-ink-secondary">{student.weakest_subject}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {student.reasons.map((r, i) => (
                        <Badge key={i} tone="danger">{r}</Badge>
                      ))}
                    </div>
                  </Td>
                  <Td align="right">
                    <Button variant="secondary" size="sm" onClick={() => navigate(`/reports/${student.id}`)}>
                      Action plan
                    </Button>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      </div>
    </div>
  );
}
