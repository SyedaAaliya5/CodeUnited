import {
  Check,
  Copy,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthAlert, AuthInput, PasswordInput } from '../../components/auth/index.js';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { formatShortDate } from '../../data/dashboardContent.js';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardLayout } from '../../layouts/index.js';
import { securityService } from '../../services/securityService.js';

export function SecuritySettingsPage() {
  const { user, logout, refreshSession } = useAuth();
  const navigate = useNavigate();
  const isDemo = Boolean(user?.isDemo);

  const [twoFactor, setTwoFactor] = useState({ enabled: false, enabledAt: null, recoveryCodesRemaining: 0 });
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // 2FA setup state
  const [setupPassword, setSetupPassword] = useState('');
  const [setupData, setSetupData] = useState(null); // { qrCodeDataUrl, manualEntryKey }
  const [setupCode, setSetupCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Disable / regenerate state
  const [disableForm, setDisableForm] = useState({ currentPassword: '', code: '' });
  const [regenPassword, setRegenPassword] = useState('');

  // Change password state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busyAction, setBusyAction] = useState('');

  const loadSecurityData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const sessionRes = await securityService.listSessions();
      setSessions(sessionRes.data?.sessions || []);
      if (!isDemo) {
        const tfRes = await securityService.getTwoFactorStatus();
        setTwoFactor(tfRes.data || { enabled: false, enabledAt: null, recoveryCodesRemaining: 0 });
      }
    } catch (err) {
      setError(err.message || 'Could not load security settings.');
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadSecurityData();
  }, [loadSecurityData]);

  const handleStartSetup = async (e) => {
    e.preventDefault();
    setBusyAction('setup');
    setError('');
    setFeedback('');
    try {
      const res = await securityService.setupTwoFactor(setupPassword);
      setSetupData(res.data);
      setSetupPassword('');
      setRecoveryCodes(null);
    } catch (err) {
      setError(err.message || 'Unable to start 2FA setup.');
    } finally {
      setBusyAction('');
    }
  };

  const handleVerifySetup = async (e) => {
    e.preventDefault();
    setBusyAction('verify');
    setError('');
    setFeedback('');
    try {
      const res = await securityService.verifyTwoFactorSetup(setupCode.trim());
      setRecoveryCodes(res.data?.recoveryCodes || []);
      setSetupData(null);
      setSetupCode('');
      setTwoFactor({
        enabled: true,
        enabledAt: res.data?.enabledAt,
        recoveryCodesRemaining: res.data?.recoveryCodesRemaining ?? 8,
      });
      setFeedback('Two-factor authentication is now enabled. Store your recovery codes somewhere safe.');
      refreshSession();
    } catch (err) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setBusyAction('disable');
    setError('');
    setFeedback('');
    try {
      await securityService.disableTwoFactor(disableForm);
      setTwoFactor({ enabled: false, enabledAt: null, recoveryCodesRemaining: 0 });
      setDisableForm({ currentPassword: '', code: '' });
      setRecoveryCodes(null);
      setFeedback('Two-factor authentication has been disabled.');
      refreshSession();
    } catch (err) {
      setError(err.message || 'Could not disable 2FA.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRegenerateCodes = async (e) => {
    e.preventDefault();
    setBusyAction('regen');
    setError('');
    setFeedback('');
    try {
      const res = await securityService.regenerateRecoveryCodes(regenPassword);
      setRecoveryCodes(res.data?.recoveryCodes || []);
      setTwoFactor((prev) => ({
        ...prev,
        recoveryCodesRemaining: res.data?.recoveryCodesRemaining ?? 8,
      }));
      setRegenPassword('');
      setCopiedCodes(false);
      setFeedback('Generated 8 new recovery codes. Old codes no longer work.');
    } catch (err) {
      setError(err.message || 'Could not regenerate recovery codes.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRevokeAll = async () => {
    setBusyAction('revoke');
    setError('');
    try {
      await securityService.revokeAllSessions();
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to revoke active sessions.');
      setBusyAction('');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setBusyAction('password');
    setError('');
    setFeedback('');
    try {
      await securityService.changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await logout();
      navigate('/login', { replace: true, state: { resetSuccess: true } });
    } catch (err) {
      setError(err.message || 'Unable to update password.');
      setBusyAction('');
    }
  };

  const handleCopyCodes = async () => {
    if (!recoveryCodes?.length) return;
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setCopiedCodes(true);
      window.setTimeout(() => setCopiedCodes(false), 2000);
    } catch {
      // Clipboard optional
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
            Security &amp; Two-Factor Authentication
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Protect your BriefReady AI account with authenticator-app 2FA, recovery codes, and session control.
          </p>
        </div>

        {error && <AuthAlert tone="error">{error}</AuthAlert>}
        {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

        {isDemo && (
          <AuthAlert tone="info" title="Demo Mode Notice">
            Two-factor authentication, password changes, and multi-device session revocation require a
            registered BriefReady AI account. Your isolated demo session expires automatically after 2 hours.
          </AuthAlert>
        )}

        {loading ? (
          <Card className="flex items-center justify-center p-12">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* 2FA Card */}
            <Card className="p-6 space-y-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-tint text-emerald-brand">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-forest-900">
                      Authenticator App (TOTP 2FA)
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Works with Google Authenticator, Authy, 1Password, and Microsoft Authenticator.
                    </p>
                  </div>
                </div>
                <StatusBadge tone={twoFactor.enabled ? 'emerald' : 'neutral'}>
                  {twoFactor.enabled ? 'Enabled' : 'Not Enabled'}
                </StatusBadge>
              </div>

              {recoveryCodes && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                      Save Your Recovery Codes Now (Shown Once)
                    </p>
                    <Button type="button" variant="secondary" size="sm" onClick={handleCopyCodes}>
                      {copiedCodes ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedCodes ? 'Copied' : 'Copy All'}
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {recoveryCodes.map((code) => (
                      <code
                        key={code}
                        className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-center font-mono text-xs font-semibold text-forest-900"
                      >
                        {code}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {!isDemo && !twoFactor.enabled && !setupData && (
                <form onSubmit={handleStartSetup} className="max-w-md space-y-3">
                  <PasswordInput
                    id="setup-2fa-password"
                    label="Confirm your current password to begin setup"
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    required
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={busyAction === 'setup'}>
                    {busyAction === 'setup' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Enable Two-Factor Authentication
                  </Button>
                </form>
              )}

              {!isDemo && setupData && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="flex flex-col items-center rounded-xl border border-border-subtle bg-canvas p-5 text-center">
                    <img
                      src={setupData.qrCodeDataUrl}
                      alt="TOTP QR code for authenticator app"
                      className="h-48 w-48 rounded-lg border border-border-subtle bg-white p-2"
                    />
                    <p className="mt-3 text-xs text-ink-secondary">
                      Can&rsquo;t scan? Enter this setup key manually:
                    </p>
                    <code className="mt-1.5 break-all rounded-md border border-border-subtle bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-forest-900">
                      {setupData.manualEntryKey}
                    </code>
                  </div>

                  <form onSubmit={handleVerifySetup} className="flex flex-col justify-center space-y-4">
                    <AuthInput
                      id="verify-setup-code"
                      label="Enter 6-digit code from your authenticator app"
                      placeholder="000000"
                      icon={KeyRound}
                      value={setupCode}
                      onChange={(e) => setSetupCode(e.target.value)}
                      required
                    />
                    <div className="flex gap-2">
                      <Button type="submit" variant="primary" size="sm" disabled={busyAction === 'verify'}>
                        {busyAction === 'verify' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Verify &amp; Activate
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSetupData(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {!isDemo && twoFactor.enabled && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <form onSubmit={handleRegenerateCodes} className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-3">
                    <p className="text-sm font-semibold text-forest-900">Recovery Codes</p>
                    <p className="text-xs text-ink-secondary">
                      <strong>{twoFactor.recoveryCodesRemaining}</strong> unused recovery codes remaining.
                    </p>
                    <PasswordInput
                      id="regen-2fa-password"
                      label="Current password to regenerate"
                      value={regenPassword}
                      onChange={(e) => setRegenPassword(e.target.value)}
                      required
                    />
                    <Button type="submit" variant="secondary" size="sm" disabled={busyAction === 'regen'}>
                      {busyAction === 'regen' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Regenerate Recovery Codes
                    </Button>
                  </form>

                  <form onSubmit={handleDisable2FA} className="rounded-xl border border-red-200 bg-red-50/50 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-red-900">
                      <ShieldOff className="h-4 w-4" />
                      <p className="text-sm font-semibold">Disable 2FA</p>
                    </div>
                    <PasswordInput
                      id="disable-2fa-password"
                      label="Current password"
                      value={disableForm.currentPassword}
                      onChange={(e) =>
                        setDisableForm((p) => ({ ...p, currentPassword: e.target.value }))
                      }
                      required
                    />
                    <AuthInput
                      id="disable-2fa-code"
                      label="6-digit app code or recovery code"
                      icon={KeyRound}
                      value={disableForm.code}
                      onChange={(e) => setDisableForm((p) => ({ ...p, code: e.target.value }))}
                      required
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      disabled={busyAction === 'disable'}
                      className="border-red-300 text-red-800 hover:bg-red-100"
                    >
                      {busyAction === 'disable' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Disable Two-Factor Auth
                    </Button>
                  </form>
                </div>
              )}
            </Card>

            {/* Active Sessions */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <div className="flex items-center gap-2.5">
                  <Laptop className="h-4.5 w-4.5 text-forest-800" />
                  <h2 className="font-display text-base font-semibold text-forest-900">
                    Active Sessions
                  </h2>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busyAction === 'revoke'}
                  onClick={handleRevokeAll}
                  className="border-red-200 text-red-800 hover:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log Out All
                </Button>
              </div>
              <div className="space-y-2.5">
                {sessions.length === 0 ? (
                  <p className="text-xs text-ink-muted">No tracked active sessions.</p>
                ) : (
                  sessions.map((s) => (
                    <div
                      key={s.jti}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-forest-900">
                          {s.ip} {s.current && <span className="text-emerald-hover">(Current)</span>}
                        </p>
                        <p className="truncate text-[11px] text-ink-muted">{s.userAgent}</p>
                      </div>
                      <span className="text-[11px] text-ink-muted">
                        {formatShortDate(s.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Change Password */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-border-subtle pb-3">
                <Lock className="h-4.5 w-4.5 text-forest-800" />
                <h2 className="font-display text-base font-semibold text-forest-900">
                  Change Password
                </h2>
              </div>
              {isDemo ? (
                <p className="text-xs text-ink-muted">
                  Password management is disabled in Demo Mode.
                </p>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-3">
                  <PasswordInput
                    id="sec-current-pw"
                    label="Current Password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                    required
                  />
                  <PasswordInput
                    id="sec-new-pw"
                    label="New Strong Password"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                    required
                  />
                  <PasswordInput
                    id="sec-confirm-pw"
                    label="Confirm New Password"
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    required
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={busyAction === 'password'}>
                    {busyAction === 'password' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Update Password &amp; Sign Out Devices
                  </Button>
                </form>
              )}
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
