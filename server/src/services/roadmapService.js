import crypto from 'node:crypto';

export const TASK_STATUSES = ['Not Started', 'In Progress', 'Completed', 'Blocked'];
export const TASK_PRIORITIES = ['High', 'Medium', 'Low'];
export const PHASE_PRIORITIES = ['Critical', 'High', 'Medium'];

function addDaysIso(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

function makeTask({
  id,
  title,
  description = '',
  assignee = 'Unassigned',
  deadline,
  status = 'Not Started',
  priority = 'Medium',
  estimatedHours = 6,
  source = 'auto',
  isEdited = false,
  delayRisk = 'none',
  delayReason = '',
  suggestion = '',
  relatedRequirementId = '',
}) {
  return {
    id: id || `task-${crypto.randomUUID().slice(0, 8)}`,
    title,
    description,
    assignee,
    deadline: deadline || addDaysIso(Date.now(), 14),
    status,
    priority,
    estimatedHours: Math.max(1, Number(estimatedHours) || 4),
    source,
    isEdited,
    delayRisk,
    delayReason,
    suggestion,
    relatedRequirementId,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Computes real progress counts and identifies delay risks + suggestions.
 */
export function computeRoadmapSummary(roadmap) {
  if (!roadmap || !Array.isArray(roadmap.phases)) {
    return {
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      blockedTasks: 0,
      overdueTasks: 0,
      completionPercentage: 0,
      delayRisks: [],
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  let totalTasks = 0;
  let completedTasks = 0;
  let blockedTasks = 0;
  let overdueTasks = 0;
  const delayRisks = [];

  for (const phase of roadmap.phases) {
    for (const task of phase.tasks || []) {
      totalTasks += 1;
      const isDone = task.status === 'Completed';
      const isOverdue = Boolean(task.deadline && task.deadline < today && !isDone);

      if (isDone) completedTasks += 1;
      if (task.status === 'Blocked') blockedTasks += 1;
      if (isOverdue) overdueTasks += 1;

      if (!isDone && (task.status === 'Blocked' || isOverdue || task.delayRisk === 'high')) {
        let reason = task.delayReason || '';
        let suggestion = task.suggestion || '';

        if (task.status === 'Blocked' && !reason) {
          reason = 'Task is currently marked Blocked and halts dependent work.';
          suggestion =
            suggestion ||
            'Follow up with the client to resolve open questions or reassign a workaround.';
        } else if (isOverdue && !reason) {
          reason = `Task deadline (${task.deadline}) has passed without completion.`;
          suggestion =
            suggestion || 'Revise deadline, split into smaller subtasks, or add team capacity.';
        } else if (!suggestion) {
          suggestion = 'Prioritize this task early and confirm prerequisites before development.';
        }

        delayRisks.push({
          taskId: task.id,
          taskTitle: task.title,
          phaseName: phase.name,
          status: task.status,
          assignee: task.assignee,
          deadline: task.deadline,
          severity: task.status === 'Blocked' || isOverdue ? 'High' : 'Medium',
          reason,
          suggestion,
          isOverdue,
        });
      }
    }
  }

  const pendingTasks = totalTasks - completedTasks;
  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    blockedTasks,
    overdueTasks,
    completionPercentage,
    delayRisks,
  };
}

/**
 * Generates a structured 7-phase project roadmap directly connected to
 * project requirements, assumptions, and cost/time estimation.
 */
export function generateProjectRoadmap(project, options = {}) {
  const reqs = Array.isArray(project.requirements) ? project.requirements : [];
  const asmps = Array.isArray(project.assumptions) ? project.assumptions : [];
  const est = project.estimation || null;

  const totalWeeks = Math.max(2, Number(est?.durationWeeks) || 4);
  const roles =
    Array.isArray(est?.requiredRoles) && est.requiredRoles.length > 0
      ? est.requiredRoles
      : ['Full-Stack Developer'];
  const roleAt = (i) => roles[i % roles.length];

  const baseDate = options.baseDate ? new Date(options.baseDate) : new Date();
  const weekToDate = (weekNum) => addDaysIso(baseDate, weekNum * 7);

  const openGaps = reqs.filter(
    (r) => (r.classification === 'Missing' || r.classification === 'Unclear') && !r.resolved
  );
  const confirmedReqs = reqs.filter((r) => r.classification === 'Confirmed');
  const highRiskAsmps = asmps.filter(
    (a) => a.riskLevel === 'High' && (a.status === 'pending' || a.status === 'rejected')
  );

  // Allocate exact 7 phases across totalWeeks
  const phaseSpecs = [
    { key: 'requirements', name: 'Requirement Analysis', weight: 0.14, priority: 'Critical', dependencies: [] },
    { key: 'design', name: 'UI/UX Design', weight: 0.16, priority: 'High', dependencies: ['Requirement Analysis'] },
    { key: 'frontend', name: 'Frontend Development', weight: 0.22, priority: 'High', dependencies: ['UI/UX Design'] },
    { key: 'backend', name: 'Backend Development', weight: 0.2, priority: 'High', dependencies: ['Requirement Analysis'] },
    { key: 'integration', name: 'Database & API Integration', weight: 0.12, priority: 'Critical', dependencies: ['Frontend Development', 'Backend Development'] },
    { key: 'testing', name: 'Testing & Quality Assurance', weight: 0.1, priority: 'High', dependencies: ['Database & API Integration'] },
    { key: 'deployment', name: 'Deployment', weight: 0.06, priority: 'Critical', dependencies: ['Testing & Quality Assurance'] },
  ];

  let cursor = 1;
  const phaseTiming = {};
  for (let i = 0; i < phaseSpecs.length; i += 1) {
    const spec = phaseSpecs[i];
    const span = Math.max(0.5, Number((totalWeeks * spec.weight).toFixed(1)));
    const startWeek = Number(Math.max(1, Math.min(totalWeeks, cursor)).toFixed(1));
    const endWeek = Number(
      i === phaseSpecs.length - 1 ? totalWeeks + 1 : Math.min(totalWeeks + 1, startWeek + span)
    .toFixed(1));
    const durationWeeks = Math.max(0.4, Number((endWeek - startWeek).toFixed(1)));
    const durationDays = Math.max(1, Math.round(durationWeeks * 5));
    phaseTiming[spec.key] = { startWeek, endWeek, durationWeeks, durationDays };
    cursor =
      spec.key === 'frontend'
        ? Math.max(1, startWeek) // Backend can run in parallel with Frontend
        : Math.max(1, startWeek + durationWeeks * 0.85);
  }

  // Build tasks per phase from real project data
  const reqTasks = [
    makeTask({
      id: 'rm-req-1',
      title: 'Review & lock client original request scope',
      description: 'Confirm core objectives, non-goals, and Phase 1 exclusions with the client.',
      assignee: roleAt(0),
      deadline: weekToDate(phaseTiming.requirements.endWeek * 0.7),
      status: confirmedReqs.length > 0 ? 'Completed' : 'In Progress',
      priority: 'High',
      estimatedHours: 4,
    }),
    ...openGaps.slice(0, 2).map((gap, idx) =>
      makeTask({
        id: `rm-gap-${gap.id || idx}`,
        title: `Clarify: ${gap.title}`,
        description: gap.description || 'Pending client confirmation before development starts.',
        assignee: roleAt(0),
        deadline: weekToDate(phaseTiming.requirements.endWeek),
        status: gap.classification === 'Missing' ? 'Blocked' : 'Not Started',
        priority: 'High',
        estimatedHours: 3,
        delayRisk: 'high',
        delayReason: `${gap.classification} requirement is still unresolved.`,
        suggestion:
          'Send a focused question from the Missing Information Checklist to unblock kickoff.',
        relatedRequirementId: gap.id || '',
      })
    ),
    ...highRiskAsmps.slice(0, 1).map((a, idx) =>
      makeTask({
        id: `rm-asmp-${a.id || idx}`,
        title: `Validate high-risk assumption: ${a.title}`,
        description: a.rationale || a.explanation,
        assignee: roleAt(0),
        deadline: weekToDate(phaseTiming.requirements.endWeek),
        status: 'Not Started',
        priority: 'High',
        estimatedHours: 2,
        delayRisk: 'high',
        delayReason: 'High-risk assumption has not been confirmed by the client yet.',
        suggestion: 'Confirm inside the Assumption Simulator before quoting final timeline.',
      })
    ),
  ];

  const designTasks = [
    makeTask({
      id: 'rm-des-1',
      title: 'Create wireframes & user flow architecture',
      description: 'Map primary journeys across desktop, tablet, and mobile screens.',
      assignee: roleAt(0),
      deadline: weekToDate(phaseTiming.design.startWeek + phaseTiming.design.durationWeeks * 0.5),
      status: 'Not Started',
      priority: 'High',
      estimatedHours: 10,
    }),
    makeTask({
      id: 'rm-des-2',
      title: 'Design UI component system & screen mockups',
      description: 'Finalize visual styling, responsive states, and client design sign-off.',
      assignee: roleAt(0),
      deadline: weekToDate(phaseTiming.design.endWeek),
      status: 'Not Started',
      priority: 'Medium',
      estimatedHours: 12,
    }),
  ];

  const frontendTasks =
    confirmedReqs.length > 0
      ? confirmedReqs.slice(0, 3).map((r, idx) =>
          makeTask({
            id: `rm-fe-${r.id || idx}`,
            title: `Build UI: ${r.title}`,
            description: r.description || 'Implement responsive interface and form states.',
            assignee: roleAt(1),
            deadline: weekToDate(
              phaseTiming.frontend.startWeek +
                phaseTiming.frontend.durationWeeks * ((idx + 1) / Math.min(3, confirmedReqs.length))
            ),
            status: 'Not Started',
            priority: idx === 0 ? 'High' : 'Medium',
            estimatedHours: 10,
            relatedRequirementId: r.id || '',
          })
        )
      : [
          makeTask({
            id: 'rm-fe-1',
            title: `Build core frontend screens for ${project.name}`,
            description: 'Develop responsive layouts, navigation, and reusable components.',
            assignee: roleAt(1),
            deadline: weekToDate(phaseTiming.frontend.endWeek),
            status: 'Not Started',
            priority: 'High',
            estimatedHours: 18,
          }),
        ];

  const backendTasks = [
    makeTask({
      id: 'rm-be-1',
      title: 'Design data schemas & API contracts',
      description: 'Define models, validation rules, error envelopes, and endpoint contracts.',
      assignee: roleAt(2),
      deadline: weekToDate(phaseTiming.backend.startWeek + phaseTiming.backend.durationWeeks * 0.45),
      status: 'Not Started',
      priority: 'High',
      estimatedHours: 8,
    }),
    makeTask({
      id: 'rm-be-2',
      title: 'Implement core business logic & security middleware',
      description: 'Build authenticated controllers, input sanitization, and access controls.',
      assignee: roleAt(2),
      deadline: weekToDate(phaseTiming.backend.endWeek),
      status: 'Not Started',
      priority: 'High',
      estimatedHours: 16,
    }),
  ];

  const integrationTasks = [
    makeTask({
      id: 'rm-int-1',
      title: 'Connect frontend services to live database & APIs',
      description: 'Wire CRUD flows, loading states, error handling, and third-party APIs.',
      assignee: roleAt(2),
      deadline: weekToDate(phaseTiming.integration.endWeek),
      status: 'Not Started',
      priority: 'High',
      estimatedHours: 12,
      delayRisk: openGaps.length > 0 ? 'watch' : 'none',
      delayReason: openGaps.length > 0 ? 'Third-party credentials/rules depend on open gaps.' : '',
      suggestion: 'Request API keys and staging credentials at least 1 week before integration.',
    }),
  ];

  const qaTasks = [
    makeTask({
      id: 'rm-qa-1',
      title: 'Execute end-to-end functional & responsive QA',
      description: 'Test critical user journeys on desktop, tablet, and mobile viewports.',
      assignee: roleAt(3),
      deadline: weekToDate(phaseTiming.testing.startWeek + phaseTiming.testing.durationWeeks * 0.6),
      status: 'Not Started',
      priority: 'High',
      estimatedHours: 8,
    }),
    makeTask({
      id: 'rm-qa-2',
      title: 'Fix QA findings & complete security checklist',
      description: 'Verify validation edge cases, auth checks, and production env config.',
      assignee: roleAt(1),
      deadline: weekToDate(phaseTiming.testing.endWeek),
      status: 'Not Started',
      priority: 'Medium',
      estimatedHours: 6,
    }),
  ];

  const deployTasks = [
    makeTask({
      id: 'rm-dep-1',
      title: 'Configure production hosting, domain & SSL',
      description: 'Deploy backend/frontend, verify environment variables, and run smoke tests.',
      assignee: roleAt(2),
      deadline: weekToDate(phaseTiming.deployment.endWeek),
      status: 'Not Started',
      priority: 'High',
      estimatedHours: 4,
    }),
    makeTask({
      id: 'rm-dep-2',
      title: 'Client handoff & launch documentation',
      description: 'Deliver admin access, runbook notes, and post-launch support summary.',
      assignee: roleAt(0),
      deadline: weekToDate(phaseTiming.deployment.endWeek),
      status: 'Not Started',
      priority: 'Medium',
      estimatedHours: 3,
    }),
  ];

  const phaseContent = {
    requirements: {
      description: 'Audit client request, resolve missing/unclear requirements, and validate assumptions.',
      expectedOutcome: 'Signed-off scope baseline and prioritized Phase 1 checklist.',
      tasks: reqTasks,
    },
    design: {
      description: 'Translate approved requirements into user flows, wireframes, and polished UI designs.',
      expectedOutcome: 'Approved responsive designs ready for engineering handoff.',
      tasks: designTasks,
    },
    frontend: {
      description: 'Build responsive views, state management, forms, and interactive components.',
      expectedOutcome: 'Functional UI matching approved designs across devices.',
      tasks: frontendTasks,
    },
    backend: {
      description: 'Implement data models, validation, authentication, and server business logic.',
      expectedOutcome: 'Tested, secure API endpoints persisted to the database.',
      tasks: backendTasks,
    },
    integration: {
      description: 'Connect frontend, database, and external services (payments, email, CMS, analytics).',
      expectedOutcome: 'Complete end-to-end workflows running on staging data.',
      tasks: integrationTasks,
    },
    testing: {
      description: 'Verify correctness, responsiveness, edge cases, performance, and security.',
      expectedOutcome: 'Release candidate with zero critical defects.',
      tasks: qaTasks,
    },
    deployment: {
      description: 'Launch to production, verify live monitoring/SSL, and complete client handoff.',
      expectedOutcome: 'Live production application with documentation and access transferred.',
      tasks: deployTasks,
    },
  };

  const phases = phaseSpecs.map((spec) => {
    const t = phaseTiming[spec.key];
    const content = phaseContent[spec.key];
    return {
      id: `phase-${spec.key}`,
      key: spec.key,
      name: spec.name,
      description: content.description,
      estimatedDurationDays: t.durationDays,
      estimatedDurationLabel: `${t.durationDays} working day${t.durationDays === 1 ? '' : 's'}`,
      startWeek: t.startWeek,
      endWeek: t.endWeek,
      durationWeeks: t.durationWeeks,
      dependencies: spec.dependencies,
      priority: spec.priority,
      expectedOutcome: content.expectedOutcome,
      tasks: content.tasks,
    };
  });

  const roadmap = {
    totalWeeks,
    phases,
    lastGeneratedAt: new Date().toISOString(),
    syncedWithEstimation: Boolean(est),
    syncedRequirementsCount: reqs.length,
    syncedAssumptionsCount: asmps.length,
  };

  roadmap.summary = computeRoadmapSummary(roadmap);
  return roadmap;
}

/**
 * Merges a freshly regenerated roadmap with an existing roadmap while preserving
 * EVERY manually created task and EVERY user-edited auto-generated task.
 */
export function mergeRoadmapPreservingEdits(existingRoadmap, freshRoadmap) {
  if (!existingRoadmap || !Array.isArray(existingRoadmap.phases)) {
    return freshRoadmap;
  }

  const mergedPhases = freshRoadmap.phases.map((freshPhase) => {
    const oldPhase = existingRoadmap.phases.find((p) => p.key === freshPhase.key);
    if (!oldPhase) return freshPhase;

    const preservedTasks = (oldPhase.tasks || []).filter(
      (t) => t.source === 'manual' || t.isEdited
    );
    const preservedIds = new Set(preservedTasks.map((t) => t.id));
    const freshUnedited = (freshPhase.tasks || []).filter((t) => !preservedIds.has(t.id));

    return {
      ...freshPhase,
      tasks: [...preservedTasks, ...freshUnedited],
    };
  });

  const merged = {
    ...freshRoadmap,
    phases: mergedPhases,
  };
  merged.summary = computeRoadmapSummary(merged);
  return merged;
}
