import { Router } from 'express';
import {
  addProjectAssumption,
  simulateProjectAssumptions,
  updateProjectAssumption,
} from '../controllers/assumptionController.js';
import {
  generateProjectEstimation,
  updateProjectEstimation,
} from '../controllers/estimationController.js';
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
import {
  evaluateProjectReadiness,
  toggleChecklistSchema,
  toggleReadinessChecklistItem,
} from '../controllers/readinessController.js';
import {
  generateFinalReport,
  generateReportSchema,
  updateFinalReport,
  updateReportSchema,
} from '../controllers/reportController.js';
import {
  addRoadmapTask,
  createOrRegenerateRoadmap,
  deleteRoadmapTask,
  updateRoadmapTask,
} from '../controllers/roadmapController.js';
import { requireAuth, validateRequest } from '../middleware/index.js';
import {
  createAssumptionSchema,
  updateAssumptionSchema,
} from '../validators/assumptionValidators.js';
import { estimationInputSchema } from '../validators/estimationValidators.js';
import { saveProjectSchema } from '../validators/projectValidators.js';
import {
  createRequirementSchema,
  resolveRequirementSchema,
  updateRequirementSchema,
} from '../validators/requirementValidators.js';
import {
  createTaskSchema,
  generateRoadmapSchema,
  updateTaskSchema,
} from '../validators/roadmapValidators.js';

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

// AI-Based Project Cost & Time Estimation (INR)
router.post(
  '/:id/estimation/generate',
  validateRequest(estimationInputSchema),
  generateProjectEstimation
);
router.patch(
  '/:id/estimation',
  validateRequest(estimationInputSchema),
  updateProjectEstimation
);

// AI-Powered Project Roadmap & Task Planning
router.post(
  '/:id/roadmap/generate',
  validateRequest(generateRoadmapSchema),
  createOrRegenerateRoadmap
);
router.post('/:id/roadmap/tasks', validateRequest(createTaskSchema), addRoadmapTask);
router.patch('/:id/roadmap/tasks/:taskId', validateRequest(updateTaskSchema), updateRoadmapTask);
router.delete('/:id/roadmap/tasks/:taskId', deleteRoadmapTask);

// AI Project Readiness Score & Final Validation
router.post('/:id/readiness/evaluate', evaluateProjectReadiness);
router.patch(
  '/:id/readiness/checklist/:itemKey',
  validateRequest(toggleChecklistSchema),
  toggleReadinessChecklistItem
);

// AI-Generated Final Project Report & Client Presentation
router.post('/:id/report/generate', validateRequest(generateReportSchema), generateFinalReport);
router.patch('/:id/report', validateRequest(updateReportSchema), updateFinalReport);

export default router;
