import { ArrowLeft, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AuthAlert,
  AuthInput,
  PasswordInput,
  PasswordStrengthMeter,
} from '../../components/auth/index.js';
import { Button, Card } from '../../components/common/index.js';
import { AuthLayout } from '../../layouts/index.js';
import { authService } from '../../services/authService.js';
import {
  evaluatePasswordStrength,
  extractFieldErrors,
} from '../../utils/passwordStrength.js';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    const trimmedToken = token.trim();

    if (trimmedToken.length < 32) {
      errors.token = 'Please use the valid reset link sent to your email.';
    }
    if (!evaluatePasswordStrength(password).isStrong) {
      errors.password = 'Use 8+ characters with upper, lower, number, and special character.';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFieldErrors({});

    try {
      await authService.resetPassword({
        token: trimmedToken,
        password,
        confirmPassword,
      });

      navigate('/login', {
        replace: true,
        state: { resetSuccess: true },
      });
    } catch (err) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) {
        setFieldErrors(serverFields);
      }
      setFormError(err.message || 'Could not reset password. Your link may have expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      panelTitle="Choose a strong new password."
      panelDescription="Resetting your password immediately hashes your new credentials with bcrypt and revokes any older active sessions."
    >
      <div className="mb-7">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-border bg-emerald-soft text-emerald-hover">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Enter a new password for your BriefReady AI account.
        </p>
      </div>

      <Card className="p-6 sm:p-7">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {!tokenFromUrl && (
            <AuthAlert tone="info">
              No reset token was detected in the URL. Paste the token from your reset email or open
              the link directly.
            </AuthAlert>
          )}
          {formError && <AuthAlert tone="error">{formError}</AuthAlert>}

          {!tokenFromUrl && (
            <AuthInput
              id="reset-token"
              name="token"
              label="Reset Token"
              placeholder="Paste token from your reset email"
              icon={KeyRound}
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                setFieldErrors((prev) => ({ ...prev, token: '' }));
              }}
              error={fieldErrors.token}
              required
            />
          )}

          <div>
            <PasswordInput
              id="reset-password"
              name="password"
              label="New Password"
              placeholder="Create a strong new password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((prev) => ({ ...prev, password: '' }));
              }}
              error={fieldErrors.password}
              required
            />
            <PasswordStrengthMeter password={password} />
          </div>

          <PasswordInput
            id="reset-confirm-password"
            name="confirmPassword"
            label="Confirm New Password"
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
            }}
            error={fieldErrors.confirmPassword}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="mt-2 w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating password...
              </>
            ) : (
              'Reset Password'
            )}
          </Button>
        </form>
      </Card>

      <div className="mt-5 flex items-center justify-center gap-4 text-xs">
        <Link
          to="/forgot-password"
          className="font-semibold text-emerald-hover hover:underline"
        >
          Request new link
        </Link>
        <span className="text-border-strong">&middot;</span>
        <Link
          to="/login"
          className="inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-forest-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
