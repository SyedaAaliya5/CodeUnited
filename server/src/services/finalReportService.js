import { z } from 'zod';
import { env } from '../config/env.js';
import { generateStructuredJson } from './llmService.js';

const llmExecSummarySchema = z.object({
  executiveSummary: z.string().min(40).max(1200),
});

export const DEFAULT_INCLUDED_SECTIONS = {
  overview: true,
  clientRequirements: true,
  requirementClassification: true,
  evidenceTracking: true,
  assumptionAnalysis: true,
  riskAssessment: true,
  costEstimation: true,
  developmentTimeline: true,
  skillsAndResources: true,
  projectRoadmap: true,
  taskPlanning: true,
  readinessScore: true,
  clientClarification: true,
  finalRecommendations: true,
  nextSteps: true,
};

function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(Number(amount) || 0));
}

/**
 * Determines the honest final project status strictly from real module state.
 */
export function deriveFinalProjectStatus(project) {
  const reqs = Array.isArray(project.requirements) ? project.requirements : [];
  const asmps = Array.isArray(project.assumptions) ? project.assumptions : [];
  const rd = project.readiness || null;

  const missingOpen = reqs.filter((r) => r.classification === 'Missing' && !r.resolved).length;
  const unclearOpen = reqs.filter((r) => r.classification === 'Unclear' && !r.resolved).length;
  const openHighRisk = asmps.filter(
    (a) => a.riskLevel === 'High' && (a.status === 'pending' || a.status === 'rejected')
  ).length;
  const score = rd?.score ?? project.readinessScore ?? 0;

  if (
    score >= 80 &&
    missingOpen === 0 &&
    openHighRisk === 0 &&
    project.estimation &&
    project.roadmap
  ) {
    return 'Ready for Development';
  }

  if (missingOpen > 0 || unclearOpen > 0 || openHighRisk > 0) {
    return 'Needs Client Clarification';
  }

  return 'Requires Further Planning';
}

/**
 * Compiles a centralized, up-to-date Final Project Report pulling real data
 * from every BriefReady AI module while optionally preserving user edits.
 */
