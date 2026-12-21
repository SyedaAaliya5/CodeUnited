import { ArrowLeft, KeyRound, Loader2, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthAlert, AuthInput } from '../../components/auth/index.js';
import { Button, Card } from '../../components/common/index.js';
import { AuthLayout } from '../../layouts/index.js';
import { authService } from '../../services/authService.js';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await authService.forgotPassword({ email: trimmedEmail });
      setSuccess(
        response.message ||
          'If an account exists with that email address, a password reset link has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Unable to process your request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      panelTitle="Recover access securely in minutes."
      panelDescription="We send a single-use, time-limited password reset link directly to your registered email address."
    >
      <div className="mb-7">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-border bg-emerald-soft text-emerald-hover">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
          Forgot your password?
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Enter your registered email address and we&rsquo;ll send you a secure reset link.
        </p>
      </div>

      <Card className="p-6 sm:p-7">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {success && <AuthAlert tone="success">{success}</AuthAlert>}
          {error && <AuthAlert tone="error">{error}</AuthAlert>}

          <AuthInput
            id="forgot-email"
            name="email"
            type="email"
            label="Email Address"
            placeholder="alex@studio.com"
            autoComplete="email"
            icon={Mail}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending reset link...
              </>
            ) : (
              'Send Reset Link'
            )}
          </Button>
        </form>
      </Card>

      <div className="mt-5 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:text-forest-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
