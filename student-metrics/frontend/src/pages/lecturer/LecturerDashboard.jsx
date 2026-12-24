import React, { useState, useEffect } from 'react';
import { LecturerService } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { StatRow, StatBlock } from '../../components/ui/StatBlock';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { SkeletonPage } from '../../components/ui/EmptyState';

export const LecturerDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await LecturerService.getDashboard();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return <SkeletonPage />;
  }

  const lecturer = data?.lecturer || {};
  const stats = data?.stats || data?.kpi || {
    total_students: 0,
    fast_learners: 0,
    average_learners: 0,
    slow_learners: 0,
    pending_proofs: 0,
    active_tests: 0,
  };
  const assigned_sections = data?.assigned_sections || lecturer.assigned_sections || [];
  const assigned_subjects = data?.assigned_subjects || lecturer.assigned_subjects || [];

  const facultyActions = [
    {
      label: 'Mark class attendance',
      meta: 'Subject and section attendance register',
      to: '/lecturer/attendance',
    },
    {
      label: 'Review study proofs',
      meta: `${stats.pending_proofs} pending submissions`,
      to: '/lecturer/proofs',
      badge: stats.pending_proofs,
    },
    {
      label: 'Online MCQ tests',
      meta: `${stats.active_tests} active subject quizzes`,
      to: '/lecturer/tests',
      badge: stats.active_tests,
    },
    {
      label: 'Study materials',
      meta: 'Upload PDFs and module notes',
      to: '/lecturer/materials',
    },
    {
      label: 'Student marks entry',
      meta: 'Record CIE assessment scores',
      to: '/lecturer/marks',
    },
    {
      label: 'Teaching timetable',
      meta: 'Monday to Saturday assigned classes',
      to: '/lecturer/timetable',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Faculty Profile Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold text-ink">{lecturer.name || 'Faculty Desk'}</h2>
            {lecturer.employee_id && <Badge tone="brand">{lecturer.employee_id}</Badge>}
          </div>
          <p className="text-sub text-ink-secondary mt-0.5">
            {lecturer.department} · {lecturer.qualification} · Sections: {assigned_sections?.join(', ') || 'All'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Array.from(new Set(assigned_subjects || [])).map((s, idx) => (
            <Badge key={idx} tone="neutral">
              {s}
            </Badge>
          ))}
        </div>
      </div>

      {/* Top Row: 4 Bordered Learner Breakdown Stat Blocks */}
      <StatRow>
        <StatBlock
          label="Total students in scope"
          value={stats.total_students}
          delta="View full cohort"
          onClick={() => navigate('/lecturer/classification?category=All')}
        />
        <StatBlock
          label="Fast learners"
          value={stats.fast_learners}
          delta="≥ 75% average"
          deltaTone="success"
          onClick={() => navigate('/lecturer/classification?category=Fast')}
        />
        <StatBlock
          label="Average learners"
          value={stats.average_learners}
          delta="50% – 74.9%"
          deltaTone="warning"
          onClick={() => navigate('/lecturer/classification?category=Average')}
        />
        <StatBlock
          label="Slow learners"
          value={stats.slow_learners}
          delta="< 50% remedial"
          deltaTone="danger"
          onClick={() => navigate('/lecturer/classification?category=Slow')}
        />
      </StatRow>

      {/* Uneven Split: 2/3 Workflow Shortcuts + 1/3 Assigned Scope Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader
              title="Faculty workflows"
              subtitle="Direct access to attendance, tests, study proofs, marks, and resources"
            />
            <div className="divide-y divide-line">
              {facultyActions.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className="w-full px-5 py-3.5 text-left hover:bg-surface-muted transition-colors duration-150 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{item.label}</p>
                    <p className="text-xs text-ink-secondary mt-0.5">{item.meta}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.badge !== undefined && <Badge tone="neutral">{item.badge}</Badge>}
                    <ChevronRight className="w-4 h-4 text-ink-muted" />
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader title="Teaching assignment summary" />
            <CardBody className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-1.5 border-b border-line">
                <span className="text-ink-secondary">Assigned subjects</span>
                <span className="font-semibold text-ink tabular-nums">{assigned_subjects?.length || 0}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-line">
                <span className="text-ink-secondary">Assigned sections</span>
                <span className="font-semibold text-ink">{assigned_sections?.join(', ') || 'None'}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-line">
                <span className="text-ink-secondary">Pending study proofs</span>
                <Badge tone={stats.pending_proofs > 0 ? 'warning' : 'success'}>
                  {stats.pending_proofs}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-ink-secondary">Active tests</span>
                <span className="font-semibold text-ink tabular-nums">{stats.active_tests}</span>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LecturerDashboard;
