import { ArrowRight, Check, Loader2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthAlert } from '../components/auth/index.js';
import { Button, Card, SectionHeading } from '../components/common/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { LandingLayout } from '../layouts/index.js';
import { billingService } from '../services/billingService.js';
import { formatInr } from '../utils/formatInr.js';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PricingPage() {
  const { user, isAuthenticated, isDemo } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [gateway, setGateway] = useState(null);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [inquiry, setInquiry] = useState({
    name: user?.name || '',
    email: user?.email || '',
    company: '',
    teamSize: '10-25',
    message: '',
  });
  const [sendingInquiry, setSendingInquiry] = useState(false);

  useEffect(() => {
    billingService
      .getPlans()
      .then((res) => {
        setPlans(res.data?.plans || []);
        setGateway(res.data?.paymentGateway || null);
      })
      .catch((err) => setError(err.message || 'Could not load subscription plans.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectPlan = async (plan) => {
    setError('');
    setFeedback('');

    if (plan.key === 'enterprise') {
      document.getElementById('enterprise')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (!isAuthenticated) {
      navigate('/signup', { state: { selectedPlan: plan.key, billingCycle } });
      return;
    }

    if (isDemo) {
      setError('Demo accounts cannot make real purchases. Sign up for a regular account to subscribe.');
      return;
    }

    if (plan.key === 'free') {
      setBusyPlan('free');
      try {
        await billingService.downgradeToFree();
        setFeedback('Your account is now on the Free plan.');
      } catch (err) {
        setError(err.message || 'Could not switch to Free plan.');
      } finally {
        setBusyPlan('');
      }
      return;
    }

    setBusyPlan(plan.key);
    try {
      const orderRes = await billingService.createOrder({
        plan: plan.key,
        billingCycle,
      });
      const orderData = orderRes.data;

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk || !window.Razorpay) {
        setError('Unable to load Razorpay Checkout script. Please check your network and try again.');
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency,
        name: 'BriefReady AI',
        description: `${orderData.plan.name} Plan (${billingCycle}) — ${orderData.mode.toUpperCase()} MODE`,
        order_id: orderData.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: { color: '#059669' },
        handler: async (resp) => {
          try {
            const verifyRes = await billingService.verifyPayment({
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            setFeedback(verifyRes.message || 'Payment verified and subscription activated!');
          } catch (err) {
            setError(err.message || 'Payment verification failed on the server.');
          }
        },
        modal: {
          ondismiss: () => {
            billingService
              .reportFailure({
                razorpayOrderId: orderData.orderId,
                failureReason: 'Checkout dismissed by user.',
              })
              .catch(() => {});
          },
        },
      });

      rzp.on('payment.failed', (failResp) => {
        billingService
          .reportFailure({
            razorpayOrderId: orderData.orderId,
            failureReason: failResp?.error?.description || 'Payment failed.',
          })
          .catch(() => {});
        setError(failResp?.error?.description || 'Payment failed. Your subscription was not changed.');
      });

      rzp.open();
    } catch (err) {
      setError(err.message || 'Could not start payment checkout.');
    } finally {
      setBusyPlan('');
    }
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setSendingInquiry(true);
    setError('');
    setFeedback('');
    try {
      const res = await billingService.submitEnterpriseInquiry(inquiry);
      setFeedback(res.message || 'Enterprise inquiry received.');
      setInquiry({ name: '', email: '', company: '', teamSize: '10-25', message: '' });
    } catch (err) {
      setError(err.message || 'Could not submit inquiry.');
    } finally {
      setSendingInquiry(false);
    }
  };

  return (
    <LandingLayout>
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Subscription Plans"
            title="Plans that grow with your client pipeline"
            description="Transform unclear client requirements into clear, structured and development-ready project plans. Switch billing cycles or cancel anytime."
          />

          <div className="mt-8 flex flex-col items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-border-subtle bg-surface p-1">
              {['monthly', 'annual'].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setBillingCycle(option)}
                  className={`rounded-lg px-5 py-2 text-xs font-semibold capitalize cursor-pointer transition-colors ${
                    billingCycle === option
                      ? 'bg-forest-900 text-white'
                      : 'text-ink-secondary hover:text-forest-900'
                  }`}
                >
                  {option}
                  {option === 'annual' && (
                    <span className="ml-1.5 rounded bg-emerald-soft px-1.5 py-0.5 text-[10px] font-bold text-emerald-hover">
                      Save 20%
                    </span>
                  )}
                </button>
              ))}
            </div>

            {gateway && (
              <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-brand" />
                Razorpay ({gateway.mode.toUpperCase()} mode){' '}
                {gateway.configured
                  ? '— server-side signature verification active'
                  : '— awaiting RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in server/.env'}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-3">
            {error && <AuthAlert tone="error">{error}</AuthAlert>}
            {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}
          </div>

          {loading ? (
            <div className="mt-14 flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
              {plans.map((plan) => {
                const price =
                  billingCycle === 'annual' ? plan.priceInrAnnual : plan.priceInrMonthly;
                const isBusy = busyPlan === plan.key;
                return (
                  <Card
                    key={plan.key}
                    className={`flex h-full flex-col p-6 ${
                      plan.recommended
                        ? 'border-emerald-brand bg-forest-900 text-white shadow-xl'
                        : 'bg-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        className={`font-display text-lg font-semibold ${
                          plan.recommended ? 'text-white' : 'text-forest-900'
                        }`}
                      >
                        {plan.name}
                      </h2>
                      {plan.recommended && (
                        <span className="rounded-full bg-emerald-brand px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-1.5 text-xs ${
                        plan.recommended ? 'text-white/75' : 'text-ink-muted'
                      }`}
                    >
                      {plan.tagline}
                    </p>

                    <div className="mt-5">
                      {plan.customPricing ? (
                        <p className="font-display text-2xl font-bold">Custom Pricing</p>
                      ) : (
                        <p className="font-display text-3xl font-bold tabular-nums">
                          {formatInr(price)}
                          <span
                            className={`ml-1 text-xs font-normal ${
                              plan.recommended ? 'text-white/70' : 'text-ink-muted'
                            }`}
                          >
                            /{billingCycle === 'annual' ? 'year' : 'month'}
                          </span>
                        </p>
                      )}
                    </div>

                    <ul className="mt-6 flex-1 space-y-2.5 text-xs">
                      {(plan.features || []).map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              plan.recommended ? 'text-emerald-border' : 'text-emerald-brand'
                            }`}
                          />
                          <span className={plan.recommended ? 'text-white/85' : 'text-ink-secondary'}>
                            {f}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      variant={plan.recommended ? 'light' : 'primary'}
                      size="md"
                      disabled={isBusy}
                      onClick={() => handleSelectPlan(plan)}
                      className="mt-6 w-full"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          {plan.key === 'enterprise'
                            ? 'Contact Sales'
                            : plan.key === 'free'
                              ? 'Select Free'
                              : `Upgrade to ${plan.name}`}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Enterprise Inquiry Form */}
          <Card id="enterprise" className="mt-16 p-7 sm:p-9 bg-surface-ivory">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-hover">
                  Enterprise Plan
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-forest-900">
                  Custom pricing for larger organisations
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Get custom analysis limits, organisation-level access control, advanced admin
                  audit logs, and tailored API integrations.
                </p>
              </div>
              <form onSubmit={handleInquirySubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                <input
                  required
                  placeholder="Your name"
                  value={inquiry.name}
                  onChange={(e) => setInquiry((p) => ({ ...p, name: e.target.value }))}
                  className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Work email"
                  value={inquiry.email}
                  onChange={(e) => setInquiry((p) => ({ ...p, email: e.target.value }))}
                  className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Company / Agency name"
                  value={inquiry.company}
                  onChange={(e) => setInquiry((p) => ({ ...p, company: e.target.value }))}
                  className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
                />
                <input
                  placeholder="Team size (e.g. 15-50)"
                  value={inquiry.teamSize}
                  onChange={(e) => setInquiry((p) => ({ ...p, teamSize: e.target.value }))}
                  className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Tell us about your team's project analysis volume and requirements..."
                  value={inquiry.message}
                  onChange={(e) => setInquiry((p) => ({ ...p, message: e.target.value }))}
                  className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm sm:col-span-2"
                />
                <div className="sm:col-span-2">
                  <Button type="submit" variant="primary" size="md" disabled={sendingInquiry}>
                    {sendingInquiry && <Loader2 className="h-4 w-4 animate-spin" />}
                    Submit Enterprise Inquiry
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      </section>
    </LandingLayout>
  );
}
