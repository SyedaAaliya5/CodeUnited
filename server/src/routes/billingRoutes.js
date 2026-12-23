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

// Authenticated billing summary & actions
router.get('/me', requireAuth, getMyBilling);
router.post(
  '/orders',
  requireAuth,
  requireDatabase,
  validateRequest(createOrderSchema),
  createPaymentOrder
);
router.post(
  '/verify',
  requireAuth,
  requireDatabase,
  validateRequest(verifyPaymentSchema),
  verifyPayment
);
router.post(
  '/failure',
  requireAuth,
  requireDatabase,
  validateRequest(failurePaymentSchema),
  reportPaymentFailure
);
router.post('/cancel', requireAuth, requireDatabase, cancelSubscription);
router.post('/downgrade', requireAuth, requireDatabase, downgradeToFree);
router.get('/transactions/:id/receipt', requireAuth, requireDatabase, getTransactionReceipt);

export default router;
