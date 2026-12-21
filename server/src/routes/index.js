import { Router } from 'express';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import healthRoutes from './healthRoutes.js';
import profileRoutes from './profileRoutes.js';
import projectRoutes from './projectRoutes.js';

const router = Router();

// Foundation health check
router.use('/health', healthRoutes);

// Authentication & session endpoints
router.use('/auth', authRoutes);

// Authenticated user profile setup & retrieval
router.use('/profile', profileRoutes);

// Authenticated dashboard summary & user-scoped projects
router.use('/dashboard', dashboardRoutes);
router.use('/projects', projectRoutes);

export default router;
