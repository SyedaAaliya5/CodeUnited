import { z } from 'zod';
import { env } from '../config/env.js';
import { generateStructuredJson } from './llmService.js';

const llmSummarySchema = z.object({
  summary: z.string().min(30).max(900),
});

export const VALIDATION_CHECKLIST_DEFS = [
  { key: 'requirements_confirmed', label: 'All important requirements confirmed.' },
  { key: 'missing_addressed', label: 'Missing information addressed.' },
  { key: 'assumptions_reviewed', label: 'High-risk assumptions reviewed.' },
  { key: 'feasibility_checked', label: 'Technical feasibility checked.' },
  { key: 'budget_estimated', label: 'Budget estimated.' },
  { key: 'timeline_prepared', label: 'Timeline prepared.' },
  { key: 'roadmap_generated', label: 'Development roadmap generated.' },
];

export function getReadinessLevel(score) {
  if (score >= 80) return 'Ready for Development';
  if (score >= 60) return 'Almost Ready';
  if (score >= 40) return 'Needs Improvement';
  return 'Not Ready';
}

/**
 * Evaluates a project's true development readiness (0-100) from real module data:
 * Requirements, Assumptions, Technical Feasibility, Budget/Timeline Estimation,
 * Roadmap, and Final Validation Checklist.
 */
