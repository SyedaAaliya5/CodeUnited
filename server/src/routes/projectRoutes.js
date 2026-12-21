import { Router } from 'express';
import {
  addProjectAssumption,
  simulateProjectAssumptions,
  updateProjectAssumption,
} from '../controllers/assumptionController.js';
import {
  createProject,
  getProjectById,
  listUserProjects,
  runDemoAnalysis,
  updateProject,
} from '../controllers/projectController.js';
import {
  addProjectRequirement,
  classifyProjectRequirements,
  toggleResolveRequirement,
  updateProjectRequirement,
} from '../controllers/requirementController.js';
import { requireAuth, validateRequest } from '../middleware/index.js';
import {
  createAssumptionSchema,
  updateAssumptionSchema,
} from '../validators/assumptionValidators.js';
import { saveProjectSchema } from '../validators/projectValidators.js';
import {
  createRequirementSchema,
  resolveRequirementSchema,
  updateRequirementSchema,
} from '../validators/requirementValidators.js';

const router = Router();

router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  next();
});

router.use(requireAuth);

router.get('/', listUserProjects);
router.post('/', validateRequest(saveProjectSchema), createProject);
router.get('/:id', getProjectById);
router.put('/:id', validateRequest(saveProjectSchema), updateProject);
router.post('/:id/demo-analysis', runDemoAnalysis);

// Requirement Classification & Evidence Tracking
router.post('/:id/requirements/classify', classifyProjectRequirements);
router.post('/:id/requirements', validateRequest(createRequirementSchema), addProjectRequirement);
router.patch(
  '/:id/requirements/:reqId',
  validateRequest(updateRequirementSchema),
  updateProjectRequirement
);
router.patch(
  '/:id/requirements/:reqId/resolve',
  validateRequest(resolveRequirementSchema),
  toggleResolveRequirement
);

// AI Assumption Simulator
router.post('/:id/assumptions/simulate', simulateProjectAssumptions);
router.post('/:id/assumptions', validateRequest(createAssumptionSchema), addProjectAssumption);
router.patch(
  '/:id/assumptions/:assumptionId',
  validateRequest(updateAssumptionSchema),
  updateProjectAssumption
);

export default router;
