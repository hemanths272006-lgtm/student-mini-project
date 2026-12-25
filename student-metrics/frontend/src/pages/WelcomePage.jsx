import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthService } from '../services/api';
import {
  GraduationCap,
  TrendingUp,
  ArrowRight,
  ChevronRight,
  BarChart3,
  FileCheck2,
  BookOpen,
  Download,
  ShieldCheck
} from 'lucide-react';

const APK_DOWNLOAD_URL =
  'https://github.com/hemanths272006-lgtm/student-mini-project/releases/latest/download/StudentMetrics.apk';

export const WelcomePage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, loginWithDemo } = useAuth();
  const [demoEnabled, setDemoEnabled] = useState(true);
  const [quickRoleLoading, setQuickRoleLoading] = useState(null);
  const [quickError, setQuickError] = useState(null);

  useEffect(() => {
    let active = true;
    AuthService.getDemoStatus()
      .then((res) => {
        if (active && res && typeof res.enabled === 'boolean') {
          setDemoEnabled(res.enabled);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleQuickAccess = async (portalRole) => {
    setQuickRoleLoading(portalRole);
    setQuickError(null);
    try {
      const targetUser = await loginWithDemo(portalRole);
      if (targetUser.role === 'admin') navigate('/admin', { replace: true });
      else if (targetUser.role === 'lecturer') navigate('/lecturer', { replace: true });
      else navigate('/student', { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      setQuickError(detail || `Unable to open ${portalRole} portal right now.`);
    } finally {
      setQuickRoleLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-pink-50/90 to-rose-100/90 text-slate-900 selection:bg-pink-500 selection:text-white relative overflow-hidden flex flex-col justify-between">
      {/* Ambient Radial Pink Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[850px] h-[460px] bg-gradient-to-b from-pink-300/30 via-rose-200/20 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-rose-300/25 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-pink-300/30 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top Navigation Bar */}
      <header className="border-b border-pink-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/welcome')}>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-pink-400 flex items-center justify-center shadow-lg shadow-pink-500/25 border border-pink-300/50">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-900 block leading-tight">
                Student Performance Analytics
              </span>
              <p className="text-xs text-slate-500 hidden sm:block">
                Autonomous Institute of Engineering & Technology
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <button
                onClick={() => {
                  if (user.role === 'admin') navigate('/admin');
                  else if (user.role === 'lecturer') navigate('/lecturer');
                  else navigate('/student');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-sm font-medium transition-all shadow-md shadow-pink-500/25"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-rose-700 hover:bg-pink-50 rounded-xl transition-all border border-pink-200 bg-white"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 rounded-xl transition-all shadow-md shadow-pink-500/25 hover:shadow-pink-500/40"
                >
                  Create Account
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

          {/* Left Column: Branding, Tagline & Call-to-actions */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] text-slate-900">
              Track Your Learning.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-600 via-rose-500 to-pink-500">
                Improve Your Future.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto lg:mx-0 font-normal leading-relaxed">
              Monitor academic performance, complete online assessments, and access personalized study resources across student, faculty, and admin portals.
            </p>

            {/* Main Action Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white font-semibold text-base shadow-xl shadow-pink-500/30 hover:shadow-pink-500/45 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>Get Started</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                onClick={() => navigate('/register')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/90 hover:bg-pink-50 text-slate-700 hover:text-rose-700 font-medium text-base border border-pink-200 hover:border-pink-300 shadow-sm transition-all duration-200"
              >
                <span>Register as Student</span>
                <ChevronRight className="w-4 h-4 text-rose-400" />
              </button>

              {!window.Capacitor?.isNativePlatform?.() && (
                <a
                  href={APK_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-rose-50/90 hover:bg-pink-100 text-rose-700 font-semibold text-sm border border-pink-200 hover:border-pink-300 shadow-sm transition-all duration-200"
                >
                  <Download className="w-4 h-4 text-pink-600" />
                  <span>Download Android APK</span>
                </a>
              )}
            </div>
          </div>

          {/* Right Column: Clean Academic Overview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl p-6 sm:p-8 bg-white/85 border border-pink-100 backdrop-blur-2xl shadow-2xl shadow-pink-500/15">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-pink-100">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-md shadow-pink-500/20">
                  <BarChart3 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-slate-900">Academic Portal</h3>
                  <p className="text-[11px] text-slate-500">Unified Learning & Evaluation</p>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-white to-pink-50/80 border border-pink-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-pink-100 border border-pink-200 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4 text-rose-600" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Performance Analytics</div>
                    <div className="text-[11px] text-slate-500">Track semester marks, attendance & trends</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-white to-rose-50/80 border border-pink-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-200 flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-4 h-4 text-pink-600" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Assessments & Study Proofs</div>
                    <div className="text-[11px] text-slate-500">Take online MCQ tests & submit study logs</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-white to-pink-50/80 border border-pink-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-pink-100 border border-pink-200 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 text-rose-600" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Personalized Resources</div>
                    <div className="text-[11px] text-slate-500">Curated PDFs, Mon–Sat timetables & attendance</div>
                  </div>
                </div>
              </div>

              {demoEnabled && !isAuthenticated && (
                <div className="mt-5 pt-4 border-t border-pink-100">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    1-Click Direct Portal Access
                  </p>
                  {quickError && (
                    <p className="text-xs text-rose-600 font-medium mb-2">{quickError}</p>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { role: 'student', label: 'Student', sub: 'Learner', icon: GraduationCap, gradient: 'from-pink-500 to-rose-500' },
                      { role: 'lecturer', label: 'Lecturer', sub: 'Faculty', icon: BookOpen, gradient: 'from-rose-500 to-pink-600' },
                      { role: 'admin', label: 'Admin', sub: 'Control', icon: ShieldCheck, gradient: 'from-pink-600 to-rose-600' },
                    ].map((portal) => {
                      const Icon = portal.icon;
                      const busy = quickRoleLoading === portal.role;
                      return (
                        <button
                          key={portal.role}
                          type="button"
                          onClick={() => handleQuickAccess(portal.role)}
                          disabled={Boolean(quickRoleLoading)}
                          className="group flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl bg-gradient-to-b from-white to-pink-50/70 hover:from-pink-50 hover:to-rose-50 border border-pink-200/80 hover:border-pink-400 shadow-xs hover:shadow-md hover:shadow-pink-500/10 transition-all disabled:opacity-60"
                        >
                          <div className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${portal.gradient} flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform`}>
                            {busy ? (
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <Icon className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="text-center leading-tight">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-rose-700">{portal.label}</div>
                            <div className="text-[10px] text-slate-400 font-medium">{portal.sub}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-pink-100 py-5 text-center text-xs text-slate-500 bg-white/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
          <span>Student Performance Analytics • Autonomous Institute of Engineering & Technology</span>
          <Link to="/privacy-policy" className="text-pink-600 hover:text-pink-700 font-medium hover:underline">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
};
export default WelcomePage;
