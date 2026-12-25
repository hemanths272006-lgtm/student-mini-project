import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthService } from '../services/api';
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  BookOpen,
  ShieldCheck,
  Download
} from 'lucide-react';

const APK_DOWNLOAD_URL =
  'https://github.com/hemanths272006-lgtm/student-mini-project/releases/latest/download/StudentMetrics.apk';

export const LoginPage = () => {
  const { login, loginWithGoogle, loginWithDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [quickRoleLoading, setQuickRoleLoading] = useState(null);
  const [demoEnabled, setDemoEnabled] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    AuthService.getDemoStatus()
      .then((res) => {
        if (active && res && typeof res.enabled === 'boolean') {
          setDemoEnabled(res.enabled);
        }
      })
      .catch(() => {
        // Keep visible while backend wakes; server still enforces ENABLE_DEMO_LOGIN
      });
    return () => {
      active = false;
    };
  }, []);

  const redirectByRole = (role) => {
    const from = location.state?.from?.pathname;
    if (from && from !== '/login' && from !== '/welcome' && from !== '/register') {
      navigate(from, { replace: true });
      return;
    }
    if (role === 'admin') navigate('/admin', { replace: true });
    else if (role === 'lecturer') navigate('/lecturer', { replace: true });
    else navigate('/student', { replace: true });
  };

  const handleRealLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please provide both your registered email and password.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const user = await login(email.trim(), password, rememberMe);
      redirectByRole(user.role);
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.detail;
      setError(detail || 'Authentication failed. Please verify your credentials or register a new account.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const user = await loginWithGoogle({
        email: email || 'student.google@studentmetrics.edu',
        name: 'Google Student Account',
        picture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        role: 'student'
      });
      redirectByRole(user.role);
    } catch (err) {
      setError('Google Sign-In failed. Please sign in with your registered email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectPortalAccess = async (portalRole) => {
    setQuickRoleLoading(portalRole);
    setError(null);
    try {
      const targetUser = await loginWithDemo(portalRole);
      if (targetUser.role === 'admin') navigate('/admin', { replace: true });
      else if (targetUser.role === 'lecturer') navigate('/lecturer', { replace: true });
      else navigate('/student', { replace: true });
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.detail;
      setError(detail || `Unable to open ${portalRole} portal right now.`);
    } finally {
      setQuickRoleLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-pink-50/90 to-rose-100/90 text-slate-900 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden">
      {/* Ambient Radial Pink Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[650px] h-[350px] bg-gradient-to-b from-pink-300/30 via-rose-200/20 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-pink-300/25 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-rose-300/25 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Main Container */}
      <div className="w-full max-w-md">

        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link to="/welcome" className="inline-flex items-center gap-2.5 mb-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-pink-400 flex items-center justify-center shadow-lg shadow-pink-500/25 border border-pink-300/50 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Performance Analytics</h1>
          <p className="text-xs text-slate-500 mt-1">Autonomous College Academic Management</p>
        </div>

        {/* White & Pink Glassmorphic Login Card */}
        <div className="bg-white/90 border border-pink-100 backdrop-blur-2xl rounded-3xl p-7 sm:p-9 shadow-2xl shadow-pink-500/15 relative">

          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Welcome Back</h2>
            <p className="text-xs text-slate-500 mt-1">Enter your credentials to access your dashboard</p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs animate-shake">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{error}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleRealLogin} className="space-y-4">

            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-rose-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-white border border-pink-200 text-slate-900 placeholder-slate-400 rounded-2xl text-sm focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-rose-600 hover:text-rose-500 font-medium transition-colors"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-rose-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-11 py-3 bg-white border border-pink-200 text-slate-900 placeholder-slate-400 rounded-2xl text-sm focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-rose-600 focus:outline-none transition-colors"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded bg-white border-pink-300 text-pink-600 focus:ring-pink-500/30 focus:ring-offset-0 cursor-pointer accent-pink-600"
                />
                <span className="text-xs text-slate-600">Remember me for 30 days</span>
              </label>
            </div>

            {/* Primary Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white font-semibold text-sm shadow-xl shadow-pink-500/30 hover:shadow-pink-500/45 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Social Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-pink-100" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase">
              <span className="bg-white px-3 text-slate-400 font-semibold tracking-wider">
                Or Continue With
              </span>
            </div>
          </div>

          {/* Google Sign In Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading || Boolean(quickRoleLoading)}
            className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-pink-50/70 border border-pink-200 hover:border-pink-300 text-slate-700 hover:text-rose-700 font-medium text-xs flex items-center justify-center gap-3 transition-all shadow-xs"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.15z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.36 7.34 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.98 0 12c0 2.02.46 3.84 1.26 5.42l4.02-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.25 2.64 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* 1-Click Direct Portal Access (only shown when backend ENABLE_DEMO_LOGIN flag is enabled) */}
          {demoEnabled && (
            <div className="mt-6 pt-5 border-t border-pink-100">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-3">
                1-Click Direct Portal Access
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    role: 'student',
                    label: 'Student',
                    sub: 'Learner',
                    icon: GraduationCap,
                    gradient: 'from-pink-500 to-rose-500',
                  },
                  {
                    role: 'lecturer',
                    label: 'Teacher',
                    sub: 'Faculty',
                    icon: BookOpen,
                    gradient: 'from-rose-500 to-pink-600',
                  },
                  {
                    role: 'admin',
                    label: 'Admin',
                    sub: 'Control',
                    icon: ShieldCheck,
                    gradient: 'from-pink-600 to-rose-600',
                  },
                ].map((portal) => {
                  const Icon = portal.icon;
                  const busy = quickRoleLoading === portal.role;
                  return (
                    <button
                      key={portal.role}
                      type="button"
                      onClick={() => handleDirectPortalAccess(portal.role)}
                      disabled={isLoading || Boolean(quickRoleLoading)}
                      className="group flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-gradient-to-b from-white to-pink-50/70 hover:from-pink-50 hover:to-rose-50 border border-pink-200/80 hover:border-pink-400 shadow-xs hover:shadow-md hover:shadow-pink-500/10 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${portal.gradient} flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform`}
                      >
                        {busy ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Icon className="w-4 h-4" />
                        )}
                      </div>
                      <div className="text-center leading-tight">
                        <div className="text-xs font-bold text-slate-800 group-hover:text-rose-700">
                          {portal.label}
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium">{portal.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* Bottom Registration & Welcome Links */}
        <div className="text-center mt-6 space-y-2">
          <p className="text-xs text-slate-600">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-rose-600 hover:text-rose-500 transition-colors">
              Create an Account
            </Link>
          </p>
          <p className="text-xs text-slate-500 flex items-center justify-center gap-3 flex-wrap">
            <Link to="/welcome" className="hover:text-rose-600 transition-colors">
              ← Return to Welcome Page
            </Link>
            {!window.Capacitor?.isNativePlatform?.() && (
              <>
                <span className="text-pink-300">•</span>
                <a
                  href={APK_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-pink-600 hover:text-rose-600 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Android APK
                </a>
              </>
            )}
          </p>
        </div>

      </div>
    </div>
  );
};
export default LoginPage;
