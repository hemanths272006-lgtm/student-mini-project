import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import CustomSelect from '../components/CustomSelect';
import { LogoWordmark } from '../components/ui/LogoWordmark';
import { Button } from '../components/ui/Button';

export const RegisterPage = () => {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [usn, setUsn] = useState('');
  const [section, setSection] = useState('A');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-line' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-status-danger' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-status-warning' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-brand' };
    return { score: 4, label: 'Strong', color: 'bg-status-success' };
  };

  const strength = getPasswordStrength(password);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        usn: usn.trim() ? usn.trim().toUpperCase() : null,
        section: role === 'student' ? section : null,
        department: role === 'lecturer' ? department : null,
      };

      const user = await register(payload);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'lecturer') navigate('/lecturer');
      else navigate('/student');
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.detail;
      setError(detail || 'Registration failed. Please verify your details or use a different email.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const user = await loginWithGoogle({
        email: email || 'student.new@studentmetrics.edu',
        name: name || 'Registered Student',
        picture: '',
        role: 'student',
      });
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'lecturer') navigate('/lecturer');
      else navigate('/student');
    } catch (err) {
      setError('Google registration could not be completed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col justify-center items-center px-4 py-8">
      <main className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/welcome">
            <LogoWordmark size={24} />
          </Link>
          <Link to="/login" className="text-xs font-medium text-brand hover:underline">
            Sign in instead
          </Link>
        </div>

        <div className="bg-white border border-line rounded-lg p-6 space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-ink">Create account</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Select your role and provide your academic information.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-surface-muted border border-line rounded">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`h-8 rounded-sm text-xs font-medium transition-colors duration-150 ${
                role === 'student' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setRole('lecturer')}
              className={`h-8 rounded-sm text-xs font-medium transition-colors duration-150 ${
                role === 'lecturer' ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Lecturer
            </button>
          </div>

          {role === 'lecturer' && (
            <div className="p-3 rounded bg-status-warning-bg border border-status-warning-border text-status-warning text-xs">
              <strong>Verification required:</strong> New lecturer accounts require administrator approval before editing marks.
            </div>
          )}

          {error && (
            <div className="p-3 rounded bg-status-danger-bg border border-status-danger-border flex items-start gap-2 text-status-danger text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="font-medium">{error}</div>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="reg-name" className="block text-sub font-medium text-ink">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                required
                className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-email" className="block text-sub font-medium text-ink">
                Institutional email
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. aarav.sharma@studentmetrics.edu"
                required
                className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand"
              />
            </div>

            {role === 'student' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="reg-usn" className="block text-sub font-medium text-ink">
                    USN
                  </label>
                  <input
                    id="reg-usn"
                    type="text"
                    value={usn}
                    onChange={(e) => setUsn(e.target.value)}
                    placeholder="1MS24CS001"
                    className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm uppercase font-mono focus:border-brand"
                  />
                </div>
                <CustomSelect
                  label="Section"
                  value={section}
                  onChange={setSection}
                  options={[
                    { value: 'A', label: 'Section A' },
                    { value: 'B', label: 'Section B' },
                    { value: 'C', label: 'Section C' },
                  ]}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label htmlFor="reg-dept" className="block text-sub font-medium text-ink">
                  Department
                </label>
                <input
                  id="reg-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science & Engineering"
                  className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand"
                />
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="reg-password" className="block text-sub font-medium text-ink">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  className="w-full h-9 px-3 pr-10 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 px-2.5 flex items-center text-ink-secondary hover:text-ink"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="pt-1">
                  <div className="flex items-center justify-between text-xs text-ink-secondary mb-1">
                    <span>Strength</span>
                    <span className="font-medium text-ink">{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 h-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`rounded-sm ${step <= strength.score ? strength.color : 'bg-line'}`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-confirm" className="block text-sub font-medium text-ink">
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="w-full h-9 px-3 pr-10 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand"
                />
                {confirmPassword && password === confirmPassword && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-status-success">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                )}
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? 'Creating account...' : 'Create account'}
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

          <Button variant="secondary" onClick={handleGoogleRegister} disabled={isLoading} className="w-full">
            Continue with Google
          </Button>
        </div>
      </main>
    </div>
  );
};

export default RegisterPage;
