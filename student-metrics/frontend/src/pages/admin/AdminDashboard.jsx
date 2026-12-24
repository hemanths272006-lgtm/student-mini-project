import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminService } from '../../services/api';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { StatRow, StatBlock } from '../../components/ui/StatBlock';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { SkeletonPage } from '../../components/ui/EmptyState';
import { ChevronRight } from 'lucide-react';

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: '6px',
  boxShadow: 'none',
  fontSize: '12px',
  color: '#111827',
};

const DIST_COLORS = ['#15803D', '#B45309', '#B91C1C'];

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await AdminService.getDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return <SkeletonPage />;
  }

  const kpis = data?.kpis || data?.kpi || {
    total_students: 180,
    fast_learners: 0,
    average_learners: 0,
    slow_learners: 0,
    overall_average: 0,
    average_attendance: 0,
    total_lecturers: 0,
    pending_lecturer_verifications: 0,
    pending_study_proofs: 0,
  };
  const learner_distribution = data?.learner_distribution || data?.charts?.learner_distribution || [];
  const section_averages = data?.section_averages || [];
  const recent_activities = data?.recent_activities || [];

  const quickLinks = [
    {
      label: 'Faculty verification',
      meta: `${kpis.total_lecturers} registered • ${kpis.pending_lecturer_verifications} pending`,
      to: '/admin/lecturers',
    },
    {
      label: 'Configured subjects & sections',
      meta: `${kpis.total_subjects || 9} VTU subjects across A, B, C`,
      to: '/admin/sections',
    },
    {
      label: 'Attendance overview',
      meta: `${kpis.average_attendance}% institutional average`,
      to: '/admin/attendance',
    },
    {
      label: 'Weekly timetable',
      meta: 'Monday to Saturday schedule',
      to: '/admin/timetable',
    },
    {
      label: 'Study materials library',
      meta: `${kpis.pending_study_proofs} proofs pending review`,
      to: '/admin/materials',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold text-ink">Institutional overview</h2>
          <p className="text-sub text-ink-secondary">
            Monitoring {kpis.total_students} students across Sections A, B, and C.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-ink-secondary">
          <span>
            Fast: <strong className="text-status-success tabular-nums">{kpis.fast_learners}</strong>
          </span>
          <span>
            Average: <strong className="text-status-warning tabular-nums">{kpis.average_learners}</strong>
          </span>
          <span>
            Slow: <strong className="text-status-danger tabular-nums">{kpis.slow_learners}</strong>
          </span>
        </div>
      </div>

      {/* Top Row: 4 Bordered Stat Blocks */}
      <StatRow>
        <StatBlock
          label="Total students"
          value={kpis.total_students}
          delta="Sections A, B, C"
          onClick={() => navigate('/admin/students')}
        />
        <StatBlock
          label="Overall average"
          value={`${kpis.overall_average}%`}
          delta={`${kpis.fast_learners} fast learners`}
          deltaTone="success"
          onClick={() => navigate('/admin/analytics')}
        />
        <StatBlock
          label="Average attendance"
          value={`${kpis.average_attendance}%`}
          delta={kpis.average_attendance < 75 ? 'Below 75% target' : 'On track'}
          deltaTone={kpis.average_attendance < 75 ? 'danger' : 'brand'}
          onClick={() => navigate('/admin/attendance')}
        />
        <StatBlock
          label="Pending verifications"
          value={kpis.pending_lecturer_verifications + kpis.pending_study_proofs}
          delta={`${kpis.pending_lecturer_verifications} faculty · ${kpis.pending_study_proofs} proofs`}
          deltaTone="warning"
          onClick={() => navigate('/admin/lecturers')}
        />
      </StatRow>

      {/* Asymmetric Main Grid: 2/3 Charts + 1/3 Side Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 2/3: Charts */}
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader
              title="Section A vs B vs C performance"
              subtitle="Class mean score and attendance percentage"
            />
            <CardBody>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={section_averages} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="section" tick={{ fill: '#4B5563', fontSize: 12 }} axisLine={{ stroke: '#E5E7EB' }} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#4B5563', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="average" name="Average marks (%)" fill="#1F4E8C" radius={[4, 4, 0, 0]} barSize={28} />
                    <Bar dataKey="attendance" name="Attendance (%)" fill="#6B7280" radius={[4, 4, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Learner category distribution"
              subtitle="Fast (≥ 75%), Average (50–74%), Slow (< 50%)"
            />
            <CardBody className="grid sm:grid-cols-2 gap-4 items-center">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={learner_distribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={76}
                      paddingAngle={2}
                      dataKey="count"
                    >
                      {learner_distribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={DIST_COLORS[index % DIST_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="divide-y divide-line border border-line rounded-lg">
                {[
                  { label: 'Fast learners', count: kpis.fast_learners, tone: 'bg-status-success', rule: '≥ 75% average' },
                  { label: 'Average learners', count: kpis.average_learners, tone: 'bg-status-warning', rule: '50% – 74.9%' },
                  { label: 'Slow learners', count: kpis.slow_learners, tone: 'bg-status-danger', rule: '< 50% average' },
                ].map((row) => (
                  <div key={row.label} className="px-3.5 py-2.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-sm ${row.tone}`} />
                      <div>
                        <p className="font-medium text-ink">{row.label}</p>
                        <p className="text-xs text-ink-secondary">{row.rule}</p>
                      </div>
                    </div>
                    <span className="font-semibold text-ink tabular-nums">{row.count}</span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right 1/3: Governance Links & Activity */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader title="Administration" subtitle="Manage portal modules" />
            <div className="divide-y divide-line">
              {quickLinks.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className="w-full px-4 py-3 text-left hover:bg-surface-muted transition-colors duration-150 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sub font-medium text-ink truncate">{item.label}</p>
                    <p className="text-xs text-ink-secondary truncate">{item.meta}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent activity" />
            <div className="divide-y divide-line">
              {recent_activities?.length > 0 ? (
                recent_activities.slice(0, 6).map((act) => (
                  <div key={act.id} className="px-4 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sub font-medium text-ink truncate">
                        {act.user_name} · <span className="text-brand">{act.action}</span>
                      </p>
                      <p className="text-xs text-ink-secondary mt-0.5 line-clamp-2">{act.details}</p>
                    </div>
                    <span className="text-xs text-ink-muted whitespace-nowrap tabular-nums">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              ) : (
                <p className="px-4 py-6 text-xs text-ink-secondary text-center">
                  No recent activity logged.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
