import {
  Activity,
  FolderKanban,
  IndianRupee,
  Loader2,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthAlert } from '../../components/auth/index.js';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { formatShortDate } from '../../data/dashboardContent.js';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardLayout } from '../../layouts/index.js';
import { adminService } from '../../services/adminService.js';
import { formatInr } from '../../utils/formatInr.js';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'business', label: 'Business Analytics', icon: IndianRupee },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'audit', label: 'Security Logs', icon: ShieldAlert },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function KpiCard({ icon, label, value, tone = 'neutral' }) {
  const Icon = icon;
  const tones = {
    emerald: 'bg-emerald-tint text-emerald-brand border-emerald-border',
    red: 'bg-red-50 text-red-700 border-red-200',
    neutral: 'bg-surface-ivory text-forest-800 border-border-subtle',
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums text-forest-900">{value}</p>
    </Card>
  );
}

export function AdminDashboardPage() {
  const { user: currentAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [overview, setOverview] = useState(null);
  const [business, setBusiness] = useState(null);
  const [users, setUsers] = useState([]);
  const [userFilters, setUserFilters] = useState({ q: '', role: '', status: '' });
  const [logs, setLogs] = useState([]);
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [settings, setSettings] = useState(null);
  const [busyId, setBusyId] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, bizRes, uRes, lRes, sRes] = await Promise.all([
        adminService.getOverview(),
        adminService.getBusinessAnalytics(),
        adminService.listUsers({
          ...(userFilters.q ? { q: userFilters.q } : {}),
          ...(userFilters.role ? { role: userFilters.role } : {}),
          ...(userFilters.status ? { status: userFilters.status } : {}),
        }),
        adminService.listAuditLogs({ suspicious: suspiciousOnly ? 'true' : undefined }),
        adminService.getSettings(),
      ]);
      setOverview(ovRes.data);
      setBusiness(bizRes.data);
      setUsers(uRes.data?.users || []);
      setLogs(lRes.data?.logs || []);
      setSettings(sRes.data?.settings || null);
    } catch (err) {
      setError(err.message || 'Unable to load administrator dashboard.');
    } finally {
      setLoading(false);
    }
  }, [suspiciousOnly, userFilters.q, userFilters.role, userFilters.status]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStatusToggle = async (targetUser) => {
    const nextStatus = targetUser.accountStatus === 'suspended' ? 'active' : 'suspended';
    setBusyId(targetUser.id);
    setError('');
    setFeedback('');
    try {
      await adminService.updateUserStatus(targetUser.id, { accountStatus: nextStatus });
      setFeedback(`${targetUser.email} updated to ${nextStatus}.`);
      loadAll();
    } catch (err) {
      setError(err.message || 'Could not update account status.');
    } finally {
      setBusyId('');
    }
  };

  const handleRoleChange = async (targetUser, role) => {
    setBusyId(targetUser.id);
    setError('');
    setFeedback('');
    try {
      await adminService.updateUserRole(targetUser.id, { role });
      setFeedback(`${targetUser.email} role updated to ${role}.`);
      loadAll();
    } catch (err) {
      setError(err.message || 'Could not update role.');
    } finally {
      setBusyId('');
    }
  };

  const handlePlanChange = async (targetUser, plan) => {
    setBusyId(targetUser.id);
    setError('');
    setFeedback('');
    try {
      await adminService.updateUserPlan(targetUser.id, { plan });
      setFeedback(`${targetUser.email} plan updated to ${plan}.`);
      loadAll();
    } catch (err) {
      setError(err.message || 'Could not update plan.');
    } finally {
      setBusyId('');
    }
  };

  const handleReset2FA = async (targetUser) => {
    setBusyId(targetUser.id);
    setError('');
    setFeedback('');
    try {
      await adminService.resetUserTwoFactor(targetUser.id);
      setFeedback(`2FA reset for ${targetUser.email}.`);
      loadAll();
    } catch (err) {
      setError(err.message || 'Could not reset 2FA.');
    } finally {
      setBusyId('');
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setBusyId('settings');
    setError('');
    setFeedback('');
    try {
      await adminService.updateSettings({
        maintenanceMode: Boolean(settings.maintenanceMode),
        allowNewRegistrations: Boolean(settings.allowNewRegistrations),
        demoModeEnabled: Boolean(settings.demoModeEnabled),
        requireTwoFactorForAdmins: Boolean(settings.requireTwoFactorForAdmins),
      });
      setFeedback('Platform settings saved.');
    } catch (err) {
      setError(err.message || 'Could not save settings.');
    } finally {
      setBusyId('');
    }
  };

  const m = overview?.metrics || {};
  const maxBar = Math.max(
    1,
    ...(overview?.monthlyUsage || []).map((b) => Math.max(b.users || 0, b.projects || 0))
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                Admin RBAC
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
              Administrator Dashboard
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Monitor platform usage, manage accounts &amp; subscriptions, and audit security activity.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={loadAll} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-border-subtle pb-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-forest-900 text-white'
                    : 'text-ink-secondary hover:bg-surface hover:text-forest-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {error && <AuthAlert tone="error">{error}</AuthAlert>}
        {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

        {loading && !overview ? (
          <Card className="flex items-center justify-center p-14">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
          </Card>
        ) : (
          <>
            {activeTab === 'overview' && overview && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
                  <KpiCard icon={Users} label="Registered Users" value={m.totalUsers ?? 0} />
                  <KpiCard icon={UserCheck} label="Active Users" value={m.activeUsers ?? 0} tone="emerald" />
                  <KpiCard icon={Activity} label="Demo Sessions" value={m.demoSessions ?? 0} />
                  <KpiCard icon={FolderKanban} label="Total Projects" value={m.totalProjects ?? 0} />
                  <KpiCard icon={Sparkles} label="AI Analyses" value={m.totalAnalyses ?? 0} tone="emerald" />
                  <KpiCard
                    icon={ShieldAlert}
                    label="Suspicious (7d)"
                    value={m.suspiciousEvents7d ?? 0}
                    tone={(m.suspiciousEvents7d ?? 0) > 0 ? 'red' : 'emerald'}
                  />
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  {/* Monthly usage bar chart */}
                  <Card className="p-6 lg:col-span-2">
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      Monthly Platform Usage (Last 6 Months)
                    </h2>
                    <div className="mt-5 flex h-44 items-end gap-4">
                      {(overview.monthlyUsage || []).map((b) => (
                        <div key={b.key} className="flex flex-1 flex-col items-center gap-2">
                          <div className="flex h-36 w-full items-end justify-center gap-1.5">
                            <div
                              title={`${b.users} users`}
                              style={{ height: `${Math.max(4, Math.round((b.users / maxBar) * 100))}%` }}
                              className="w-3.5 rounded-t bg-forest-900"
                            />
                            <div
                              title={`${b.projects} projects`}
                              style={{ height: `${Math.max(4, Math.round((b.projects / maxBar) * 100))}%` }}
                              className="w-3.5 rounded-t bg-emerald-brand"
                            />
                          </div>
                          <span className="text-[11px] font-medium text-ink-muted">{b.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-4 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-forest-900" /> Users
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-emerald-brand" /> Projects
                      </span>
                    </div>
                  </Card>

                  {/* Subscriptions breakdown */}
                  <Card className="p-6">
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      Subscription Plans
                    </h2>
                    <div className="mt-4 space-y-3">
                      {['free', 'pro', 'agency', 'enterprise'].map((plan) => {
                        const count = overview.subscriptions?.[plan] ?? 0;
                        const pct = m.totalUsers ? Math.round((count / m.totalUsers) * 100) : 0;
                        return (
                          <div key={plan}>
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold capitalize text-forest-900">{plan}</span>
                              <span className="tabular-nums text-ink-muted">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted">
                              <div
                                className="h-full rounded-full bg-emerald-brand"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                </div>

                {/* Recent registrations */}
                <Card className="overflow-hidden">
                  <div className="border-b border-border-subtle px-5 py-3.5">
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      Recent Registrations
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-canvas text-[10px] uppercase text-ink-muted">
                        <tr>
                          <th className="px-5 py-3">Name</th>
                          <th className="px-5 py-3">Email</th>
                          <th className="px-5 py-3">Role</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {(overview.recentUsers || []).map((u) => (
                          <tr key={u.id}>
                            <td className="px-5 py-3 font-medium text-forest-900">{u.name}</td>
                            <td className="px-5 py-3 text-ink-secondary">{u.email}</td>
                            <td className="px-5 py-3 uppercase font-semibold">{u.role}</td>
                            <td className="px-5 py-3">
                              <StatusBadge
                                tone={
                                  u.accountStatus === 'active'
                                    ? 'emerald'
                                    : u.accountStatus === 'suspended'
                                      ? 'red'
                                      : 'amber'
                                }
                              >
                                {u.accountStatus}
                              </StatusBadge>
                            </td>
                            <td className="px-5 py-3 text-ink-muted">{formatShortDate(u.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}

            {activeTab === 'business' && business && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <KpiCard icon={IndianRupee} label="MRR (Verified)" value={formatInr(business.mrrInr)} tone="emerald" />
                  <KpiCard icon={IndianRupee} label="ARR (Normalized)" value={formatInr(business.arrInr)} tone="emerald" />
                  <KpiCard icon={Activity} label="Conversion Rate" value={`${business.conversionRate}%`} />
                  <KpiCard icon={ShieldAlert} label="Cancellations" value={business.cancellations} tone={business.cancellations > 0 ? 'red' : 'neutral'} />
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <Card className="p-6">
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      Customers by Plan
                    </h2>
                    <div className="mt-4 space-y-2.5 text-xs">
                      {['free', 'pro', 'agency', 'enterprise'].map((plan) => (
                        <div key={plan} className="flex justify-between border-b border-border-subtle pb-2">
                          <span className="capitalize font-medium text-forest-900">{plan}</span>
                          <span className="font-bold tabular-nums">{business.planDistribution?.[plan] ?? 0}</span>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-6">
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      Razorpay Payment Stats
                    </h2>
                    <div className="mt-4 space-y-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Captured Payments</span>
                        <span className="font-bold text-emerald-hover">{business.payments?.capturedCount ?? 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Captured Revenue</span>
                        <span className="font-bold text-forest-900">{formatInr(business.payments?.capturedRevenueInr ?? 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Failed Payments</span>
                        <span className="font-bold text-red-700">{business.payments?.failedCount ?? 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Pending Orders</span>
                        <span className="font-bold">{business.payments?.pendingCount ?? 0}</span>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-6">
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      Most Used Features
                    </h2>
                    <div className="mt-4 space-y-2.5 text-xs">
                      {(business.featureUsage || []).map((f) => (
                        <div key={f.key} className="flex justify-between">
                          <span className="text-ink-secondary">{f.label}</span>
                          <span className="font-bold tabular-nums">{f.count}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="space-y-4">
                <Card className="flex flex-wrap items-center gap-3 p-4">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="search"
                      placeholder="Search by name or email..."
                      value={userFilters.q}
                      onChange={(e) => setUserFilters((p) => ({ ...p, q: e.target.value }))}
                      className="w-full rounded-lg border border-border-strong bg-canvas py-2 pr-3 pl-8 text-xs focus:border-emerald-brand focus:outline-none"
                    />
                  </div>
                  <select
                    value={userFilters.role}
                    onChange={(e) => setUserFilters((p) => ({ ...p, role: e.target.value }))}
                    className="rounded-lg border border-border-strong bg-canvas px-3 py-2 text-xs"
                  >
                    <option value="">All roles</option>
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                  <select
                    value={userFilters.status}
                    onChange={(e) => setUserFilters((p) => ({ ...p, status: e.target.value }))}
                    className="rounded-lg border border-border-strong bg-canvas px-3 py-2 text-xs"
                  >
                    <option value="">All statuses</option>
                    <option value="active">Active</option>
                    <option value="pending_verification">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </Card>

                <Card className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-canvas text-[10px] uppercase text-ink-muted">
                        <tr>
                          <th className="px-4 py-3">User</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-4 py-3">Plan</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">2FA</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {users.map((u) => {
                          const isSelf = u.id === currentAdmin?.id;
                          const isBusy = busyId === u.id;
                          return (
                            <tr key={u.id}>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-forest-900">{u.name}</p>
                                <p className="text-[11px] text-ink-muted">{u.email}</p>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  disabled={isSelf || isBusy}
                                  value={u.role}
                                  onChange={(e) => handleRoleChange(u, e.target.value)}
                                  className="rounded border border-border-subtle bg-canvas px-2 py-1 text-xs"
                                >
                                  <option value="user">user</option>
                                  <option value="admin">admin</option>
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  disabled={isBusy}
                                  value={u.subscription?.plan || 'free'}
                                  onChange={(e) => handlePlanChange(u, e.target.value)}
                                  className="rounded border border-border-subtle bg-canvas px-2 py-1 text-xs"
                                >
                                  <option value="free">free</option>
                                  <option value="pro">pro</option>
                                  <option value="agency">agency</option>
                                  <option value="enterprise">enterprise</option>
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  tone={
                                    u.accountStatus === 'active'
                                      ? 'emerald'
                                      : u.accountStatus === 'suspended'
                                        ? 'red'
                                        : 'amber'
                                  }
                                >
                                  {u.accountStatus}
                                </StatusBadge>
                              </td>
                              <td className="px-4 py-3">
                                {u.twoFactor?.enabled ? (
                                  <ShieldCheck className="h-4 w-4 text-emerald-brand" />
                                ) : (
                                  <span className="text-ink-muted">Off</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  {!isSelf && (
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      disabled={isBusy}
                                      onClick={() => handleStatusToggle(u)}
                                    >
                                      {u.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
                                    </Button>
                                  )}
                                  {u.twoFactor?.enabled && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      disabled={isBusy}
                                      onClick={() => handleReset2FA(u)}
                                    >
                                      Reset 2FA
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}

            {activeTab === 'audit' && (
              <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-5 py-3.5">
                  <h2 className="font-display text-sm font-semibold text-forest-900">
                    Security &amp; System Audit Logs
                  </h2>
                  <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={suspiciousOnly}
                      onChange={(e) => setSuspiciousOnly(e.target.checked)}
                      className="accent-red-600"
                    />
                    Suspicious events only
                  </label>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-canvas text-[10px] uppercase text-ink-muted">
                      <tr>
                        <th className="px-4 py-3">Event</th>
                        <th className="px-4 py-3">Actor</th>
                        <th className="px-4 py-3">Summary</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">When</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {logs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                            No matching audit log events.
                          </td>
                        </tr>
                      ) : (
                        logs.map((l) => (
                          <tr key={l.id} className={l.suspicious ? 'bg-red-50/40' : ''}>
                            <td className="px-4 py-3 font-mono text-[11px] text-forest-900">
                              {l.eventType}
                            </td>
                            <td className="px-4 py-3 text-ink-secondary">
                              {l.actorEmail || l.actorRole}
                            </td>
                            <td className="px-4 py-3 text-ink">{l.summary}</td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={l.suspicious || l.status !== 'success' ? 'red' : 'emerald'}
                              >
                                {l.suspicious ? 'suspicious' : l.status}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3 text-ink-muted">
                              {formatShortDate(l.createdAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {activeTab === 'settings' && settings && (
              <Card className="p-6 space-y-5 max-w-2xl">
                <h2 className="font-display text-base font-semibold text-forest-900">
                  Platform Controls
                </h2>
                <div className="space-y-3">
                  {[
                    ['allowNewRegistrations', 'Allow new user registrations'],
                    ['demoModeEnabled', 'Enable Demo Account access'],
                    ['requireTwoFactorForAdmins', 'Require 2FA for administrator accounts'],
                    ['maintenanceMode', 'Maintenance mode (blocks normal access)'],
                  ].map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas px-4 py-3 text-sm text-forest-900 cursor-pointer"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(settings[key])}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="h-4 w-4 accent-emerald-600"
                      />
                    </label>
                  ))}
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={busyId === 'settings'}
                  onClick={handleSaveSettings}
                >
                  {busyId === 'settings' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Platform Settings
                </Button>
              </Card>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
