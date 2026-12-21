import { ArrowRight, Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthAlert, AuthInput, OtpInput } from '../../components/auth/index.js';
import { Button, Card } from '../../components/common/index.js';
import { useAuth } from '../../hooks/useAuth.js';
import { AuthLayout } from '../../layouts/index.js';
import { authService } from '../../services/authService.js';

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyEmail } = useAuth();
  const state = location.state || {};

  const [email, setEmail] = useState(state.email || '');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(
    typeof state.resendCooldownSeconds === 'number' ? state.resendCooldownSeconds : 0
  );
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(
    state.fromSignup && state.verificationEmailSent
      ? `We sent a 6-digit verification code to ${state.email}.`
      : state.fromUnverifiedLogin
        ? 'Your account is not verified yet. Enter your code or request a new one below.'
        : ''
  );
  const [warning, setWarning] = useState(state.emailWarning || '');

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter the email address you registered with.');
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setSubmitting(true);
    setError('');
    setWarning('');
    setSuccess('');

    try {
      await verifyEmail({ email: trimmedEmail, otp });
      setSuccess('Email verified successfully. Taking you to profile setup...');
      navigate('/profile-setup', { replace: true });
    } catch (err) {
      setError(err.message || 'Verification failed. Please check your code and try again.');
      if (err.code === 'OTP_ATTEMPTS_EXCEEDED' || err.code === 'OTP_EXPIRED') {
        setOtp('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid registered email address before resending.');
      return;
    }

    setResending(true);
    setError('');
    setWarning('');
    setSuccess('');

    try {
      const response = await authService.resendOtp({ email: trimmedEmail });
      setOtp('');
      setCooldown(response.data?.resendCooldownSeconds ?? 60);
      setSuccess(`A new 6-digit verification code has been sent to ${trimmedEmail}.`);
    } catch (err) {
      if (err.code === 'OTP_COOLDOWN' && err.details?.[0]?.message) {
        const remaining = Number(err.details[0].message);
        if (Number.isFinite(remaining) && remaining > 0) {
          setCooldown(remaining);
        }
      }
      setError(err.message || 'Unable to resend verification code right now.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      panelTitle="One quick step to protect your workspace."
      panelDescription="Verifying your email ensures project briefs, client notes, and future team invitations stay tied to an authentic account."
    >
      <div className="mb-7">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-border bg-emerald-soft text-emerald-hover">
          <MailCheck className="h-5 w-5" />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
          Verify your email
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Enter the 6-digit verification code sent to your inbox. Codes expire after{' '}
          {state.expiresMinutes || 10} minutes.
        </p>
      </div>

      <Card className="p-6 sm:p-7">
        <form onSubmit={handleVerify} noValidate className="space-y-5">
          {warning && (
            <AuthAlert tone="warning" title="Verification email not sent yet">
              {warning}
            </AuthAlert>
          )}
          {success && <AuthAlert tone="success">{success}</AuthAlert>}
          {error && <AuthAlert tone="error">{error}</AuthAlert>}

          <AuthInput
            id="verify-email"
            name="email"
            type="email"
            label="Registered Email"
            placeholder="alex@studio.com"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            required
          />

          <div>
            <label className="mb-2 block text-sm font-medium text-forest-900">
              Verification Code
            </label>
            <OtpInput
              value={otp}
              onChange={(next) => {
                setOtp(next);
                if (error) setError('');
              }}
              disabled={submitting}
              hasError={Boolean(error)}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting || otp.length !== 6}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                Verify Email
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4 text-xs">
            <span className="text-ink-muted">Didn&rsquo;t receive a code?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-hover transition-colors hover:text-forest-900 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : resending ? 'Sending...' : 'Resend OTP'}
            </button>
          </div>
        </form>
      </Card>

      <p className="mt-5 text-center text-xs text-ink-muted">
        Already verified?{' '}
        <Link to="/login" className="font-semibold text-emerald-hover hover:underline">
          Back to Login
        </Link>
      </p>
    </AuthLayout>
  );
}
