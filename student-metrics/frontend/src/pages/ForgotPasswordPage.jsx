import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { LogoWordmark } from '../components/ui/LogoWordmark';
import { Button } from '../components/ui/Button';

export const ForgotPasswordPage = () => {
  const { forgotPassword } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successData, setSuccessData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please provide your registered institutional email.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await forgotPassword(email.trim());
      setSuccessData(data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to generate password recovery link. Please try again.');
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
            Back to sign in
          </Link>
        </div>

        <div className="bg-white border border-line rounded-lg p-6 space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Forgot password</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Enter your registered email to generate a time-limited reset token.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded bg-status-danger-bg border border-status-danger-border flex items-start gap-2 text-status-danger text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="font-medium">{error}</div>
            </div>
          )}

          {successData ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded bg-status-success-bg border border-status-success-border text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-status-success">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Recovery token generated</span>
                </div>
                <p className="text-ink-secondary leading-relaxed">
                  {successData.message || 'If an account exists with this email, instructions have been generated.'}
                </p>
              </div>

              {successData.reset_token && (
                <div className="p-3.5 rounded bg-brand-tint border border-brand-border text-xs space-y-2">
                  <div className="font-semibold text-brand">Evaluation reset access</div>
                  <p className="text-ink-secondary">
                    A reset token was generated in the database. Open the password reset form directly:
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(successData.reset_url || `/reset-password?token=${successData.reset_token}`)}
                    className="w-full"
                  >
                    <span>Proceed to reset form</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}

              <Link
                to="/login"
                className="h-9 w-full rounded bg-white hover:bg-surface-muted border border-line-strong text-ink text-sub font-medium flex items-center justify-center transition-colors duration-150"
              >
                Return to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="forgot-email" className="block text-sub font-medium text-ink">
                  Registered email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. aarav.sharma@studentmetrics.edu"
                  required
                  className="w-full h-9 px-3 bg-white border border-line-strong text-ink placeholder:text-ink-muted rounded text-sm focus:border-brand"
                />
              </div>

              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? 'Sending...' : 'Send reset instructions'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
