import { Router } from 'express';
import {
  getAdminBusinessAnalytics,
  getAdminOverview,
  getAdminSettings,
  getAdminUserDetails,
  listAdminAuditLogs,
  listAdminUsers,
  resetAdminUserTwoFactor,
  updateAdminSettings,
  updateAdminUserPlan,
  updateAdminUserRole,
  updateAdminUserStatus,
  updateSettingsSchema,
  updateUserPlanSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from '../controllers/adminController.js';
import {
  requireAuth,
  requireDatabase,
  requireNonDemo,
  requireRole,
  validateRequest,
} from '../middleware/index.js';

const router = Router();

router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  next();
});

// Strict server-side RBAC: authenticated, non-demo, admin role ONLY
router.use(requireAuth, requireNonDemo, requireRole('admin'), requireDatabase);

router.get('/overview', getAdminOverview);
router.get('/business-analytics', getAdminBusinessAnalytics);
router.get('/users', listAdminUsers);
router.get('/users/:id', getAdminUserDetails);
router.patch('/users/:id/status', validateRequest(updateUserStatusSchema), updateAdminUserStatus);
router.patch('/users/:id/role', validateRequest(updateUserRoleSchema), updateAdminUserRole);
router.patch('/users/:id/plan', validateRequest(updateUserPlanSchema), updateAdminUserPlan);
router.post('/users/:id/reset-2fa', resetAdminUserTwoFactor);
router.get('/audit-logs', listAdminAuditLogs);
router.get('/settings', getAdminSettings);
router.patch('/settings', validateRequest(updateSettingsSchema), updateAdminSettings);

export default router;
