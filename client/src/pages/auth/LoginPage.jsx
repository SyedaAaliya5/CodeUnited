import { ArrowLeft, ArrowRight, KeyRound, Loader2, Mail, PlayCircle, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthAlert, AuthInput, PasswordInput } from '../../components/auth/index.js';
import { Button, Card } from '../../components/common/index.js';
import { useAuth } from '../../hooks/useAuth.js';
import { AuthLayout } from '../../layouts/index.js';
import { extractFieldErrors } from '../../utils/passwordStrength.js';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, verifyTwoFactorLogin, demoLogin } = useAuth();
  const resetSuccess = location.state?.resetSuccess;
  const redirectPath = location.state?.from || '/dashboard';

  const [form, setForm] = useState({
    email: location.state?.email || '',
    password: '',
    rememberMe: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [twoFactorState, setTwoFactorState] = useState(null); // { challengeToken, rememberMe }
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    const trimmedEmail = form.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!form.password) {
      errors.password = 'Please enter your password.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFieldErrors({});

    try {
      const response = await login({
        email: trimmedEmail,
        password: form.password,
        rememberMe: form.rememberMe,
      });
      if (response.data?.requires2FA) {
        setTwoFactorState({
          challengeToken: response.data.challengeToken,
          rememberMe: Boolean(response.data.rememberMe),
        });
        setTwoFactorCode('');
        setUseRecoveryCode(false);
        return;
      }
      const loggedInUser = response.data?.user;
      if (loggedInUser && !loggedInUser.profileCompleted && !location.state?.from) {
        navigate('/profile-setup', { replace: true });
      } else {
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      if (err.code === 'AUTH_EMAIL_NOT_VERIFIED') {
        navigate('/verify-email', {
          replace: true,
          state: {
            email: trimmedEmail,
            fromUnverifiedLogin: true,
          },
        });
        return;
      }

      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) {
        setFieldErrors(serverFields);
      }
      setFormError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify2FA = async (event) => {
    event.preventDefault();
    if (!twoFactorCode.trim()) {
      setFormError(useRecoveryCode ? 'Enter a recovery code.' : 'Enter your 6-digit authenticator code.');
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const response = await verifyTwoFactorLogin({
        challengeToken: twoFactorState.challengeToken,
        code: twoFactorCode.trim(),
        isRecoveryCode: useRecoveryCode,
        rememberMe: twoFactorState.rememberMe,
      });
      const loggedInUser = response.data?.user;
      if (loggedInUser && !loggedInUser.profileCompleted && !location.state?.from) {
        navigate('/profile-setup', { replace: true });
      } else {
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      if (err.code === '2FA_CHALLENGE_EXPIRED') {
        setTwoFactorState(null);
      }
      setFormError(err.message || 'Verification failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    if (demoLoading || submitting) return;
    setDemoLoading(true);
    setFormError('');
    setFieldErrors({});
    try {
      await demoLogin();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(err.message || 'Unable to start demo session. Please try again.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthLayout
      panelTitle="Welcome back to calmer project kickoffs."
      panelDescription="Sign in to pick up where you left off—review pending questions, refine briefs, and keep scope clear across every project."
    >
      <div className="mb-7">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
          Sign in to BriefReady AI
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          New here?{' '}
          <Link to="/signup" className="font-semibold text-emerald-hover hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      <Card className="p-6 sm:p-7">
        {twoFactorState ? (
          <form onSubmit={handleVerify2FA} noValidate className="space-y-4">
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-border bg-emerald-tint p-3.5 text-forest-900">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-brand" />
              <div>
                <p className="text-sm font-semibold">Two-Factor Verification</p>
                <p className="text-xs text-ink-secondary">
                  {useRecoveryCode
                    ? 'Enter one of your single-use recovery codes (e.g. ABCD-1234).'
                    : 'Enter the 6-digit code from Google Authenticator or your authenticator app.'}
                </p>
              </div>
            </div>

            {formError && <AuthAlert tone="error">{formError}</AuthAlert>}

            <AuthInput
              id="login-2fa-code"
              name="code"
              type="text"
              label={useRecoveryCode ? 'Recovery Code' : 'Authenticator Code'}
              placeholder={useRecoveryCode ? 'ABCD-1234' : '000000'}
              autoComplete="one-time-code"
              icon={KeyRound}
              value={twoFactorCode}
              onChange={(e) => {
                setTwoFactorCode(e.target.value);
                if (formError) setFormError('');
              }}
              required
            />

            <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Verify &amp; Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setUseRecoveryCode((prev) => !prev);
                  setTwoFactorCode('');
                  setFormError('');
                }}
                className="font-semibold text-emerald-hover hover:underline cursor-pointer"
              >
                {useRecoveryCode ? 'Use 6-digit app code' : 'Use a recovery code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTwoFactorState(null);
                  setTwoFactorCode('');
                  setFormError('');
                }}
                className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-forest-900 cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" /> Back to login
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {resetSuccess && (
            <AuthAlert tone="success">
              Your password has been updated. You can now sign in with your new password.
            </AuthAlert>
          )}
          {formError && <AuthAlert tone="error">{formError}</AuthAlert>}

          <AuthInput
            id="login-email"
            name="email"
            type="email"
            label="Email Address"
            placeholder="alex@studio.com"
            autoComplete="email"
            icon={Mail}
            value={form.email}
            onChange={handleChange('email')}
            error={fieldErrors.email}
            required
          />

          <div>
            <PasswordInput
              id="login-password"
              name="password"
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange('password')}
              error={fieldErrors.password}
              required
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-0.5">
            <label className="flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={form.rememberMe}
                onChange={handleChange('rememberMe')}
                className="h-4 w-4 rounded border-border-strong accent-emerald-brand cursor-pointer"
              />
              Remember me
            </label>

            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-emerald-hover hover:text-forest-900 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting || demoLoading}
            className="mt-2 w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Log In
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
          </form>
        )}

        {/* Demo Account Access */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border-subtle" />
          <span className="text-[11px] font-medium tracking-wide text-ink-muted uppercase">
            or try instantly
          </span>
          <div className="h-px flex-1 bg-border-subtle" />
        </div>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={demoLoading || submitting}
          onClick={handleDemoLogin}
          className="w-full border-emerald-border bg-emerald-tint text-forest-900 hover:border-emerald-brand hover:bg-emerald-soft"
        >
          {demoLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-emerald-brand" />
              Starting Demo Session...
            </>
          ) : (
            <>
              <PlayCircle className="h-4 w-4 text-emerald-brand" />
              Continue as Demo User
            </>
          )}
        </Button>

        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-ink-muted">
          No sign-up or email verification needed. Loads isolated sample projects without affecting
          real accounts.
        </p>
      </Card>
    </AuthLayout>
  );
}
