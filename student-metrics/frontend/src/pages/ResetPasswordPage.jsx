import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { LogoWordmark } from '../components/ui/LogoWordmark';
import { Button } from '../components/ui/Button';

export const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resetPassword } = useAuth();

  const tokenFromUrl = searchParams.get('token') || '';
  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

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

  const strength = getPasswordStrength(newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!token.trim()) {
      setError('Password reset token is missing.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please verify your entries.');
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword(token.trim(), newPassword);
      setSuccess(true);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to reset password. The link may have expired or is invalid.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/welcome">
            <LogoWordmark size={24} />
          </Link>
          <Link to="/login" className="text-xs font-medium text-brand hover:underline">
            Sign in
          </Link>
        </div>

        <div className="bg-white border border-line rounded-lg p-6 space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Set new password</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Enter a new password for your institutional account.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded bg-status-danger-bg border border-status-danger-border flex items-start gap-2 text-status-danger text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="font-medium">{error}</div>
            </div>
          )}

          {success ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded bg-status-success-bg border border-status-success-border text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-status-success">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Password reset complete</span>
                </div>
                <p className="text-ink-secondary">
                  Your new password has been securely updated.
                </p>
              </div>
              <Button onClick={() => navigate('/login')} className="w-full">
                Proceed to sign in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!tokenFromUrl && (
                <div className="space-y-1">
                  <label htmlFor="reset-token" className="block text-sub font-medium text-ink">
                    Reset token
                  </label>
                  <input
                    id="reset-token"
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste reset token"
                    required
                    className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded font-mono text-xs focus:border-brand"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="reset-new-password" className="block text-sub font-medium text-ink">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="reset-new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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
                {newPassword && (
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
                <label htmlFor="reset-confirm-password" className="block text-sub font-medium text-ink">
                  Confirm new password
                </label>
                <input
                  id="reset-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand"
                />
              </div>

              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? 'Updating...' : 'Update password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
