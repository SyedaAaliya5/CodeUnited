import { Router } from 'express';
import adminRoutes from './adminRoutes.js';
import authRoutes from './authRoutes.js';
import billingRoutes from './billingRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import healthRoutes from './healthRoutes.js';
import profileRoutes from './profileRoutes.js';
import projectRoutes from './projectRoutes.js';

const router = Router();

// Foundation health check
router.use('/health', healthRoutes);

// Authentication, 2FA & session endpoints
router.use('/auth', authRoutes);

// Subscription plans, Razorpay test checkout, webhooks & receipts
router.use('/billing', billingRoutes);

// Admin dashboard, user management, audit logs & settings (RBAC enforced)
router.use('/admin', adminRoutes);

// Authenticated user profile setup & retrieval
router.use('/profile', profileRoutes);

// Authenticated dashboard summary & user-scoped projects
router.use('/dashboard', dashboardRoutes);
router.use('/projects', projectRoutes);

export default router;
