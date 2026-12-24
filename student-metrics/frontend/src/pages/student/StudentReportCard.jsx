import React, { useState, useEffect } from 'react';
import { StudentPortalService } from '../../services/api';
import { Printer } from 'lucide-react';
import { Button, SkeletonPage } from '../../components/ui';

export const StudentReportCard = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReportCard();
  }, []);

  const loadReportCard = async () => {
    try {
      setLoading(true);
      const data = await StudentPortalService.getPrivateReportCard();
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading || !report) {
    return <SkeletonPage />;
  }

  const { student } = report;
  const marksMatrix = student.marks_matrix || [];

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-semibold text-ink">Official student report card</h2>
          <p className="text-sub text-ink-secondary">
            Verified continuous internal evaluation transcript formatted for black-and-white printing.
          </p>
        </div>
        <Button onClick={handlePrint} variant="secondary">
          <Printer className="w-4 h-4" />
          Print report
        </Button>
      </div>

      {/* Monochrome Print-Ready Transcript Sheet */}
      <div className="bg-white p-6 sm:p-8 rounded-lg border border-ink print:border-black print:rounded-none print:p-0 space-y-6 text-ink">
        {/* Institutional Header */}
        <div className="text-center pb-4 border-b-2 border-ink print:border-black">
          <h1 className="text-lg font-semibold uppercase tracking-wide text-ink">
            {report.institution_name}
          </h1>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-secondary mt-0.5">
            {report.department}
          </p>
          <p className="text-xs text-ink-secondary mt-1">
            Academic Year {report.academic_year} · Continuous Assessment Transcript
          </p>
        </div>

        {/* Student Details Table */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-line-strong print:border-black divide-y sm:divide-y-0 sm:divide-x divide-line-strong text-xs">
          <div className="p-3">
            <span className="text-[11px] uppercase text-ink-secondary block">Student Name</span>
            <span className="font-semibold text-ink text-sm mt-0.5 block">{student.name}</span>
          </div>
          <div className="p-3">
            <span className="text-[11px] uppercase text-ink-secondary block">USN</span>
            <span className="font-mono font-semibold text-ink text-sm mt-0.5 block">{student.usn}</span>
          </div>
          <div className="p-3">
            <span className="text-[11px] uppercase text-ink-secondary block">Section & Sem</span>
            <span className="font-semibold text-ink text-sm mt-0.5 block">
              Sec {student.section} · Sem {student.semester}
            </span>
          </div>
          <div className="p-3">
            <span className="text-[11px] uppercase text-ink-secondary block">Attendance</span>
            <span className="font-semibold text-ink text-sm mt-0.5 block">{student.attendance}%</span>
          </div>
        </div>

        {/* Summary Figures (Monochrome Bordered) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-line-strong print:border-black divide-y sm:divide-y-0 sm:divide-x divide-line-strong">
          <div className="p-4">
            <span className="text-xs uppercase text-ink-secondary font-medium">Cumulative score</span>
            <p className="text-2xl font-semibold text-ink mt-1 tabular-nums">{student.overall_average}%</p>
            <p className="text-xs text-ink-secondary mt-0.5">Mean across 4 assessments</p>
          </div>
          <div className="p-4">
            <span className="text-xs uppercase text-ink-secondary font-medium">Learner classification</span>
            <p className="text-base font-semibold text-ink mt-1.5 border border-ink px-2 py-0.5 inline-block rounded-sm">
              {student.category}
            </p>
            <p className="text-xs text-ink-secondary mt-1">
              {student.category === 'Fast Learner'
                ? 'Average ≥ 75%'
                : student.category === 'Average Learner'
                ? '50% ≤ Average < 75%'
                : 'Average < 50%'}
            </p>
          </div>
          <div className="p-4">
            <span className="text-xs uppercase text-ink-secondary font-medium">Trajectory</span>
            <p className="text-xl font-semibold text-ink mt-1">{student.trend}</p>
            <p className="text-xs text-ink-secondary mt-0.5">Tests (1 & 2) vs (3 & 4)</p>
          </div>
        </div>

        {/* Subject Assessment Matrix Table */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink mb-2">
            Subject-Wise Assessment Matrix
          </h3>
          <div className="overflow-x-auto border border-line-strong print:border-black">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-app print:bg-white border-b border-line-strong print:border-black font-semibold uppercase text-ink">
                  <th className="px-3 py-2.5 border-r border-line">Subject Name</th>
                  <th className="px-3 py-2.5 text-center border-r border-line">Test 1 (100)</th>
                  <th className="px-3 py-2.5 text-center border-r border-line">Test 2 (100)</th>
                  <th className="px-3 py-2.5 text-center border-r border-line">Test 3 (100)</th>
                  <th className="px-3 py-2.5 text-center border-r border-line">Test 4 (100)</th>
                  <th className="px-3 py-2.5 text-right">Subject Avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line print:divide-black">
                {marksMatrix.map((sub) => (
                  <tr key={sub.subject_id}>
                    <td className="px-3 py-2.5 font-medium text-ink border-r border-line">
                      {sub.subject_name}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono border-r border-line">{sub.tests['Test 1']}</td>
                    <td className="px-3 py-2.5 text-center font-mono border-r border-line">{sub.tests['Test 2']}</td>
                    <td className="px-3 py-2.5 text-center font-mono border-r border-line">{sub.tests['Test 3']}</td>
                    <td className="px-3 py-2.5 text-center font-mono border-r border-line">{sub.tests['Test 4']}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-ink">
                      {sub.subject_average}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Highest / Lowest Subject */}
        <div className="grid grid-cols-1 sm:grid-cols-2 border border-line-strong print:border-black divide-y sm:divide-y-0 sm:divide-x divide-line-strong text-xs">
          <div className="p-3.5">
            <span className="uppercase text-ink-secondary font-medium">Highest scoring subject</span>
            <p className="text-sm font-semibold text-ink mt-1">
              {student.highest_subject} ({student.highest_score}%)
            </p>
          </div>
          <div className="p-3.5">
            <span className="uppercase text-ink-secondary font-medium">Subject requiring focus</span>
            <p className="text-sm font-semibold text-ink mt-1">
              {student.lowest_subject} ({student.lowest_score}%)
            </p>
          </div>
        </div>

        {/* Actionable Suggestions */}
        <div className="p-4 border border-line-strong print:border-black space-y-1.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">
            Academic recommendations
          </h4>
          <ul className="list-disc list-inside space-y-1 text-xs text-ink-secondary">
            {student.suggestions?.map((sug, i) => (
              <li key={i}>{sug}</li>
            ))}
          </ul>
        </div>

        {/* Signature & Footer */}
        <div className="pt-6 border-t border-line-strong print:border-black flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs text-ink-secondary">
          <div>
            <p>Generated: {report.generated_at}</p>
            <p className="text-[11px] mt-0.5">System Authenticated Academic Record</p>
          </div>
          <div className="text-left sm:text-center">
            <div className="w-48 border-b border-ink print:border-black mb-1" />
            <p className="font-semibold text-ink">{report.signature_title}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