export function buildFinalReport(
  project,
  {
    existingReport = null,
    overrides = {},
    preserveEdits = true,
    generatedBy = 'indicative-compiler',
  } = {}
) {
  const reqs = Array.isArray(project.requirements) ? project.requirements : [];
  const asmps = Array.isArray(project.assumptions) ? project.assumptions : [];
  const est = project.estimation || null;
  const rm = project.roadmap || null;
  const rd = project.readiness || null;

  const confirmed = reqs.filter((r) => r.classification === 'Confirmed');
  const unclear = reqs.filter((r) => r.classification === 'Unclear');
  const missing = reqs.filter((r) => r.classification === 'Missing');
  const unclearOpen = unclear.filter((r) => !r.resolved);
  const missingOpen = missing.filter((r) => !r.resolved);
  const unresolvedAsmps = asmps.filter(
    (a) => a.status === 'pending' || a.status === 'rejected'
  );
  const openHighRiskAsmps = asmps.filter(
    (a) => a.riskLevel === 'High' && (a.status === 'pending' || a.status === 'rejected')
  );

  // Merge user-editable metadata & toggles
  const priorMeta = preserveEdits && existingReport ? existingReport : {};
  const priorEdited =
    preserveEdits && existingReport?.editedSections ? existingReport.editedSections : {};

  const includedSections = {
    ...DEFAULT_INCLUDED_SECTIONS,
    ...(priorMeta.includedSections || {}),
    ...(overrides.includedSections || {}),
  };

  const editedSections = {
    executiveSummary:
      overrides.editedSections?.executiveSummary !== undefined
        ? overrides.editedSections.executiveSummary
        : (priorEdited.executiveSummary ?? ''),
    customNotes:
      overrides.editedSections?.customNotes !== undefined
        ? overrides.editedSections.customNotes
        : (priorEdited.customNotes ?? ''),
    nextStepsNote:
      overrides.editedSections?.nextStepsNote !== undefined
        ? overrides.editedSections.nextStepsNote
        : (priorEdited.nextStepsNote ?? ''),
  };

  const title = overrides.title ?? priorMeta.title ?? project.name ?? 'Project Report';
  const companyName = overrides.companyName ?? priorMeta.companyName ?? 'BriefReady AI Studio';
  const clientName = overrides.clientName ?? priorMeta.clientName ?? (project.clientName || 'Client');
  const reportDate =
    overrides.reportDate ?? priorMeta.reportDate ?? new Date().toISOString().slice(0, 10);
  const logoDataUrl =
    overrides.logoDataUrl !== undefined ? overrides.logoDataUrl : (priorMeta.logoDataUrl || '');

  const projectStatus = deriveFinalProjectStatus(project);

  // Executive Summary (uses user override when present, else grounded data narrative)
  const autoExecutiveSummary = [
    `${title} is a ${project.category || 'software'} engagement prepared for ${clientName}.`,
    `Out of ${reqs.length} extracted requirements, ${confirmed.length} are confirmed, ${unclearOpen.length} remain unclear, and ${missingOpen.length} critical item${missingOpen.length === 1 ? ' is' : 's are'} missing.`,
    est
      ? `Indicative planning estimates the effort at ${formatInr(est.totalCostInr)} (${est.totalHours} hours across ${est.durationWeeks} weeks with ${est.teamSize} team member${est.teamSize === 1 ? '' : 's'}, ${est.complexity} complexity).`
      : 'Cost and timeline estimation has not been generated yet.',
    rd
      ? `Current Project Readiness Score is ${rd.score}/100 (${rd.level}), placing the project status at "${projectStatus}".`
      : `Current project status is "${projectStatus}".`,
  ].join(' ');

  const executiveSummary =
    editedSections.executiveSummary.trim() || autoExecutiveSummary;

  // Risk assessment combines assumption risks & analysis risks honestly
  const riskAssessment = [
    ...asmps
      .filter((a) => a.riskLevel === 'High' || a.riskLevel === 'Medium')
      .map((a) => ({
        title: a.title,
        severity: a.riskLevel,
        category: `Assumption (${a.status})`,
        impact: a.simulation?.overallImpact || a.explanation,
        mitigation:
          a.simulation?.ifIncorrect ||
          'Confirm directly with the client before committing to a fixed delivery scope.',
      })),
    ...(project.analysis?.risks || []).map((r) => ({
      title: r.title,
      severity: r.severity,
      category: r.impact || 'Scope',
      impact: r.mitigation,
      mitigation: r.mitigation,
    })),
  ];

  // Deduplicate risk rows by lowercase title
  const seenRisks = new Set();
  const uniqueRisks = riskAssessment.filter((r) => {
    const key = r.title.toLowerCase();
    if (seenRisks.has(key)) return false;
    seenRisks.add(key);
    return true;
  });

  // Client Clarification Report
  const clarificationQuestions = [
    ...(project.analysis?.smartQuestions || []),
    ...missingOpen.map((m) => `Please provide details for: ${m.title} (${m.description || 'missing from original request'}).`),
    ...unclearOpen.map((u) => `Please clarify: ${u.title} (${u.description || 'requires confirmation'}).`),
  ];

  const pendingDecisions = [
    ...openHighRiskAsmps.map((a) => ({
      topic: a.title,
      detail: a.explanation,
      urgency: 'High',
    })),
    ...missingOpen
      .filter((m) => m.priority === 'High')
      .map((m) => ({
        topic: m.title,
        detail: m.description,
        urgency: 'High',
      })),
  ];

  const clarificationReport = {
    questions: Array.from(new Set(clarificationQuestions)).slice(0, 12),
    missingItems: missingOpen.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      priority: m.priority,
    })),
    unclearItems: unclearOpen.map((u) => ({
      id: u.id,
      title: u.title,
      description: u.description,
      evidenceQuote: u.evidenceQuote,
    })),
    unresolvedAssumptions: unresolvedAsmps.map((a) => ({
      id: a.id,
      title: a.title,
      riskLevel: a.riskLevel,
      status: a.status,
      explanation: a.explanation,
    })),
    pendingDecisions,
  };

  // Final recommendations & Recommended Next Steps
  const finalRecommendations = (rd?.recommendations || []).map((r) => ({
    title: r.title,
    impact: r.impactPoints,
    action: r.action,
  }));

  const recommendedNextSteps = [];
  if (missingOpen.length > 0 || unclearOpen.length > 0) {
    recommendedNextSteps.push({
      step: recommendedNextSteps.length + 1,
      owner: 'Client & Project Lead',
      priority: 'High',
      action: `Send the Client Clarification Report to resolve ${missingOpen.length} missing and ${unclearOpen.length} unclear item${missingOpen.length + unclearOpen.length === 1 ? '' : 's'}.`,
    });
  }
  if (openHighRiskAsmps.length > 0) {
    recommendedNextSteps.push({
      step: recommendedNextSteps.length + 1,
      owner: 'Tech Lead & Client',
      priority: 'High',
      action: `Confirm or update ${openHighRiskAsmps.length} open high-risk assumption${openHighRiskAsmps.length === 1 ? '' : 's'} before finalizing fixed pricing.`,
    });
  }
  if (!est) {
    recommendedNextSteps.push({
      step: recommendedNextSteps.length + 1,
      owner: 'Project Manager',
      priority: 'High',
      action: 'Generate the INR cost & timeline estimation and select a target budget scenario.',
    });
  } else {
    recommendedNextSteps.push({
      step: recommendedNextSteps.length + 1,
      owner: 'Client',
      priority: 'Medium',
      action: `Approve the ${est.selectedScenario} budget scenario (${formatInr(est.totalCostInr)}, ~${est.durationWeeks} weeks).`,
    });
  }
  if (!rm) {
    recommendedNextSteps.push({
      step: recommendedNextSteps.length + 1,
      owner: 'Project Manager',
      priority: 'Medium',
      action: 'Generate the 7-phase development roadmap and assign owners and deadlines.',
    });
  } else {
    recommendedNextSteps.push({
      step: recommendedNextSteps.length + 1,
      owner: 'Delivery Team',
      priority: projectStatus === 'Ready for Development' ? 'High' : 'Medium',
      action:
        projectStatus === 'Ready for Development'
          ? `Begin Phase 1 kickoff (${rm.phases[0]?.name || 'Requirement Analysis'}) using the finalized roadmap and checklist.`
          : `Unblock ${rm.summary?.blockedTasks ?? 0} blocked / ${rm.summary?.overdueTasks ?? 0} overdue roadmap task(s) before development sprint 1.`,
    });
  }

  return {
    title,
    companyName,
    clientName,
    reportDate,
    logoDataUrl,
    projectStatus,
    executiveSummary,
    autoExecutiveSummary,
    includedSections,
    editedSections,
    sections: {
      overview: {
        projectName: project.name,
        category: project.category || 'Unspecified',
        projectType: project.projectType || 'Not Decided',
        expectedTimeline: project.expectedTimeline || 'Not Decided',
        wordCount: project.requestWordCount ?? 0,
        readinessScore: rd?.score ?? project.readinessScore ?? null,
        readinessLevel: rd?.level ?? project.readinessStatus ?? '',
      },
      clientRequirements: {
        originalRequest: project.originalRequest || '',
        additionalContext: project.additionalContext || '',
      },
      requirementClassification: {
        confirmed,
        unclear,
        missing,
      },
      evidenceTracking: reqs.map((r) => ({
        id: r.id,
        title: r.title,
        classification: r.classification,
        evidenceQuote: r.evidenceQuote || '',
        source: r.source || 'Original Request',
        confidenceLevel: r.confidenceLevel,
        confidenceScore: r.confidenceScore,
      })),
      assumptionAnalysis: asmps,
      riskAssessment: uniqueRisks,
      costEstimation: est,
      developmentTimeline: est?.timelinePhases || [],
      skillsAndResources: {
        requiredRoles: est?.requiredRoles || [],
        requiredSkills: est?.requiredSkills || [],
        teamSize: est?.teamSize || null,
        complexity: est?.complexity || '',
      },
      projectRoadmap: rm?.phases || [],
      taskPlanning: {
        summary: rm?.summary || null,
        tasks: (rm?.phases || []).flatMap((p) =>
          (p.tasks || []).map((t) => ({ ...t, phaseName: p.name }))
        ),
      },
      readinessScore: rd,
      finalRecommendations,
    },
    clarificationReport,
    recommendedNextSteps,
    generatedBy,
    generatedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function generateFinalReportWithNarrative(project, options = {}, isDemo = false) {
  const report = buildFinalReport(project, {
    ...options,
    generatedBy: isDemo ? 'demo-compiler' : env.llm.isConfigured ? 'ai-llm' : 'indicative-compiler',
  });

  // Only call LLM when user hasn't manually overwritten the executive summary
  const hasManualSummary = Boolean(report.editedSections?.executiveSummary?.trim());
  if (!isDemo && env.llm.isConfigured && !hasManualSummary) {
    try {
      const result = await generateStructuredJson({
        systemPrompt:
          'You are BriefReady AI, a senior technical consultant. Write a clear, professional executive summary (3–4 sentences) for a client-facing project plan report. Stick strictly to the provided facts and INR figures. Return JSON: { "executiveSummary": "..." }',
        userPrompt: JSON.stringify({
          title: report.title,
          clientName: report.clientName,
          projectStatus: report.projectStatus,
          confirmed: report.sections.requirementClassification.confirmed.length,
          unclear: report.sections.requirementClassification.unclear.length,
          missing: report.sections.requirementClassification.missing.length,
          totalCostInr: report.sections.costEstimation?.totalCostInr,
          durationWeeks: report.sections.costEstimation?.durationWeeks,
          readinessScore: report.sections.overview.readinessScore,
        }),
        schema: llmExecSummarySchema,
        temperature: 0.2,
        maxTokens: 380,
      });
      if (result?.data?.executiveSummary) {
        report.executiveSummary = result.data.executiveSummary;
        report.autoExecutiveSummary = result.data.executiveSummary;
      }
    } catch {
      report.generatedBy = 'indicative-compiler';
    }
  }

  return report;
}
