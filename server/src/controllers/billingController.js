import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../config/env.js';
import { findPlanByKey, getEffectivePlans } from '../config/plans.js';
import { PlatformSetting } from '../models/PlatformSetting.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import {
  computeUsageSnapshot,
  loadSettingsSafe,
} from '../middleware/subscriptionMiddleware.js';
import { recordAuditEvent } from '../services/auditService.js';
import {
  createRazorpayOrder,
  getRazorpayPublicStatus,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/razorpayService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createOrderSchema = z.object({
  plan: z.enum(['pro', 'agency']),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
});

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().trim().min(5),
  razorpayPaymentId: z.string().trim().min(5),
  razorpaySignature: z.string().trim().min(10),
});

export const failurePaymentSchema = z.object({
  razorpayOrderId: z.string().trim().min(5),
  failureReason: z.string().trim().max(300).optional().default('Payment cancelled or declined.'),
});

export const enterpriseInquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  company: z.string().trim().min(2).max(120),
  teamSize: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().min(10).max(1500),
});

function buildReceiptNumber() {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BR-${stamp}-${rand}`;
}

function activateSubscription(user, { plan, billingCycle }) {
  const now = new Date();
  const durationDays = billingCycle === 'annual' ? 365 : 30;
  const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

  user.subscription = {
    plan,
    billingCycle,
    status: 'active',
    currentPeriodStart: now,
    currentPeriodEnd: periodEnd,
    canceledAt: null,
    cancelAtPeriodEnd: false,
    updatedAt: now,
  };
}

export const getPublicPlans = asyncHandler(async (_req, res) => {
  const settings = await loadSettingsSafe();
  const plans = getEffectivePlans(settings).filter((p) => p.active !== false);

  return sendSuccess(res, {
    message: 'Subscription plans loaded.',
    data: {
      plans,
      paymentGateway: getRazorpayPublicStatus(),
    },
  });
});

export const getMyBilling = asyncHandler(async (req, res) => {
  const settings = await loadSettingsSafe();
  const plans = getEffectivePlans(settings);

  if (req.auth.isDemo) {
    return sendSuccess(res, {
      message: 'Demo billing summary.',
      data: {
        isDemo: true,
        subscription: {
          planKey: 'demo',
          planName: 'Demo Sandbox',
          billingCycle: 'monthly',
          status: 'active',
          isExpired: false,
          cancelAtPeriodEnd: false,
          currentPeriodEnd: null,
          analysesUsed: req.demoSession?.projects?.length ?? 0,
          analysesLimit: null,
          analysesRemaining: null,
          featureFlags: plans.find((p) => p.key === 'pro')?.featureFlags || {},
        },
        transactions: [],
        paymentGateway: getRazorpayPublicStatus(),
      },
    });
  }

  const user = await User.findById(req.auth.userId);
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const snapshot = computeUsageSnapshot(user, settings);
  const transactions = await Transaction.find({ user: user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  return sendSuccess(res, {
    message: 'Billing details loaded.',
    data: {
      isDemo: false,
      subscription: snapshot,
      transactions: transactions.map((t) => t.toJSON()),
      paymentGateway: getRazorpayPublicStatus(),
    },
  });
});

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { plan: planKey, billingCycle } = req.body;
  const settings = await loadSettingsSafe();
  const plan = findPlanByKey(planKey, settings);

  if (!plan || plan.key === 'free' || plan.customPricing) {
    throw new ApiError(
      400,
      'Selected plan is not available for self-serve checkout.',
      null,
      'INVALID_CHECKOUT_PLAN'
    );
  }

  // Always compute price strictly on the backend (never trust frontend amounts)
  const amountInr =
    billingCycle === 'annual'
      ? Number(plan.priceInrAnnual || plan.priceInrMonthly * 10)
      : Number(plan.priceInrMonthly);
  const amountPaise = Math.round(amountInr * 100);
  const receiptNumber = buildReceiptNumber();

  const order = await createRazorpayOrder({
    amountPaise,
    currency: 'INR',
    receipt: receiptNumber,
    notes: {
      userId: req.auth.userId,
      plan: plan.key,
      billingCycle,
    },
  });

  const tx = await Transaction.create({
    user: req.auth.userId,
    plan: plan.key,
    billingCycle,
    amountInr,
    amountPaise,
    currency: 'INR',
    provider: 'razorpay',
    mode: env.razorpay.mode,
    razorpayOrderId: order.id,
    status: 'created',
    receiptNumber,
  });

  await recordAuditEvent({
    eventType: 'payment_order_created',
    actor: req.auth.userId,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    req,
    summary: `Created Razorpay ${env.razorpay.mode} order for ${plan.name} (${billingCycle}, ₹${amountInr}).`,
    metadata: { plan: plan.key, billingCycle, amountInr, mode: env.razorpay.mode },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Payment order created.',
    data: {
      orderId: order.id,
      amountPaise,
      amountInr,
      currency: 'INR',
      keyId: env.razorpay.keyId,
      mode: env.razorpay.mode,
      plan: { key: plan.key, name: plan.name, billingCycle },
      transactionId: tx._id.toString(),
      receiptNumber,
    },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const tx = await Transaction.findOne({
    razorpayOrderId,
    user: req.auth.userId,
  });
  if (!tx) {
    throw new ApiError(404, 'Payment order not found.', null, 'ORDER_NOT_FOUND');
  }

  // Idempotency guard — prevent duplicate processing
  if (tx.status === 'captured') {
    const user = await User.findById(req.auth.userId);
    const settings = await loadSettingsSafe();
    return sendSuccess(res, {
      message: 'Payment already verified and subscription active.',
      data: {
        transaction: tx.toJSON(),
        subscription: computeUsageSnapshot(user, settings),
      },
    });
  }

  const validSignature = verifyPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!validSignature) {
    tx.status = 'failed';
    tx.failureReason = 'Invalid payment signature.';
    await tx.save();

    await recordAuditEvent({
      eventType: 'payment_signature_invalid',
      actor: req.auth.userId,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      req,
      status: 'failure',
      suspicious: true,
      summary: `Invalid Razorpay signature for order ${razorpayOrderId}.`,
    });

    throw new ApiError(
      400,
      'Payment signature verification failed. Your subscription was not changed.',
      null,
      'PAYMENT_SIGNATURE_INVALID'
    );
  }

  tx.razorpayPaymentId = razorpayPaymentId;
  tx.signatureVerified = true;
  tx.status = 'captured';
  tx.paidAt = new Date();
  await tx.save();

  const user = await User.findById(req.auth.userId);
  activateSubscription(user, { plan: tx.plan, billingCycle: tx.billingCycle });
  await user.save();

  const settings = await loadSettingsSafe();

  await recordAuditEvent({
    eventType: 'payment_captured',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: `Verified payment ₹${tx.amountInr} for ${tx.plan} (${tx.billingCycle}).`,
    metadata: { plan: tx.plan, billingCycle: tx.billingCycle, amountInr: tx.amountInr, mode: tx.mode },
  });

  return sendSuccess(res, {
    message: `Payment verified! Your ${tx.plan.toUpperCase()} subscription is now active.`,
    data: {
      transaction: tx.toJSON(),
      subscription: computeUsageSnapshot(user, settings),
    },
  });
});

export const reportPaymentFailure = asyncHandler(async (req, res) => {
  const { razorpayOrderId, failureReason } = req.body;
  const tx = await Transaction.findOne({ razorpayOrderId, user: req.auth.userId });
  if (!tx) {
    throw new ApiError(404, 'Payment order not found.', null, 'ORDER_NOT_FOUND');
  }

  if (tx.status !== 'captured') {
    tx.status = 'failed';
    tx.failureReason = failureReason;
    await tx.save();

    await recordAuditEvent({
      eventType: 'payment_failed',
      actor: req.auth.userId,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      req,
      status: 'failure',
      summary: `Payment failed for order ${razorpayOrderId}: ${failureReason}`,
    });
  }

  return sendSuccess(res, {
    message: 'Payment failure recorded. No charges were applied to your subscription.',
    data: { transaction: tx.toJSON() },
  });
});

export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  if (!env.razorpay.webhookConfigured) {
    throw new ApiError(
      503,
      'Razorpay webhook secret is not configured.',
      null,
      'WEBHOOK_NOT_CONFIGURED'
    );
  }

  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody || '';

  if (!verifyWebhookSignature(rawBody, signature)) {
    await recordAuditEvent({
      eventType: 'webhook_signature_invalid',
      actorRole: 'system',
      req,
      status: 'blocked',
      suspicious: true,
      summary: 'Rejected Razorpay webhook with invalid HMAC signature.',
    });
    throw new ApiError(401, 'Invalid webhook signature.', null, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = req.body?.event;
  const eventId = req.headers['x-razorpay-event-id'] || null;
  const paymentEntity = req.body?.payload?.payment?.entity;

  if (paymentEntity?.order_id) {
    const tx = await Transaction.findOne({ razorpayOrderId: paymentEntity.order_id });
    if (tx && (!eventId || tx.webhookEventId !== eventId)) {
      if (event === 'payment.captured' && tx.status !== 'captured') {
        tx.status = 'captured';
        tx.razorpayPaymentId = paymentEntity.id || tx.razorpayPaymentId;
        tx.signatureVerified = true;
        tx.paidAt = new Date();
        tx.webhookEventId = eventId;
        await tx.save();

        const user = await User.findById(tx.user);
        if (user) {
          activateSubscription(user, { plan: tx.plan, billingCycle: tx.billingCycle });
          await user.save();
        }
      } else if (event === 'payment.failed' && tx.status !== 'captured') {
        tx.status = 'failed';
        tx.failureReason = paymentEntity.error_description || 'Payment failed via webhook.';
        tx.webhookEventId = eventId;
        await tx.save();
      }
    }
  }

  return sendSuccess(res, { message: 'Webhook processed.', data: { received: true } });
});

export const cancelSubscription = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  if (user.subscription?.plan === 'free') {
    throw new ApiError(400, 'You are already on the Free plan.', null, 'ALREADY_FREE_PLAN');
  }

  user.subscription.cancelAtPeriodEnd = true;
  user.subscription.canceledAt = new Date();
  user.subscription.status = 'canceled';
  user.subscription.updatedAt = new Date();
  await user.save();

  await recordAuditEvent({
    eventType: 'subscription_canceled',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: `User canceled ${user.subscription.plan} subscription.`,
  });

  const settings = await loadSettingsSafe();
  return sendSuccess(res, {
    message: 'Subscription cancellation scheduled. You retain access until the end of your current period.',
    data: { subscription: computeUsageSnapshot(user, settings) },
  });
});

export const downgradeToFree = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const prevPlan = user.subscription?.plan || 'free';
  user.subscription = {
    plan: 'free',
    billingCycle: 'monthly',
    status: 'active',
    currentPeriodStart: new Date(),
    currentPeriodEnd: null,
    canceledAt: prevPlan !== 'free' ? new Date() : null,
    cancelAtPeriodEnd: false,
    updatedAt: new Date(),
  };
  await user.save();

  await recordAuditEvent({
    eventType: 'subscription_downgraded',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: `User downgraded subscription from ${prevPlan} to free.`,
  });

  const settings = await loadSettingsSafe();
  return sendSuccess(res, {
    message: 'Your account is now on the Free plan.',
    data: { subscription: computeUsageSnapshot(user, settings) },
  });
});

export const getTransactionReceipt = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOne({ _id: req.params.id, user: req.auth.userId });
  if (!tx) {
    throw new ApiError(404, 'Receipt not found.', null, 'RECEIPT_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Payment receipt loaded.',
    data: {
      receipt: {
        receiptNumber: tx.receiptNumber,
        customerName: req.user.name,
        customerEmail: req.user.email,
        plan: tx.plan,
        billingCycle: tx.billingCycle,
        amountInr: tx.amountInr,
        currency: tx.currency,
        status: tx.status,
        mode: tx.mode,
        razorpayOrderId: tx.razorpayOrderId,
        razorpayPaymentId: tx.razorpayPaymentId,
        paidAt: tx.paidAt || tx.createdAt,
        issuer: 'BriefReady AI',
      },
    },
  });
});

export const submitEnterpriseInquiry = asyncHandler(async (req, res) => {
  await recordAuditEvent({
    eventType: 'enterprise_inquiry',
    actorEmail: req.body.email,
    actorRole: 'anonymous',
    req,
    summary: `Enterprise inquiry from ${req.body.company} (${req.body.email}).`,
    metadata: {
      name: req.body.name,
      company: req.body.company,
      teamSize: req.body.teamSize,
    },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Thank you! Our team has received your Enterprise inquiry and will respond shortly.',
    data: { submitted: true },
  });
});
