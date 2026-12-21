import { ArrowRight, Loader2, Mail, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

export function SignUpPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    termsAccepted: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
    if (formError) setFormError('');
  };

  const validate = () => {
    const errors = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();

    if (trimmedName.length < 2) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!evaluatePasswordStrength(form.password).isStrong) {
      errors.password = 'Use 8+ characters with upper, lower, number, and special character.';
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!form.termsAccepted) {
      errors.termsAccepted = 'Please accept the Terms and Privacy Policy to continue.';
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFieldErrors({});

    try {
      const response = await authService.register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        termsAccepted: form.termsAccepted,
      });

      const data = response.data || {};
      navigate('/verify-email', {
        replace: true,
        state: {
          email: form.email.trim().toLowerCase(),
          verificationEmailSent: Boolean(data.verificationEmailSent),
          emailWarning: data.emailWarning || null,
          resendCooldownSeconds: data.resendCooldownSeconds ?? 0,
          expiresMinutes: data.expiresMinutes ?? 10,
          fromSignup: true,
        },
      });
    } catch (err) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) {
        setFieldErrors(serverFields);
      }
      setFormError(err.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      panelTitle="Create your account and leave guesswork behind."
      panelDescription="Set up your BriefReady AI workspace to analyse vague requests, surface unspoken risks, and confirm project scope before you build."
    >
      <div className="mb-7">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-hover hover:underline">
            Log in
          </Link>
        </p>
      </div>

      <Card className="p-6 sm:p-7">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && <AuthAlert tone="error">{formError}</AuthAlert>}

          <AuthInput
            id="signup-name"
            name="name"
            label="Full Name"
            placeholder="Alex Rivera"
            autoComplete="name"
            icon={User}
            value={form.name}
            onChange={handleChange('name')}
            error={fieldErrors.name}
            required
          />

          <AuthInput
            id="signup-email"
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
              id="signup-password"
              name="password"
              label="Password"
              placeholder="Create a strong password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange('password')}
              error={fieldErrors.password}
              required
            />
            <PasswordStrengthMeter password={form.password} />
          </div>

          <PasswordInput
            id="signup-confirm-password"
            name="confirmPassword"
            label="Confirm Password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            error={fieldErrors.confirmPassword}
            required
          />

          <div>
            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-secondary cursor-pointer">
              <input
                id="signup-terms"
                type="checkbox"
                checked={form.termsAccepted}
                onChange={handleChange('termsAccepted')}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-emerald-brand cursor-pointer"
              />
              <span>
                I agree to BriefReady AI&rsquo;s{' '}
                <span className="font-medium text-forest-900 underline decoration-border-strong underline-offset-2">
                  Terms of Service
                </span>{' '}
                and{' '}
                <span className="font-medium text-forest-900 underline decoration-border-strong underline-offset-2">
                  Privacy Policy
                </span>
                .
              </span>
            </label>
            {fieldErrors.termsAccepted && (
              <p className="mt-1.5 text-xs font-medium text-status-red-text">
                {fieldErrors.termsAccepted}
              </p>
            )}
          </div>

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
                Creating account...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      </Card>
    </AuthLayout>
  );
}
