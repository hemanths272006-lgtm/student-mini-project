import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogoWordmark } from '../components/ui/LogoWordmark';
import { Button } from '../components/ui/Button';
import { CategoryBadge } from '../components/Badge';

const APK_DOWNLOAD_URL =
  'https://github.com/hemanths272006-lgtm/student-mini-project/releases/latest/download/StudentMetrics.apk';

export const WelcomePage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const handlePrimaryAction = () => {
    if (!isAuthenticated || !user) {
      navigate('/login');
      return;
    }
    if (user.role === 'admin') navigate('/admin');
    else if (user.role === 'lecturer') navigate('/lecturer');
    else navigate('/student');
  };

  const isNative = Boolean(window.Capacitor?.isNativePlatform?.());

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col">
      {/* Top Institutional Navigation */}
      <header className="bg-white border-b border-line sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link to="/welcome" className="shrink-0">
            <LogoWordmark size={24} />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sub font-medium text-ink-secondary">
            <a href="#features" className="hover:text-ink transition-colors duration-150">
              Features
            </a>
            <a href="#for-lecturers" className="hover:text-ink transition-colors duration-150">
              For Lecturers
            </a>
            <a href="#for-students" className="hover:text-ink transition-colors duration-150">
              For Students
            </a>
            <Link to="/privacy-policy" className="hover:text-ink transition-colors duration-150">
              Privacy Policy
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => navigate('/register')} className="hidden sm:inline-flex">
              Register
            </Button>
            <Button variant="primary" size="sm" onClick={handlePrimaryAction}>
              {isAuthenticated ? 'Open portal' : 'Login'}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero & Product Preview */}
        <section className="bg-white border-b border-line">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                Academic Management System
              </p>
              <h1 className="text-3xl sm:text-[34px] font-semibold text-ink leading-tight tracking-tight">
                Track marks, attendance and learning progress for every student
              </h1>
              <p className="text-base text-ink-secondary leading-relaxed max-w-xl">
                A unified portal for administrators, faculty, and VTU students to record
                subject-wise attendance, run syllabus-scoped online tests, distribute study
                materials, and classify learner cohorts accurately.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button variant="primary" size="lg" onClick={handlePrimaryAction}>
                  {isAuthenticated ? 'Go to dashboard' : 'Login'}
                </Button>
                <Button variant="secondary" size="lg" onClick={() => navigate('/register')}>
                  Register
                </Button>
              </div>

              {!isNative && (
                <p className="text-xs text-ink-secondary pt-1">
                  Android device?{' '}
                  <a
                    href={APK_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand font-medium hover:underline"
                  >
                    Download Android APK (StudentMetrics.apk)
                  </a>
                </p>
              )}
            </div>

            {/* Product Preview Built From Actual Portal Components */}
            <div className="lg:col-span-6">
              <div className="bg-app border border-line rounded-lg overflow-hidden">
                <div className="h-9 bg-white border-b border-line px-4 flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">Lecturer Analytics — Section A</span>
                  <span className="text-ink-secondary">Semester 5 CSE</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="bg-white border border-line rounded-lg grid grid-cols-3 divide-x divide-line">
                    <div className="px-3 py-2.5">
                      <div className="text-[11px] text-ink-secondary">Students</div>
                      <div className="text-lg font-semibold text-ink tabular-nums">60</div>
                    </div>
                    <div className="px-3 py-2.5">
                      <div className="text-[11px] text-ink-secondary">Avg. Attendance</div>
                      <div className="text-lg font-semibold text-ink tabular-nums">86.4%</div>
                    </div>
                    <div className="px-3 py-2.5">
                      <div className="text-[11px] text-ink-secondary">Pending Proofs</div>
                      <div className="text-lg font-semibold text-ink tabular-nums">4</div>
                    </div>
                  </div>

                  <div className="bg-white border border-line rounded-lg overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-surface-muted border-b border-line text-ink-secondary">
                        <tr>
                          <th className="py-2 px-3 font-medium">USN</th>
                          <th className="py-2 px-3 font-medium">Student</th>
                          <th className="py-2 px-3 font-medium text-right">Avg</th>
                          <th className="py-2 px-3 font-medium">Category</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        <tr>
                          <td className="py-2 px-3 font-mono text-ink-secondary">1MS24CS001</td>
                          <td className="py-2 px-3 font-medium text-ink">Aarav Sharma</td>
                          <td className="py-2 px-3 text-right tabular-nums">82.5%</td>
                          <td className="py-2 px-3">
                            <CategoryBadge category="Fast Learner" />
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-mono text-ink-secondary">1MS24CS014</td>
                          <td className="py-2 px-3 font-medium text-ink">Meera Nair</td>
                          <td className="py-2 px-3 text-right tabular-nums">64.0%</td>
                          <td className="py-2 px-3">
                            <CategoryBadge category="Average Learner" />
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-mono text-ink-secondary">1MS24CS029</td>
                          <td className="py-2 px-3 font-medium text-ink">Rohan Kulkarni</td>
                          <td className="py-2 px-3 text-right tabular-nums">44.5%</td>
                          <td className="py-2 px-3">
                            <CategoryBadge category="Slow Learner" />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Row Institutional Feature List */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-ink">Core academic workflows</h2>
            <p className="text-sm text-ink-secondary mt-1">
              Structured workflows built around separate permissions for administrators, lecturers, and students.
            </p>
          </div>

          <div className="bg-white border border-line rounded-lg divide-y divide-line">
            <div id="for-lecturers" className="p-5 sm:p-6 grid md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-4">
                <h3 className="text-base font-semibold text-ink">For Lecturers</h3>
                <p className="text-xs text-ink-secondary mt-0.5">Assigned subject and section control</p>
              </div>
              <div className="md:col-span-8 text-sm text-ink-secondary leading-relaxed">
                Record daily, weekly, and monthly attendance with duplicate session protection; enter
                internal assessment marks; publish strict subject-only MCQ tests; upload module PDFs;
                and review or reject student study proofs with written feedback.
              </div>
            </div>

            <div id="for-students" className="p-5 sm:p-6 grid md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-4">
                <h3 className="text-base font-semibold text-ink">For Students</h3>
                <p className="text-xs text-ink-secondary mt-0.5">Personal records and study resources</p>
              </div>
              <div className="md:col-span-8 text-sm text-ink-secondary leading-relaxed">
                Check subject-wise attendance with automated below-75% alerts, inspect your Monday to
                Saturday class schedule, complete timed subject tests with instant grading, preview and
                download BCS501 module PDFs and question papers, and print your official report card.
              </div>
            </div>

            <div className="p-5 sm:p-6 grid md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-4">
                <h3 className="text-base font-semibold text-ink">For Administration</h3>
                <p className="text-xs text-ink-secondary mt-0.5">Institution-wide oversight and master setup</p>
              </div>
              <div className="md:col-span-8 text-sm text-ink-secondary leading-relaxed">
                Manage 180+ student records with bulk CSV import, verify lecturer accounts and subject
                allocations, configure master timetables with break periods across Sections A, B, and C,
                and audit learning material availability across all subjects.
              </div>
            </div>
          </div>
        </section>

        {/* How It Classifies Learners */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
          <div className="bg-white border border-line rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-line">
              <h2 className="text-base font-semibold text-ink">How it classifies learners</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Classification is calculated automatically from each student&apos;s mean score across Tests 1–4 and all enrolled subjects.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-muted border-b border-line text-xs text-ink-secondary">
                  <tr>
                    <th className="py-2.5 px-5 font-semibold">Category</th>
                    <th className="py-2.5 px-5 font-semibold">Score threshold</th>
                    <th className="py-2.5 px-5 font-semibold">Academic intervention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  <tr>
                    <td className="py-3 px-5">
                      <CategoryBadge category="Fast Learner" />
                    </td>
                    <td className="py-3 px-5 font-medium text-ink tabular-nums">Overall average ≥ 75%</td>
                    <td className="py-3 px-5 text-ink-secondary">
                      Recommended honors materials, advanced algorithmic tracks, and seminar problem sets.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5">
                      <CategoryBadge category="Average Learner" />
                    </td>
                    <td className="py-3 px-5 font-medium text-ink tabular-nums">50% ≤ Overall average &lt; 75%</td>
                    <td className="py-3 px-5 text-ink-secondary">
                      Recommended module textbooks, structured question banks, and targeted practice tests.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5">
                      <CategoryBadge category="Slow Learner" />
                    </td>
                    <td className="py-3 px-5 font-medium text-ink tabular-nums">Overall average &lt; 50%</td>
                    <td className="py-3 px-5 text-ink-secondary">
                      Flagged for faculty follow-up with remedial step-by-step guides and proof tracking.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Plain Institutional Footer */}
      <footer className="bg-white border-t border-line py-5 text-xs text-ink-secondary">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {new Date().getFullYear()} Maharaja Institute of Technology Thandavapura • StudentMetrics
          </span>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-ink hover:underline">
              Privacy Policy
            </Link>
            <Link to="/login" className="hover:text-ink hover:underline">
              Portal Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WelcomePage;
