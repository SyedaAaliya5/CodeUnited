import { Router } from 'express';
import { getMyProfile, upsertMyProfile } from '../controllers/profileController.js';
import { requireAuth, validateRequest } from '../middleware/index.js';
import { upsertProfileSchema } from '../validators/profileValidators.js';

const router = Router();

// Prevent caching of user profile data
router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  next();
});

// Every profile endpoint requires an authenticated, verified session
router.use(requireAuth);

router.get('/me', getMyProfile);
router.put('/me', validateRequest(upsertProfileSchema), upsertMyProfile);

export default router;
