import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Database,
  Download,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Building,
  Save
} from 'lucide-react';
import { StudentService } from '../services/api';

const DEFAULT_INSTITUTION = {
  institutionName: "Department of Computer Science & Engineering",
  collegeName: "Autonomous Institute of Engineering & Technology",
  academicYear: "2026-2027",
  programName: "Bachelor of Engineering (B.E.)",
  advisorTitle: "Class Advisor",
  hodTitle: "Head of Department (HOD)",
};

export default function Settings() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Institutional Details state (persisted in localStorage)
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
    setMessage('');
    setError('');
    setTimeout(() => setSaveSuccess(false), 3500);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-500 text-white flex items-center justify-center shadow-md shadow-pink-500/20">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">System Settings & Rules Engine</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure evaluation criteria, customize institutional branding, and export academic records.
            </p>
          </div>
        </div>
      </div>

      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Institutional Details Customizer Card */}
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-rose-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Institutional & Report Branding</h2>
              <p className="text-xs text-slate-500">Customize the college name and department shown on printable student report cards.</p>
            </div>
          </div>
          {saveSuccess && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved!
            </span>
          )}
        </div>

        <form onSubmit={handleSaveInstitution} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department / Header Name</label>
            <input
              type="text"
              value={institution.institutionName}
              onChange={(e) => setInstitution({ ...institution, institutionName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-pink-200 rounded-lg focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">College / University Name</label>
            <input
              type="text"
              value={institution.collegeName}
              onChange={(e) => setInstitution({ ...institution, collegeName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-pink-200 rounded-lg focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Year</label>
            <input
              type="text"
              value={institution.academicYear}
              onChange={(e) => setInstitution({ ...institution, academicYear: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-pink-200 rounded-lg focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Degree / Program</label>
            <input
              type="text"
              value={institution.programName}
              onChange={(e) => setInstitution({ ...institution, programName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-pink-200 rounded-lg focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Advisor Signature Title</label>
            <input
              type="text"
              value={institution.advisorTitle}
              onChange={(e) => setInstitution({ ...institution, advisorTitle: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-pink-200 rounded-lg focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">HOD Signature Title</label>
            <input
              type="text"
              value={institution.hodTitle}
              onChange={(e) => setInstitution({ ...institution, hodTitle: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-pink-200 rounded-lg focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20"
            />
          </div>

          <div className="md:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold rounded-lg text-xs shadow-sm shadow-pink-500/20 transition-all"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Update Institutional Branding</span>
            </button>
          </div>
        </form>
      </div>

      {/* Classification Rules Card */}
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-rose-600" />
          <h2 className="text-base font-bold text-slate-900">Learner Classification Rules Engine</h2>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Students are evaluated automatically across all recorded subject and assessment scores to identify performance tracks in real time.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Fast Learner */}
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-emerald-800">Fast Learner</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            </div>
            <div className="text-2xl font-extrabold text-emerald-950">≥ 75%</div>
            <p className="text-[11px] text-emerald-700 mt-2">
              Consistently demonstrates mastery in concepts. Eligible for advanced seminar mentorship and honors tracks.
            </p>
          </div>

          {/* Average Learner */}
          <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-blue-800">Average Learner</span>
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            </div>
            <div className="text-2xl font-extrabold text-blue-950">50% to 74%</div>
            <p className="text-[11px] text-blue-700 mt-2">
              Meets standard curricular learning objectives with steady progress. Guided toward targeted subject improvements.
            </p>
          </div>

          {/* Slow Learner */}
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-rose-800">Slow Learner</span>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            </div>
            <div className="text-2xl font-extrabold text-rose-950">&lt; 50%</div>
            <p className="text-[11px] text-rose-700 mt-2">
              Flagged for academic intervention. Enrolled in remedial mentoring and periodic progress reviews.
            </p>
          </div>
        </div>

        {/* Learning Trend Formula */}
        <div className="p-4 rounded-xl border border-pink-100 bg-pink-50/40 text-xs text-slate-700 space-y-1.5">
          <span className="font-bold text-slate-900 block text-xs">Learning Trend Formula:</span>
          <p className="text-[11px] text-slate-600">
            Trajectory difference is computed as: <code className="bg-white px-2 py-0.5 rounded border border-pink-200 font-mono text-rose-700 font-bold">Δ = (Test 3 + Test 4)/2 - (Test 1 + Test 2)/2</code>
          </p>
          <ul className="text-[11px] text-slate-500 list-disc list-inside space-y-0.5 pt-1">
            <li><strong>Improving:</strong> Δ &gt; +2.0% score progression</li>
            <li><strong>Declining:</strong> Δ &lt; -2.0% score progression</li>
            <li><strong>Consistent:</strong> -2.0% ≤ Δ ≤ +2.0% score progression</li>
          </ul>
        </div>
      </div>

      {/* Data Export & Templates Card */}
      <div className="bg-white/95 rounded-2xl border border-pink-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-rose-600" />
          <h2 className="text-base font-bold text-slate-900">Academic Records & CSV Export</h2>
        </div>
        <p className="text-xs text-slate-500">
          Export student performance datasets for offline reporting or download the CSV template for bulk student onboarding.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {/* Export CSV button */}
          <button
            onClick={() => window.open(StudentService.getExportCSVUrl(), '_blank')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white rounded-xl text-xs font-bold shadow-sm shadow-pink-500/20 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export Complete Dataset (CSV)</span>
          </button>

          {/* Download Sample CSV */}
          <button
            onClick={() => window.open(StudentService.getSampleCSVUrl(), '_blank')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-pink-50 text-rose-700 rounded-xl text-xs font-semibold border border-pink-200 transition-colors"
          >
            <Download className="w-4 h-4 text-rose-600" />
            <span>Download CSV Template</span>
          </button>
        </div>
      </div>
    </div>
  );
}