export function calculateProjectReadiness(
  project,
  {
    previousReadiness = null,
    manualChecklist = null,
    trigger = 'recalculated',
    generatedBy = 'indicative-evaluator',
  } = {}
) {
  const reqs = Array.isArray(project.requirements) ? project.requirements : [];
  const asmps = Array.isArray(project.assumptions) ? project.assumptions : [];
  const est = project.estimation || null;
  const rm = project.roadmap || null;

  // Preserve previous manual checklist overrides if not explicitly supplied
  const priorManual = {};
  if (manualChecklist && typeof manualChecklist === 'object') {
    Object.assign(priorManual, manualChecklist);
  } else if (Array.isArray(previousReadiness?.checklist)) {
    for (const item of previousReadiness.checklist) {
      if (item?.key && typeof item.manualChecked === 'boolean') {
        priorManual[item.key] = item.manualChecked;
      }
    }
  }

  const totalReqs = reqs.length;
  const confirmedReqs = reqs.filter((r) => r.classification === 'Confirmed').length;
  const unclearOpen = reqs.filter((r) => r.classification === 'Unclear' && !r.resolved).length;
  const missingOpen = reqs.filter((r) => r.classification === 'Missing' && !r.resolved).length;
  const highPriorityMissing = reqs.filter(
    (r) => r.classification === 'Missing' && !r.resolved && r.priority === 'High'
  ).length;

  const totalAsmps = asmps.length;
  const highRiskAsmps = asmps.filter((a) => a.riskLevel === 'High');
  const openHighRisk = highRiskAsmps.filter(
    (a) => a.status === 'pending' || a.status === 'rejected'
  ).length;
  const reviewedAsmps = asmps.filter((a) => a.status !== 'pending').length;

  const hasBudget = Boolean(est && est.totalCostInr > 0);
  const hasTimeline = Boolean(est && est.durationWeeks > 0 && est.timelinePhases?.length >= 4);
  const hasRoadmap = Boolean(rm && Array.isArray(rm.phases) && rm.phases.length >= 5);

  // Build 7-item validation checklist (auto-checked by real data OR manually checked)
  const autoStates = {
    requirements_confirmed: totalReqs > 0 && confirmedReqs >= 1 && unclearOpen === 0,
    missing_addressed: totalReqs > 0 && missingOpen === 0,
    assumptions_reviewed: totalAsmps > 0 && openHighRisk === 0,
    feasibility_checked: Boolean(project.category && hasBudget && openHighRisk === 0),
    budget_estimated: hasBudget,
    timeline_prepared: hasTimeline,
    roadmap_generated: hasRoadmap,
  };

  const checklistDetails = {
    requirements_confirmed:
      totalReqs === 0
        ? 'No requirements extracted yet.'
        : unclearOpen > 0
          ? `${unclearOpen} unclear requirement${unclearOpen === 1 ? '' : 's'} still open.`
          : `${confirmedReqs} confirmed requirement${confirmedReqs === 1 ? '' : 's'}.`,
    missing_addressed:
      totalReqs === 0
        ? 'Run requirement extraction first.'
        : missingOpen > 0
          ? `${missingOpen} missing item${missingOpen === 1 ? '' : 's'} unresolved.`
          : 'All missing items resolved.',
    assumptions_reviewed:
      totalAsmps === 0
        ? 'No assumptions simulated yet.'
        : openHighRisk > 0
          ? `${openHighRisk} high-risk assumption${openHighRisk === 1 ? '' : 's'} pending or rejected.`
          : `${reviewedAsmps} / ${totalAsmps} assumptions reviewed.`,
    feasibility_checked: hasBudget
      ? `Complexity: ${est.complexity}.`
      : 'Generate estimate to evaluate technical complexity.',
    budget_estimated: hasBudget
      ? `Indicative budget prepared (INR ₹).`
      : 'No budget estimate generated yet.',
    timeline_prepared: hasTimeline
      ? `${est.durationWeeks}-week phased schedule prepared.`
      : 'No timeline prepared yet.',
    roadmap_generated: hasRoadmap
      ? `${rm.phases.length} phases & ${rm.summary?.totalTasks ?? 0} tasks planned.`
      : 'No development roadmap generated yet.',
  };

  const checklist = VALIDATION_CHECKLIST_DEFS.map((def) => {
    const autoSatisfied = Boolean(autoStates[def.key]);
    const manualChecked =
      typeof priorManual[def.key] === 'boolean' ? priorManual[def.key] : false;
    return {
      key: def.key,
      label: def.label,
      autoSatisfied,
      manualChecked,
      completed: autoSatisfied || manualChecked,
      detail: checklistDetails[def.key],
    };
  });

  // Compute 7 weighted category scores (total max = 100)
  // 1. Requirement completeness (max 18)
  const reqCompletenessRatio =
    totalReqs === 0
      ? project.originalRequest?.trim()
        ? 0.25
        : 0
      : Math.min(1, (confirmedReqs + (totalReqs - confirmedReqs - missingOpen) * 0.5) / totalReqs);
  const reqCompletenessScore = Math.round(reqCompletenessRatio * 18);

  // 2. Requirement clarity (max 16)
  const clarityRatio =
    totalReqs === 0
      ? 0.15
      : Math.max(0, 1 - unclearOpen * 0.28);
  const clarityScore = Math.round(clarityRatio * 16);

  // 3. Missing information (max 16)
  const missingRatio =
    totalReqs === 0
      ? 0.15
      : Math.max(0, 1 - missingOpen * 0.35 - highPriorityMissing * 0.12);
  const missingScore = Math.round(missingRatio * 16);

  // 4. Unresolved assumptions (max 14)
  const asmpRatio =
    totalAsmps === 0
      ? 0.3
      : Math.max(0, 1 - openHighRisk * 0.32 - (totalAsmps - reviewedAsmps) * 0.08);
  const asmpScore = Math.round(asmpRatio * 14);

  // 5. Technical feasibility (max 12)
  let feasRatio = 0.35;
  if (project.category) feasRatio += 0.2;
  if (est?.complexity === 'Low' || est?.complexity === 'Medium') feasRatio += 0.35;
  else if (est?.complexity === 'High') feasRatio += 0.22;
  else if (est?.complexity === 'Very High') feasRatio += 0.12;
  if (checklist.find((c) => c.key === 'feasibility_checked')?.completed) feasRatio += 0.1;
  const feasibilityScore = Math.round(Math.min(1, feasRatio) * 12);

  // 6. Budget estimation (max 12)
  const budgetScore = hasBudget
    ? 12
    : checklist.find((c) => c.key === 'budget_estimated')?.manualChecked
      ? 8
      : 0;

  // 7. Timeline estimation (max 12)
  let timelineScore = 0;
  if (hasTimeline && hasRoadmap) timelineScore = 12;
  else if (hasTimeline) timelineScore = 9;
  else if (hasRoadmap) timelineScore = 7;
  else if (checklist.find((c) => c.key === 'timeline_prepared')?.manualChecked) timelineScore = 6;

  const categories = [
    {
      key: 'completeness',
      label: 'Requirement completeness',
      score: reqCompletenessScore,
      maxScore: 18,
      percentage: Math.round((reqCompletenessScore / 18) * 100),
      explanation:
        totalReqs === 0
          ? 'Requirements have not been extracted from the client request yet.'
          : `${confirmedReqs} of ${totalReqs} extracted requirements are Confirmed.`,
    },
    {
      key: 'clarity',
      label: 'Requirement clarity',
      score: clarityScore,
      maxScore: 16,
      percentage: Math.round((clarityScore / 16) * 100),
      explanation:
        unclearOpen === 0 && totalReqs > 0
          ? 'No unresolved ambiguous or unclear statements remain.'
          : totalReqs === 0
            ? 'Run requirement classification to evaluate clarity.'
            : `${unclearOpen} unclear requirement${unclearOpen === 1 ? '' : 's'} still need client explanation.`,
    },
    {
      key: 'missing',
      label: 'Missing information',
      score: missingScore,
      maxScore: 16,
      percentage: Math.round((missingScore / 16) * 100),
      explanation:
        missingOpen === 0 && totalReqs > 0
          ? 'All detected missing project inputs have been addressed.'
          : totalReqs === 0
            ? 'Gap analysis has not been run yet.'
            : `${missingOpen} missing requirement${missingOpen === 1 ? '' : 's'} remain open${highPriorityMissing > 0 ? ` (${highPriorityMissing} high priority)` : ''}.`,
    },
    {
      key: 'assumptions',
      label: 'Unresolved assumptions',
      score: asmpScore,
      maxScore: 14,
      percentage: Math.round((asmpScore / 14) * 100),
      explanation:
        totalAsmps === 0
          ? 'Run the Assumption Simulator to surface hidden risks.'
          : openHighRisk === 0
            ? `All high-risk assumptions reviewed (${reviewedAsmps}/${totalAsmps} total).`
            : `${openHighRisk} high-risk assumption${openHighRisk === 1 ? '' : 's'} remain pending or rejected.`,
    },
    {
      key: 'feasibility',
      label: 'Technical feasibility',
      score: feasibilityScore,
      maxScore: 12,
      percentage: Math.round((feasibilityScore / 12) * 100),
      explanation: hasBudget
        ? `Assessed as ${est.complexity} complexity across ${(est.requiredSkills || []).length} required technical skills.`
        : 'Add category and generate an estimate to fully assess technical feasibility.',
    },
    {
      key: 'budget',
      label: 'Budget estimation',
      score: budgetScore,
      maxScore: 12,
      percentage: Math.round((budgetScore / 12) * 100),
      explanation: hasBudget
        ? `Indicative INR estimate prepared (${est.selectedScenario} scenario).`
        : 'Budget estimate has not been generated yet.',
    },
    {
      key: 'timeline',
      label: 'Timeline estimation',
      score: timelineScore,
      maxScore: 12,
      percentage: Math.round((timelineScore / 12) * 100),
      explanation:
        hasTimeline && hasRoadmap
          ? `${est.durationWeeks}-week timeline and ${rm.phases.length}-phase roadmap are aligned.`
          : hasTimeline
            ? `${est.durationWeeks}-week timeline ready—generate the roadmap to lock tasks.`
            : 'Timeline estimation and roadmap are not completed yet.',
    },
  ];

  let rawTotal = categories.reduce((sum, c) => sum + c.score, 0);

  // Honesty rule: never claim "Ready for Development" while critical missing items exist
  const manualMissingCleared = Boolean(
    checklist.find((c) => c.key === 'missing_addressed')?.manualChecked
  );
  let cappedByCriticalGap = false;
  if (highPriorityMissing > 0 && !manualMissingCleared && rawTotal >= 80) {
    rawTotal = 78;
    cappedByCriticalGap = true;
  }

  const score = Math.max(0, Math.min(100, Math.round(rawTotal)));
  const level = getReadinessLevel(score);

  // Biggest blockers & actionable recommendations
  const blockers = [];
  const recommendations = [];

  if (totalReqs === 0) {
    blockers.push({
      severity: 'High',
      title: 'Requirements not extracted yet',
      detail: 'Run Requirement Classification & Evidence Tracking to establish a scope baseline.',
      targetTab: 'requirements',
    });
    recommendations.push({
      title: 'Extract & classify project requirements',
      impactPoints: '+25 pts',
      action: 'Open Classification & Evidence and run extraction on the client request.',
      targetTab: 'requirements',
    });
  }
  if (missingOpen > 0) {
    blockers.push({
      severity: 'High',
      title: `${missingOpen} missing requirement${missingOpen === 1 ? '' : 's'} unresolved`,
      detail: cappedByCriticalGap
        ? 'High-priority missing items cap readiness below "Ready for Development" until addressed.'
        : 'Important scope details have not been provided by the client yet.',
      targetTab: 'requirements',
    });
    recommendations.push({
      title: 'Complete the Missing Information Checklist',
      impactPoints: `+${Math.max(4, 16 - missingScore)} pts`,
      action: 'Ask the client for missing inputs, add their answers, and mark items resolved.',
      targetTab: 'requirements',
    });
  }
  if (unclearOpen > 0) {
    blockers.push({
      severity: 'Medium',
      title: `${unclearOpen} unclear requirement${unclearOpen === 1 ? '' : 's'} open`,
      detail: 'Vague requirements frequently trigger mid-sprint scope creep and rework.',
      targetTab: 'requirements',
    });
    recommendations.push({
      title: 'Clarify ambiguous statements with the client',
      impactPoints: `+${Math.max(3, 16 - clarityScore)} pts`,
      action: 'Review Unclear items and promote them to Confirmed once clarified.',
      targetTab: 'requirements',
    });
  }
  if (totalAsmps === 0) {
    blockers.push({
      severity: 'Medium',
      title: 'Hidden assumptions not simulated',
      detail: 'Unspoken technical and commercial assumptions have not been checked.',
      targetTab: 'assumptions',
    });
  } else if (openHighRisk > 0) {
    blockers.push({
      severity: 'High',
      title: `${openHighRisk} high-risk assumption${openHighRisk === 1 ? '' : 's'} unresolved`,
      detail: 'Pending or rejected high-risk assumptions threaten cost, timeline, and architecture.',
      targetTab: 'assumptions',
    });
    recommendations.push({
      title: 'Review and confirm high-risk assumptions',
      impactPoints: `+${Math.max(4, 14 - asmpScore)} pts`,
      action: 'Simulate cost/time impact and confirm or modify each high-risk assumption.',
      targetTab: 'assumptions',
    });
  }
  if (!hasBudget) {
    blockers.push({
      severity: 'Medium',
      title: 'Budget estimation not generated',
      detail: 'No indicative INR cost breakdown has been prepared for client alignment.',
      targetTab: 'estimation',
    });
    recommendations.push({
      title: 'Generate INR cost & timeline estimate',
      impactPoints: '+12 pts',
      action: 'Open Cost & Time (₹) to create Minimum, Recommended, and Premium scenarios.',
      targetTab: 'estimation',
    });
  }
  if (!hasRoadmap) {
    blockers.push({
      severity: 'Low',
      title: 'Development roadmap not generated',
      detail: 'Execution phases, task owners, and dependencies are not planned yet.',
      targetTab: 'roadmap',
    });
    recommendations.push({
      title: 'Generate the 7-phase development roadmap',
      impactPoints: '+3–12 pts',
      action: 'Create tasks, assign owners, and review delay-risk flags before kickoff.',
      targetTab: 'roadmap',
    });
  }

  // Track previousScore accurately whenever score actually changes
  const prevScoreRecorded =
    typeof previousReadiness?.score === 'number' ? previousReadiness.score : null;
  const previousScore =
    prevScoreRecorded !== null && prevScoreRecorded !== score
      ? prevScoreRecorded
      : (previousReadiness?.previousScore ?? prevScoreRecorded);
  const delta = previousScore !== null ? score - previousScore : 0;

  const priorHistory = Array.isArray(previousReadiness?.scoreHistory)
    ? previousReadiness.scoreHistory
    : [];
  const shouldAppendHistory =
    priorHistory.length === 0 || priorHistory[0].score !== score;
  const scoreHistory = shouldAppendHistory
    ? [
        { score, level, trigger, recordedAt: new Date().toISOString() },
        ...priorHistory,
      ].slice(0, 10)
    : priorHistory;

  const completedChecklistCount = checklist.filter((c) => c.completed).length;
  const summary =
    level === 'Ready for Development'
      ? `This project scores ${score}/100 (Ready for Development) with ${completedChecklistCount}/${checklist.length} final validation items complete. Core requirements are confirmed, critical gaps are closed, and both budget and roadmap are in place to begin kickoff.`
      : level === 'Almost Ready'
        ? `This project scores ${score}/100 (Almost Ready). The foundation is strong (${completedChecklistCount}/${checklist.length} validation checks complete), but resolving the ${blockers.length} flagged issue${blockers.length === 1 ? '' : 's'}—especially ${blockers[0]?.title.toLowerCase() || 'remaining items'}—is recommended before locking final quotes or starting build.`
        : `This project scores ${score}/100 (${level}). It is not yet safe to commit to fixed delivery—address the ${blockers.length} open blocker${blockers.length === 1 ? '' : 's'} in Requirements, Assumptions, and Estimation first to prevent costly scope creep.`;

  return {
    score,
    previousScore,
    delta,
    level,
    cappedByCriticalGap,
    categories,
    blockers,
    recommendations,
    checklist,
    summary,
    scoreHistory,
    generatedBy,
    updatedAt: new Date().toISOString(),
  };
}

export async function evaluateReadinessWithNarrative(project, options = {}, isDemo = false) {
  const readiness = calculateProjectReadiness(project, {
    ...options,
    generatedBy: isDemo ? 'demo-evaluator' : env.llm.isConfigured ? 'ai-llm' : 'indicative-evaluator',
  });

  if (!isDemo && env.llm.isConfigured) {
    try {
      const result = await generateStructuredJson({
        systemPrompt:
          'You are BriefReady AI, a senior delivery readiness reviewer. Write a concise 2–3 sentence summary stating whether the project is ready for development and what still needs attention. Use only the exact data provided. Return JSON: { "summary": "..." }',
        userPrompt: JSON.stringify({
          projectName: project.name,
          score: readiness.score,
          level: readiness.level,
          blockers: readiness.blockers.map((b) => b.title),
          completedChecks: readiness.checklist.filter((c) => c.completed).length,
          totalChecks: readiness.checklist.length,
        }),
        schema: llmSummarySchema,
        temperature: 0.2,
        maxTokens: 300,
      });
      if (result?.data?.summary) {
        readiness.summary = result.data.summary;
      }
    } catch {
      readiness.generatedBy = 'indicative-evaluator';
    }
  }

  return readiness;
}
