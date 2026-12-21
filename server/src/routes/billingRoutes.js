import { Router } from 'express';
import {
  cancelSubscription,
  createOrderSchema,
  createPaymentOrder,
  downgradeToFree,
  enterpriseInquirySchema,
  failurePaymentSchema,
  getMyBilling,
  getPublicPlans,
  getTransactionReceipt,
  handleRazorpayWebhook,
  reportPaymentFailure,
  submitEnterpriseInquiry,
  verifyPayment,
  verifyPaymentSchema,
} from '../controllers/billingController.js';
import {
  requireAuth,
  requireDatabase,
  requireNonDemo,
  validateRequest,
} from '../middleware/index.js';

const router = Router();

router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  next();
});

// Public plans listing & enterprise inquiry
router.get('/plans', getPublicPlans);
router.post('/enterprise-inquiry', validateRequest(enterpriseInquirySchema), submitEnterpriseInquiry);

// Official Razorpay webhook (verified via HMAC-SHA256 raw body signature)
router.post('/webhook', requireDatabase, handleRazorpayWebhook);

// Authenticated billing summary (Demo users see isolated Demo Sandbox summary)
router.get('/me', requireAuth, getMyBilling);

// Real payment & subscription actions (strictly blocked for Demo users)
router.post(
  '/orders',
  requireAuth,
  requireNonDemo,
  requireDatabase,
  validateRequest(createOrderSchema),
  createPaymentOrder
);
router.post(
  '/verify',
  requireAuth,
  requireNonDemo,
  requireDatabase,
  validateRequest(verifyPaymentSchema),
  verifyPayment
);
router.post(
  '/failure',
  requireAuth,
  requireNonDemo,
  requireDatabase,
  validateRequest(failurePaymentSchema),
  reportPaymentFailure
);
router.post('/cancel', requireAuth, requireNonDemo, requireDatabase, cancelSubscription);
router.post('/downgrade', requireAuth, requireNonDemo, requireDatabase, downgradeToFree);
router.get('/transactions/:id/receipt', requireAuth, requireNonDemo, requireDatabase, getTransactionReceipt);

export default router;
