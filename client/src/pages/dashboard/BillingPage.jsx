import { CreditCard, Download, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthAlert } from '../../components/auth/index.js';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { formatShortDate } from '../../data/dashboardContent.js';
import { DashboardLayout } from '../../layouts/index.js';
import { billingService } from '../../services/billingService.js';
import { formatInr } from '../../utils/formatInr.js';

function downloadReceiptHtml(receipt) {
  const esc = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const html = `<!doctype html><html><head><meta charset="utf-8"/><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';"/><title>Receipt ${esc(receipt.receiptNumber)}</title><style>body{font-family:sans-serif;padding:32px;color:#171c19}h1{color:#0b2e22;margin:0 0 6px}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{padding:10px;border-bottom:1px solid #e5e2d9;text-align:left}</style></head><body><h1>BriefReady AI — Payment Receipt</h1><p>Receipt #${esc(receipt.receiptNumber)} &middot; Mode: ${esc(receipt.mode?.toUpperCase())}</p><table><tr><th>Customer</th><td>${esc(receipt.customerName)} (${esc(receipt.customerEmail)})</td></tr><tr><th>Plan</th><td>${esc(receipt.plan?.toUpperCase())} (${esc(receipt.billingCycle)})</td></tr><tr><th>Amount</th><td><strong>${esc(formatInr(receipt.amountInr))}</strong></td></tr><tr><th>Status</th><td>${esc(receipt.status?.toUpperCase())}</td></tr><tr><th>Order ID</th><td>${esc(receipt.razorpayOrderId)}</td></tr><tr><th>Payment ID</th><td>${esc(receipt.razorpayPaymentId || '—')}</td></tr><tr><th>Date</th><td>${esc(new Date(receipt.paidAt).toLocaleString())}</td></tr></table><script>window.onload=()=>window.print()</script></body></html>`;
  const win = window.open('', '_blank', 'width=760,height=640');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

export function BillingPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await billingService.getMyBilling();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Could not load subscription details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const handleCancel = async () => {
    setBusy('cancel');
    setError('');
    setFeedback('');
    try {
      const res = await billingService.cancelSubscription();
      setFeedback(res.message);
      loadBilling();
    } catch (err) {
      setError(err.message || 'Could not cancel subscription.');
    } finally {
      setBusy('');
    }
  };

  const handleDowngrade = async () => {
    setBusy('downgrade');
    setError('');
    setFeedback('');
    try {
      const res = await billingService.downgradeToFree();
      setFeedback(res.message);
      loadBilling();
    } catch (err) {
      setError(err.message || 'Could not downgrade subscription.');
    } finally {
      setBusy('');
    }
  };

  const handleDownloadReceipt = async (txId) => {
    setBusy(txId);
    setError('');
    try {
      const res = await billingService.getReceipt(txId);
      if (res.data?.receipt) {
        downloadReceiptHtml(res.data.receipt);
      }
    } catch (err) {
      setError(err.message || 'Could not load payment receipt.');
    } finally {
      setBusy('');
    }
  };

  const sub = data?.subscription;
  const pct =
    sub?.analysesLimit && sub.analysesLimit > 0
      ? Math.min(100, Math.round((sub.analysesUsed / sub.analysesLimit) * 100))
      : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
              Subscription &amp; Billing
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Track your plan, monthly AI analysis limits, renewal dates, and payment receipts.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={loadBilling} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button to="/pricing" variant="primary" size="sm">
              <Sparkles className="h-3.5 w-3.5" />
              View All Plans
            </Button>
          </div>
        </div>

        {error && <AuthAlert tone="error">{error}</AuthAlert>}
        {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

        {loading && !data ? (
          <Card className="flex items-center justify-center p-12">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
          </Card>
        ) : data?.isDemo ? (
          <AuthAlert tone="info" title="Demo Sandbox Mode">
            Demo users cannot make real purchases or modify subscription records. Register a
            BriefReady AI account to manage plans and Razorpay billing.
          </AuthAlert>
        ) : sub ? (
          <>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="h-5 w-5 text-emerald-brand" />
                    <h2 className="font-display text-base font-semibold text-forest-900">
                      Current Plan: {sub.planName}
                    </h2>
                  </div>
                  <StatusBadge
                    tone={
                      sub.status === 'active'
                        ? 'emerald'
                        : sub.status === 'canceled'
                          ? 'amber'
                          : 'red'
                    }
                  >
                    {sub.status}
                  </StatusBadge>
                </div>

                <div className="space-y-1 text-xs text-ink-secondary">
                  <p>
                    Billing cycle: <strong className="capitalize">{sub.billingCycle}</strong>
                  </p>
                  <p>
                    Renewal / Period End:{' '}
                    <strong>{sub.currentPeriodEnd ? formatShortDate(sub.currentPeriodEnd) : 'No expiry (Free)'}</strong>
                  </p>
                  {sub.cancelAtPeriodEnd && (
                    <p className="text-amber-800 font-medium">
                      Cancellation scheduled at the end of your current period.
                    </p>
                  )}
                </div>

                {sub.planKey !== 'free' && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {!sub.cancelAtPeriodEnd && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busy === 'cancel'}
                        onClick={handleCancel}
                      >
                        Cancel Subscription
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy === 'downgrade'}
                      onClick={handleDowngrade}
                    >
                      Downgrade to Free
                    </Button>
                  </div>
                )}
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="font-display text-base font-semibold text-forest-900">
                  Monthly AI Analysis Usage
                </h2>
                <div className="flex items-baseline justify-between">
                  <p className="font-display text-3xl font-bold tabular-nums text-forest-900">
                    {sub.analysesUsed}
                    <span className="ml-1 text-sm font-normal text-ink-muted">
                      / {sub.analysesLimit === null ? 'Custom' : sub.analysesLimit}
                    </span>
                  </p>
                  <p className="text-xs font-medium text-emerald-hover">
                    {sub.analysesRemaining === null
                      ? 'Unlimited'
                      : `${sub.analysesRemaining} remaining`}
                  </p>
                </div>
                {sub.analysesLimit !== null && (
                  <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full ${pct >= 90 ? 'bg-red-500' : 'bg-emerald-brand'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
                <p className="text-xs text-ink-muted">
                  Usage resets automatically at the start of each calendar billing month.
                </p>
              </Card>
            </div>

            <Card className="overflow-hidden">
              <div className="border-b border-border-subtle px-5 py-3.5">
                <h2 className="font-display text-sm font-semibold text-forest-900">
                  Billing History &amp; Receipts
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-canvas text-[10px] uppercase text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">Receipt</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Download</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {(data?.transactions || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-ink-muted">
                          No transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      data.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="px-4 py-3 font-mono text-[11px]">{tx.receiptNumber}</td>
                          <td className="px-4 py-3 capitalize font-medium">
                            {tx.plan} ({tx.billingCycle})
                          </td>
                          <td className="px-4 py-3 font-semibold">{formatInr(tx.amountInr)}</td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              tone={
                                tx.status === 'captured'
                                  ? 'emerald'
                                  : tx.status === 'failed'
                                    ? 'red'
                                    : 'amber'
                              }
                            >
                              {tx.status}
                            </StatusBadge>
                          </td>
                          <td className="px-4 py-3 text-ink-muted">
                            {formatShortDate(tx.paidAt || tx.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busy === tx.id}
                              onClick={() => handleDownloadReceipt(tx.id)}
                            >
                              <Download className="h-3.5 w-3.5" />
                              Receipt
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
