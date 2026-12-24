import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { LogoWordmark } from '../components/ui/LogoWordmark';
import { Button } from '../components/ui/Button';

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
  const [error, setError] = useState(null);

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
        picture: '',
        role: 'student',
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
    <div className="min-h-screen bg-app text-ink grid lg:grid-cols-12">
      {/* Left Form Column */}
      <div className="lg:col-span-7 bg-white border-r border-line flex flex-col justify-between p-6 sm:p-10 lg:px-16">
        <header className="flex items-center justify-between">
          <Link to="/welcome">
            <LogoWordmark subtitle="Academic Portal" size={24} />
          </Link>
          <Link to="/welcome" className="text-xs font-medium text-ink-secondary hover:text-ink">
            ← Home
          </Link>
        </header>

        <main className="w-full max-w-md mx-auto py-8 space-y-6">
          <div>
            <h1 className="text-2xl font-semibold text-ink">Sign in</h1>
            <p className="text-sm text-ink-secondary mt-1">
              Enter your institutional credentials to access your dashboard.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded bg-status-danger-bg border border-status-danger-border flex items-start gap-2.5 text-status-danger text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="font-medium leading-relaxed">{error}</div>
            </div>
          )}

          <form onSubmit={handleRealLogin} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="login-email" className="block text-sub font-medium text-ink">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@studentmetrics.edu"
                required
                className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand transition-colors duration-150"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sub font-medium text-ink">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-brand hover:underline font-medium">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full h-9 px-3 pr-10 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand transition-colors duration-150"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 px-2.5 flex items-center text-ink-secondary hover:text-ink"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-line-strong text-brand accent-brand cursor-pointer"
                />
                <span className="text-xs text-ink-secondary">Remember me for 30 days</span>
              </label>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-line" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2.5 text-ink-secondary">Or</span>
            </div>
          </div>

          <Button
            variant="secondary"
            onClick={handleGoogleLogin}
            disabled={isLoading || Boolean(quickRoleLoading)}
            className="w-full gap-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
          </Button>

          {/* Compact Demo Access Outlined Links */}
          <div className="pt-4 border-t border-line">
            <p className="text-xs font-medium text-ink-secondary mb-2.5">Quick demo access</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { role: 'student', label: 'Student' },
                { role: 'lecturer', label: 'Lecturer' },
                { role: 'admin', label: 'Admin' },
              ].map((portal) => (
                <button
                  key={portal.role}
                  type="button"
                  onClick={() => handleDirectPortalAccess(portal.role)}
                  disabled={isLoading || Boolean(quickRoleLoading)}
                  className="h-8 px-2.5 rounded border border-line-strong bg-white hover:bg-surface-muted text-xs font-medium text-ink transition-colors duration-150 disabled:opacity-50"
                >
                  {quickRoleLoading === portal.role ? 'Opening...' : portal.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-ink-secondary text-center">
            Need an account?{' '}
            <Link to="/register" className="font-medium text-brand hover:underline">
              Create an account
            </Link>
            {!window.Capacitor?.isNativePlatform?.() && (
              <>
                {' · '}
                <a
                  href={APK_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-brand hover:underline"
                >
                  Android APK
                </a>
              </>
            )}
          </p>
        </main>

        <footer className="text-xs text-ink-secondary">
          Maharaja Institute of Technology Thandavapura ·{' '}
          <Link to="/privacy-policy" className="hover:text-ink underline">
            Privacy Policy
          </Link>
        </footer>
      </div>

      {/* Right Summary Panel */}
      <div className="lg:col-span-5 bg-app hidden lg:flex flex-col justify-center p-12 xl:p-16">
        <div className="max-w-md space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              VTU V Semester B.E. CSE
            </p>
            <h2 className="text-xl font-semibold text-ink mt-1">
              Academic records and learning analysis in one system
            </h2>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              Role-isolated access ensures students only view their own attendance, marks, and
              study resources while faculty and administrators manage assigned classes.
            </p>
          </div>

          <div className="bg-white border border-line rounded-lg divide-y divide-line">
            <div className="p-4">
              <div className="text-sub font-semibold text-ink">Admin portal</div>
              <p className="text-xs text-ink-secondary mt-0.5">
                Student roster management, lecturer verification, sections, master timetable, and reports.
              </p>
            </div>
            <div className="p-4">
              <div className="text-sub font-semibold text-ink">Lecturer portal</div>
              <p className="text-xs text-ink-secondary mt-0.5">
                Subject attendance, marks entry, MCQ test publishing, material uploads, and proof approval.
              </p>
            </div>
            <div className="p-4">
              <div className="text-sub font-semibold text-ink">Student portal</div>
              <p className="text-xs text-ink-secondary mt-0.5">
                Personal attendance alerts, Mon–Sat schedule, subject tests, BCS501 PDFs, and report card.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
