import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Users,
  TrendingUp,
  ArrowRight,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  BarChart3,
  FileCheck2
} from 'lucide-react';

export const WelcomePage = () => {
  const navigate = useNavigate();
  const { loginWithDemo, isAuthenticated, user } = useAuth();

  const handleQuickRoleAccess = async (role) => {
    try {
      const loggedUser = await loginWithDemo(role);
      if (loggedUser.role === 'admin') navigate('/admin');
      else if (loggedUser.role === 'lecturer') navigate('/lecturer');
      else navigate('/student');
    } catch (err) {
      console.error(err);
      navigate('/login');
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
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight text-slate-900">Student Performance Analytics</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-pink-50 text-rose-600 border border-pink-200 px-2 py-0.5 rounded-full hidden sm:inline-block">v2.0 Pro</span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Autonomous Institute of Engineering & Technology</p>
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
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-pink-200 text-rose-600 text-xs font-semibold backdrop-blur-md shadow-sm shadow-pink-500/10">
              <Sparkles className="w-3.5 h-3.5 text-pink-500 animate-pulse" />
              <span>Institutional Academic Analytics & Evaluation Engine</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] text-slate-900">
              Track Your Learning.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-600 via-rose-500 to-pink-500">
                Improve Your Future.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
              A comprehensive student intelligence platform engineered for real-time continuous evaluation, automated learner classification, online assessments, and dedicated multi-role dashboards.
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
            </div>

            {/* Key feature pills */}
            <div className="pt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-pink-200/70 text-left">
              <div className="flex items-center gap-2.5 text-xs text-slate-700 font-medium">
                <CheckCircle2 className="w-4 h-4 text-pink-500 shrink-0" />
                <span>Real SQLite / PostgreSQL Auth</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700 font-medium">
                <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" />
                <span>180 Benchmark Students</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700 font-medium">
                <CheckCircle2 className="w-4 h-4 text-pink-600 shrink-0" />
                <span>Fast / Avg / Slow ML Analysis</span>
              </div>
            </div>
          </div>

          {/* Right Column: Glass Academic Graphic */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">

              {/* Outer decorative card with white-pink glassmorphism */}
              <div className="rounded-3xl p-6 sm:p-8 bg-white/85 border border-pink-100 backdrop-blur-2xl shadow-2xl shadow-pink-500/15 relative overflow-hidden group">

                {/* Internal accent bar */}
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-pink-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-md shadow-pink-500/20">
                      <BarChart3 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-slate-900">Academic Intelligence</h3>
                      <p className="text-[11px] text-slate-500">Live Continuous Evaluation</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 bg-pink-50 border border-pink-200 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                    Live System
                  </span>
                </div>

                {/* 3 Interactive Metric Highlights */}
                <div className="space-y-3.5 mb-6">
                  {/* Metric 1 */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-white to-pink-50/80 border border-pink-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-pink-100 border border-pink-200 flex items-center justify-center">
                        <Users className="w-4 h-4 text-rose-600" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900">180 Seeded Students</div>
                        <div className="text-[10px] text-slate-500">Sections A, B & C Classified</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-rose-600 bg-pink-100/70 px-2 py-0.5 rounded-md">100% Synced</span>
                  </div>

                  {/* Metric 2 */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-white to-rose-50/80 border border-pink-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-rose-100 border border-rose-200 flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-pink-600" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900">Learner Segmentation</div>
                        <div className="text-[10px] text-slate-500">Fast, Average & Slow Tracks</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-pink-600 bg-pink-100/70 px-2 py-0.5 rounded-md">Automated</span>
                  </div>

                  {/* Metric 3 */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-white to-pink-50/80 border border-pink-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-pink-100 border border-pink-200 flex items-center justify-center">
                        <FileCheck2 className="w-4 h-4 text-rose-600" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900">MCQ & Study Proofs</div>
                        <div className="text-[10px] text-slate-500">Continuous Formative Evaluation</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-rose-600 bg-pink-100/70 px-2 py-0.5 rounded-md">Verified</span>
                  </div>
                </div>

                {/* Quick 1-Click Role Direct Preview */}
                <div className="pt-4 border-t border-pink-100">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                    1-Click Direct Role Preview
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleQuickRoleAccess('admin')}
                      className="p-2.5 rounded-xl bg-gradient-to-br from-white to-pink-50/60 hover:from-pink-50 hover:to-rose-100/80 border border-pink-100 hover:border-pink-300 text-center transition-all group/btn shadow-xs"
                    >
                      <ShieldCheck className="w-4 h-4 text-rose-500 mx-auto mb-1 group-hover/btn:scale-110 transition-transform" />
                      <div className="text-[11px] font-semibold text-slate-800">Admin</div>
                      <div className="text-[9px] text-slate-500">Institution</div>
                    </button>

                    <button
                      onClick={() => handleQuickRoleAccess('lecturer')}
                      className="p-2.5 rounded-xl bg-gradient-to-br from-white to-pink-50/60 hover:from-pink-50 hover:to-rose-100/80 border border-pink-100 hover:border-pink-300 text-center transition-all group/btn shadow-xs"
                    >
                      <BookOpen className="w-4 h-4 text-pink-500 mx-auto mb-1 group-hover/btn:scale-110 transition-transform" />
                      <div className="text-[11px] font-semibold text-slate-800">Lecturer</div>
                      <div className="text-[9px] text-slate-500">Faculty</div>
                    </button>

                    <button
                      onClick={() => handleQuickRoleAccess('student')}
                      className="p-2.5 rounded-xl bg-gradient-to-br from-white to-pink-50/60 hover:from-pink-50 hover:to-rose-100/80 border border-pink-100 hover:border-pink-300 text-center transition-all group/btn shadow-xs"
                    >
                      <GraduationCap className="w-4 h-4 text-rose-600 mx-auto mb-1 group-hover/btn:scale-110 transition-transform" />
                      <div className="text-[11px] font-semibold text-slate-800">Student</div>
                      <div className="text-[9px] text-slate-500">Learner</div>
                    </button>
                  </div>
                </div>

              </div>

              {/* Floating aesthetic badge */}
              <div className="absolute -bottom-4 -right-4 p-3 rounded-2xl bg-white/95 border border-pink-200 backdrop-blur-xl shadow-lg shadow-pink-500/15 flex items-center gap-2.5 hidden sm:flex">
                <div className="w-3 h-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 animate-pulse" />
                <span className="text-xs font-semibold text-slate-800">NIST PBKDF2 Hashing Active</span>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-pink-100 py-6 text-center text-xs text-slate-500 bg-white/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Student Performance Analytics System • Autonomous Institute of Engineering & Technology</span>
          <span>FastAPI + SQLite/PostgreSQL Engine • React Vite</span>
        </div>
      </footer>
    </div>
  );
};
export default WelcomePage;
