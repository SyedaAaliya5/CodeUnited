import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthAlert, AuthInput, OtpInput } from '../../components/auth/index.js';
import { Button, Card } from '../../components/common/index.js';
import { useAuth } from '../../hooks/useAuth.js';
import { AuthLayout } from '../../layouts/index.js';
import { authService } from '../../services/authService.js';

const CHANNEL_OPTIONS = [
  {
    key: 'email',
    label: 'Email',
    subtitle: 'Gmail SMTP',
    icon: Mail,
    description: 'Receive a 6-digit code in your registered email inbox.',
  },
  {
    key: 'sms',
    label: 'SMS',
    subtitle: 'MSG91',
    icon: MessageSquareText,
    description: 'Receive a 6-digit text message on your mobile number.',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    subtitle: 'Cloud API',
    icon: MessageCircle,
    description: 'Receive a 6-digit code via WhatsApp Business.',
  },
];

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyEmail } = useAuth();
  const state = location.state || {};

  const [channel, setChannel] = useState('email');
  const [channelStatuses, setChannelStatuses] = useState(null);
  const [loadingChannels, setLoadingChannels] = useState(true);
  const [meta, setMeta] = useState({
    expiresMinutes: state.expiresMinutes || 10,
    maxAttempts: 5,
    resendCooldownSeconds: 60,
  });

  const [email, setEmail] = useState(state.email || '');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(
    typeof state.resendCooldownSeconds === 'number' ? state.resendCooldownSeconds : 0
  );
  const [submitting, setSubmitting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(
    state.fromSignup && state.verificationEmailSent
      ? `We sent a 6-digit verification code to ${state.email}.`
      : state.fromUnverifiedLogin
        ? 'Your account is not verified yet. Choose a delivery method below to request a code.'
        : ''
  );
  const [warning, setWarning] = useState(state.emailWarning || '');

  useEffect(() => {
    authService
      .getOtpChannels()
      .then((res) => {
        if (res.data?.channels) {
          setChannelStatuses(res.data.channels);
        }
        setMeta({
          expiresMinutes: res.data?.expiresMinutes ?? 10,
          maxAttempts: res.data?.maxAttempts ?? 5,
          resendCooldownSeconds: res.data?.resendCooldownSeconds ?? 60,
        });
      })
      .catch(() => {
        setChannelStatuses(null);
      })
      .finally(() => setLoadingChannels(false));
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const activeChannelStatus = channelStatuses?.[channel] || null;
  const activeChannelUnavailable = Boolean(channelStatuses && activeChannelStatus && !activeChannelStatus.available);

  const handleSelectChannel = (nextChannel) => {
    setChannel(nextChannel);
    setError('');
    setSuccess('');
    setWarning('');
  };

  const handleSendOtp = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter your registered email address first.');
      return;
    }

    if (channel === 'sms' || channel === 'whatsapp') {
      const digits = mobile.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        setError('Please enter a valid mobile number (10–15 digits, including country code).');
        return;
      }
    }

    if (activeChannelUnavailable) {
      setError(
        activeChannelStatus?.reason ||
          `${activeChannelStatus?.label || channel} OTP delivery is currently unavailable.`
      );
      return;
    }

    setSending(true);
    setError('');
    setWarning('');
    setSuccess('');

    try {
      const response = await authService.sendOtp({
        email: trimmedEmail,
        channel,
        ...(channel === 'sms' || channel === 'whatsapp' ? { mobile: mobile.trim() } : {}),
      });
      setOtp('');
      setCooldown(response.data?.resendCooldownSeconds ?? meta.resendCooldownSeconds);
      setSuccess(
        response.message ||
          `A 6-digit verification code has been sent via ${channel.toUpperCase()}.`
      );
    } catch (err) {
      if (err.code === 'OTP_COOLDOWN' && err.details?.[0]?.message) {
        const remaining = Number(err.details[0].message);
        if (Number.isFinite(remaining) && remaining > 0) {
          setCooldown(remaining);
        }
      }
      setError(err.message || 'Unable to send verification code right now.');
    } finally {
      setSending(false);
    }
  };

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
      setSuccess('Account verified successfully. Taking you to profile setup...');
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

  return (
    <AuthLayout
      panelTitle="Verify your account your way."
      panelDescription="Choose Email, SMS, or WhatsApp to receive a secure, single-use 6-digit verification code. Codes expire after 10 minutes and are never displayed in the browser."
    >
      <div className="mb-6">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-border bg-emerald-soft text-emerald-hover">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
          Verify your account
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Select a delivery channel, enter the 6-digit code within{' '}
          <strong>{meta.expiresMinutes} minutes</strong> (max {meta.maxAttempts} attempts).
        </p>
      </div>

      <Card className="p-6 sm:p-7">
        {/* 3-Channel Delivery Selector */}
        <div className="mb-5">
          <p className="mb-2.5 text-xs font-semibold tracking-wide text-forest-900 uppercase">
            1. Choose OTP Delivery Method
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="OTP delivery method">
            {CHANNEL_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = channel === option.key;
              const statusObj = channelStatuses?.[option.key];
              const isAvailable = statusObj ? Boolean(statusObj.available) : null;

              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectChannel(option.key)}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-emerald-brand bg-emerald-tint ring-2 ring-emerald-brand/20'
                      : 'border-border-subtle bg-canvas hover:border-border-strong hover:bg-surface'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        selected
                          ? 'bg-forest-900 text-emerald-border'
                          : 'bg-surface text-forest-800 border border-border-subtle'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    {loadingChannels ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-muted" />
                    ) : isAvailable === true ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-2 py-0.5 text-[10px] font-bold text-emerald-hover">
                        <CheckCircle2 className="h-2.5 w-2.5" /> Ready
                      </span>
                    ) : isAvailable === false ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Unavailable
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-forest-900">{option.label}</p>
                  <p className="text-[11px] text-ink-muted">{option.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleVerify} noValidate className="space-y-4">
          {activeChannelUnavailable && (
            <AuthAlert tone="warning" title={`${activeChannelStatus.label} OTP is unavailable`}>
              {activeChannelStatus.reason}
            </AuthAlert>
          )}
          {warning && !activeChannelUnavailable && (
            <AuthAlert tone="warning" title="Verification code not delivered yet">
              {warning}
            </AuthAlert>
          )}
          {success && <AuthAlert tone="success">{success}</AuthAlert>}
          {error && <AuthAlert tone="error">{error}</AuthAlert>}

          {/* Registered Account Email */}
          <AuthInput
            id="verify-email"
            name="email"
            type="email"
            label="Registered Email Address"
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

          {/* Mobile Number Field for SMS / WhatsApp */}
          {(channel === 'sms' || channel === 'whatsapp') && (
            <div>
              <AuthInput
                id="verify-mobile"
                name="mobile"
                type="tel"
                label={channel === 'whatsapp' ? 'WhatsApp Mobile Number' : 'Mobile Number (SMS)'}
                placeholder="+91 98765 43210"
                autoComplete="tel"
                icon={Phone}
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value);
                  if (error) setError('');
                }}
                required
              />
              <p className="mt-1 text-[11px] text-ink-muted">
                Include your country code (10-digit Indian numbers default to +91).
              </p>
            </div>
          )}

          {/* Send / Resend OTP Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas px-4 py-3">
            <span className="text-xs text-ink-secondary">
              Send via{' '}
              <strong className="text-forest-900">
                {CHANNEL_OPTIONS.find((o) => o.key === channel)?.label}
              </strong>
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={sending || cooldown > 0 || activeChannelUnavailable}
              onClick={handleSendOtp}
            >
              {sending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending...
                </>
              ) : cooldown > 0 ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Resend in {cooldown}s
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Send OTP Code
                </>
              )}
            </Button>
          </div>

          {/* 6-digit OTP Entry */}
          <div className="pt-1">
            <label className="mb-2 block text-sm font-medium text-forest-900">
              2. Enter 6-Digit Verification Code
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
                Verify &amp; Continue
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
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
