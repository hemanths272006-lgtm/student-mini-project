import React, { useState, useEffect } from 'react';
import { Download, Save } from 'lucide-react';
import { StudentService } from '../services/api';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CategoryBadge } from '../components/Badge';

const DEFAULT_INSTITUTION = {
  institutionName: 'Department of Computer Science & Engineering',
  collegeName: 'Maharaja Institute of Technology Thandavapura',
  academicYear: '2026-2027',
  programName: 'Bachelor of Engineering (B.E.)',
  advisorTitle: 'Class Advisor',
  hodTitle: 'Head of Department (HOD)',
};

export default function Settings() {
  const [institution, setInstitution] = useState(DEFAULT_INSTITUTION);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('institution_settings');
    if (saved) {
      try {
        setInstitution({ ...DEFAULT_INSTITUTION, ...JSON.parse(saved) });
      } catch (e) {}
    }
  }, []);

  const handleSaveInstitution = (e) => {
    e.preventDefault();
    localStorage.setItem('institution_settings', JSON.stringify(institution));
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-semibold text-ink">Settings & classification rules</h2>
        <p className="text-sub text-ink-secondary">
          Configure institutional report headers, review classification thresholds, and export datasets.
        </p>
      </div>

      {/* Institutional Branding Card */}
      <Card>
        <CardHeader
          title="Institutional report branding"
          subtitle="Shown on formal printed student report cards"
          action={
            saveSuccess && (
              <span className="text-xs font-medium text-status-success bg-status-success-bg border border-status-success-border px-2.5 py-1 rounded-sm">
                Saved
              </span>
            )
          }
        />
        <CardBody>
          <form onSubmit={handleSaveInstitution} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Department header</label>
              <input
                type="text"
                value={institution.institutionName}
                onChange={(e) => setInstitution({ ...institution, institutionName: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">College / University name</label>
              <input
                type="text"
                value={institution.collegeName}
                onChange={(e) => setInstitution({ ...institution, collegeName: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Academic year</label>
              <input
                type="text"
                value={institution.academicYear}
                onChange={(e) => setInstitution({ ...institution, academicYear: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Degree / Program</label>
              <input
                type="text"
                value={institution.programName}
                onChange={(e) => setInstitution({ ...institution, programName: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">Advisor signature label</label>
              <input
                type="text"
                value={institution.advisorTitle}
                onChange={(e) => setInstitution({ ...institution, advisorTitle: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sub font-medium text-ink">HOD signature label</label>
              <input
                type="text"
                value={institution.hodTitle}
                onChange={(e) => setInstitution({ ...institution, hodTitle: e.target.value })}
                className="w-full h-9 px-3 text-sm bg-white border border-line-strong rounded focus:border-brand"
              />
            </div>

            <div className="md:col-span-2 flex justify-end pt-2 border-t border-line">
              <Button type="submit">
                <Save className="w-4 h-4" />
                <span>Save settings</span>
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Classification Rules Reference */}
      <Card>
        <CardHeader
          title="Learner classification thresholds"
          subtitle="Computed automatically across recorded assessment marks"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-surface-muted border-b border-line text-xs text-ink-secondary">
              <tr>
                <th className="py-2.5 px-5 font-semibold">Category</th>
                <th className="py-2.5 px-5 font-semibold">Average threshold</th>
                <th className="py-2.5 px-5 font-semibold">Academic intervention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-3 px-5"><CategoryBadge category="Fast Learner" /></td>
                <td className="py-3 px-5 font-medium tabular-nums">≥ 75%</td>
                <td className="py-3 px-5 text-ink-secondary">Honors tracks and advanced seminar mentorship.</td>
              </tr>
              <tr>
                <td className="py-3 px-5"><CategoryBadge category="Average Learner" /></td>
                <td className="py-3 px-5 font-medium tabular-nums">50% – 74.9%</td>
                <td className="py-3 px-5 text-ink-secondary">Standard curricular modules and targeted practice sets.</td>
              </tr>
              <tr>
                <td className="py-3 px-5"><CategoryBadge category="Slow Learner" /></td>
                <td className="py-3 px-5 font-medium tabular-nums">&lt; 50%</td>
                <td className="py-3 px-5 text-ink-secondary">Remedial mentoring and frequent progress reviews.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 bg-surface-muted border-t border-line text-xs text-ink-secondary">
          <strong className="text-ink">Learning trend formula:</strong>{' '}
          <code className="font-mono text-brand">Δ = (Test 3 + Test 4)/2 - (Test 1 + Test 2)/2</code>{' '}
          (Improving: Δ &gt; +2.0% · Declining: Δ &lt; -2.0% · Consistent: within ±2.0%)
        </div>
      </Card>

      {/* Dataset Exports */}
      <Card>
        <CardHeader
          title="Academic records & CSV export"
          subtitle="Download student records or the import template CSV"
        />
        <CardBody className="flex flex-wrap items-center gap-3">
          <Button onClick={() => window.open(StudentService.getExportCSVUrl(), '_blank')}>
            <Download className="w-4 h-4" />
            <span>Export complete dataset (CSV)</span>
          </Button>
          <Button variant="secondary" onClick={() => window.open(StudentService.getSampleCSVUrl(), '_blank')}>
            <Download className="w-4 h-4" />
            <span>Download sample CSV template</span>
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
