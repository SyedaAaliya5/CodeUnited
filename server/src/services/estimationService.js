import { z } from 'zod';
import { env } from '../config/env.js';
import { countWords } from '../models/Project.js';
import { generateStructuredJson } from './llmService.js';

const llmNarrativeSchema = z.object({
  explanation: z.string().min(30).max(900),
});

const COST_LABELS = [
  { key: 'design', label: 'UI/UX Design' },
  { key: 'frontend', label: 'Frontend Development' },
  { key: 'backend', label: 'Backend Development' },
  { key: 'database', label: 'Database Integration' },
  { key: 'api', label: 'API Integration' },
  { key: 'qa', label: 'Testing and Deployment' },
];

const SCENARIO_MULTIPLIERS = {
  minimum: { factor: 0.82, bufferPct: 0, label: 'Minimum Budget' },
  recommended: { factor: 1.0, bufferPct: null, label: 'Recommended Budget' },
  premium: { factor: 1.32, bufferPct: 22, label: 'Premium Budget' },
};

function roundToNearestHundred(value) {
  return Math.max(0, Math.round(value / 100) * 100);
}

function formatInrPlain(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function detectSignals(project) {
  const combined = [
    project.name || '',
    project.category || '',
    project.originalRequest || '',
    project.additionalContext || '',
    ...(project.requirements || []).map((r) => `${r.title} ${r.description}`),
  ]
    .join('\n')
    .toLowerCase();

  return {
    hasPayment: /pay|stripe|apple pay|razorpay|checkout|deposit|billing|invoice|refund/.test(combined),
    hasAuth: /auth|login|account|signup|role|admin|instructor|permission|rbac|security/.test(combined),
    hasCms: /cms|banner|editor|content|admin panel|marketing/.test(combined),
    hasData: /csv|spreadsheet|dashboard|analytic|report|filter|chart|expense|track/.test(combined),
    hasEmail: /email|reminder|notification|smtp|alert|webhook/.test(combined),
    hasMobile: /mobile|ios|android|native app/.test(combined),
    hasAi: /machine learning|artificial intelligence|\bai\b|llm|predict|recommend/.test(combined),
    hasEcommerce: /e-commerce|ecommerce|store|catalog|sku|cart|return|shipping|inventory/.test(combined),
  };
}

function deriveRequiredSkills(project, signals) {
  const skills = new Set(['UI/UX Design', 'HTML & CSS']);
  const cat = project.category || '';

  if (cat === 'UI/UX Design') {
    skills.add('Figma');
    skills.add('Responsive Prototyping');
    skills.add('React');
  } else {
    skills.add('React / JavaScript');
    skills.add('Node.js / Express');
    skills.add('REST APIs');
  }

  if (signals.hasData || cat === 'Data Analysis') {
    skills.add('Data Visualization');
    skills.add('SQL / MongoDB');
  } else {
    skills.add('MongoDB / SQL');
  }

  if (signals.hasPayment) skills.add('Payment Gateway Integration');
  if (signals.hasAuth) skills.add('JWT & Security Best Practices');
  if (signals.hasEmail) skills.add('Email / Notification APIs');
  if (signals.hasAi || cat.includes('AI')) skills.add('LLM / ML Integration');
  if (signals.hasMobile || cat === 'Mobile App Development') skills.add('Mobile-First / Cross-Platform UI');
  if (signals.hasCms) skills.add('Headless CMS Integration');

  skills.add('Testing & Deployment');
  return Array.from(skills).slice(0, 8);
}

function deriveRequiredRoles(teamSize, signals, category) {
  if (teamSize === 1) {
    return ['Full-Stack Developer (Design, Dev & QA)'];
  }
  const roles = ['UI/UX Designer', 'Frontend Developer'];
  if (teamSize >= 3) roles.push('Backend & Database Engineer');
  if (teamSize >= 4) roles.push('QA & Deployment Specialist');
  if (teamSize >= 5 && (signals.hasAi || category?.includes('AI'))) roles.push('AI / Data Engineer');
  if (teamSize >= 5 && !roles.includes('Project Lead / Architect')) roles.push('Project Lead / Architect');
  while (roles.length < Math.min(teamSize, 6)) {
    roles.push('Full-Stack Engineer');
  }
  return roles.slice(0, 6);
}

/**
 * Deterministically computes an indicative INR project cost & timeline estimate
 * grounded directly in the project's requirements, assumptions, and scope signals.
 */
export function calculateProjectEstimation(project, overrides = {}, generatedBy = 'indicative-calculator') {
  const reqs = Array.isArray(project.requirements) ? project.requirements : [];
  const asmps = Array.isArray(project.assumptions) ? project.assumptions : [];
  const signals = detectSignals(project);

  const unclearCount = reqs.filter((r) => r.classification === 'Unclear' && !r.resolved).length;
  const missingCount = reqs.filter((r) => r.classification === 'Missing' && !r.resolved).length;
  const confirmedCount = reqs.filter((r) => r.classification === 'Confirmed').length;
  const highRiskOpen = asmps.filter(
    (a) => a.riskLevel === 'High' && (a.status === 'pending' || a.status === 'rejected')
  ).length;
  const mediumRiskOpen = asmps.filter(
    (a) => a.riskLevel === 'Medium' && a.status === 'pending'
  ).length;

  // Determine complexity score from real scope attributes
  const signalCount = Object.values(signals).filter(Boolean).length;
  const reqCount = Math.max(reqs.length, Math.min(6, Math.ceil(countWords(project.originalRequest) / 25)));
  const complexityPoints =
    signalCount * 1.4 +
    reqCount * 0.8 +
    (signals.hasPayment ? 1.5 : 0) +
    (signals.hasEcommerce ? 1.5 : 0) +
    (signals.hasAi ? 2 : 0) +
    highRiskOpen * 1.1;

  let complexity = 'Low';
  let complexityMultiplier = 0.9;
  if (complexityPoints >= 14) {
    complexity = 'Very High';
    complexityMultiplier = 1.45;
  } else if (complexityPoints >= 10) {
    complexity = 'High';
    complexityMultiplier = 1.25;
  } else if (complexityPoints >= 6) {
    complexity = 'Medium';
    complexityMultiplier = 1.05;
  }

  // Baseline hours per workstream scaled by detected features & requirement count
  const reqFactor = Math.max(1, reqCount / 4);
  const rawHours = {
    design: (22 + (signals.hasEcommerce ? 14 : 0) + (signals.hasCms ? 6 : 0)) * Math.sqrt(reqFactor),
    frontend: (38 + (signals.hasEcommerce ? 24 : 0) + (signals.hasData ? 16 : 0) + (signals.hasMobile ? 18 : 0)) * Math.sqrt(reqFactor),
    backend: (32 + (signals.hasAuth ? 16 : 0) + (signals.hasPayment ? 14 : 0) + (signals.hasEcommerce ? 16 : 0)) * Math.sqrt(reqFactor),
    database: (14 + (signals.hasEcommerce ? 10 : 0) + (signals.hasData ? 10 : 0) + (signals.hasAuth ? 6 : 0)) * Math.sqrt(reqFactor),
    api: (12 + (signals.hasPayment ? 16 : 0) + (signals.hasEmail ? 8 : 0) + (signals.hasAi ? 18 : 0) + (signals.hasCms ? 10 : 0)) * Math.sqrt(reqFactor),
    qa: (18 + (signals.hasPayment ? 10 : 0) + (signals.hasAuth ? 6 : 0)) * Math.sqrt(reqFactor),
  };

  // Real uncertainty buffer driven by unresolved gaps & open high-risk assumptions
  const uncertaintyBufferPct = Math.min(
    30,
    Math.round(5 + unclearCount * 3 + missingCount * 4 + highRiskOpen * 5 + mediumRiskOpen * 2)
  );

  // User-editable parameters
  const defaultTeam =
    project.projectType === 'Team' ? (complexity === 'Low' ? 2 : 3) : complexity === 'Very High' ? 3 : 1;
  const hourlyRateInr = Math.max(
    200,
    Math.min(25000, Math.round(Number(overrides.hourlyRateInr) || 1200))
  );
  const teamSize = Math.max(1, Math.min(12, Math.round(Number(overrides.teamSize) || defaultTeam)));
  const selectedScenario = ['minimum', 'recommended', 'premium'].includes(overrides.selectedScenario)
    ? overrides.selectedScenario
    : 'recommended';

  // Compute Recommended baseline hours
  const recommendedBaseHours = Object.values(rawHours).reduce((sum, h) => sum + h, 0) * complexityMultiplier;
  const recommendedHoursWithBuffer = recommendedBaseHours * (1 + uncertaintyBufferPct / 100);

  // Productive hours per team member per week (accounting for reviews/meetings)
  const weeklyCapacity = teamSize * 30;
  const naturalWeeks = Math.max(1, Math.ceil(recommendedHoursWithBuffer / weeklyCapacity));
  const durationWeeks = overrides.durationWeeks
    ? Math.max(1, Math.min(52, Math.round(Number(overrides.durationWeeks))))
    : naturalWeeks;

  // Apply modest rush surcharge when user compresses timeline well below natural duration
  const isCompressed = durationWeeks < naturalWeeks;
  const compressionMultiplier = isCompressed
    ? Math.min(1.25, 1 + (naturalWeeks - durationWeeks) * 0.08)
    : 1.0;

  const scenarioFactor = SCENARIO_MULTIPLIERS[selectedScenario].factor;
  const activeMultiplier = scenarioFactor * compressionMultiplier;

  // Final itemized hours & INR breakdown across all 6 required categories
  const scaledRaw = {};
  let totalHours = 0;
  for (const item of COST_LABELS) {
    const base = rawHours[item.key] * complexityMultiplier * (1 + uncertaintyBufferPct / 100);
    const hrs = Math.max(4, Math.round(base * activeMultiplier));
    scaledRaw[item.key] = hrs;
    totalHours += hrs;
  }

  const costBreakdown = COST_LABELS.map((item) => {
    const hours = scaledRaw[item.key];
    const costInr = roundToNearestHundred(hours * hourlyRateInr);
    const percentage = Math.round((hours / totalHours) * 100);
    return {
      key: item.key,
      label: item.label,
      hours,
      percentage,
      costInr,
    };
  });

  const totalCostInr = costBreakdown.reduce((sum, c) => sum + c.costInr, 0);

  // Calculate all 3 budget scenarios using exact live rate & team
  const recCost = roundToNearestHundred(
    recommendedHoursWithBuffer * compressionMultiplier * hourlyRateInr
  );
  const scenarios = {
    minimum: {
      key: 'minimum',
      label: 'Minimum Budget',
      totalCostInr: roundToNearestHundred(recCost * SCENARIO_MULTIPLIERS.minimum.factor),
      durationWeeks: Math.max(1, Math.round(durationWeeks * 0.85)),
      bufferPct: 0,
      note: 'Lean MVP covering only Confirmed core features with minimal contingency.',
    },
    recommended: {
      key: 'recommended',
      label: 'Recommended Budget',
      totalCostInr: recCost,
      durationWeeks,
      bufferPct: uncertaintyBufferPct,
      note: 'Balanced build including uncertainty buffer for open requirements & risks.',
    },
    premium: {
      key: 'premium',
      label: 'Premium Budget',
      totalCostInr: roundToNearestHundred(recCost * SCENARIO_MULTIPLIERS.premium.factor),
      durationWeeks: Math.max(1, Math.round(durationWeeks * 1.15)),
      bufferPct: 22,
      note: 'Priority delivery with polish, expanded QA, documentation, and launch support.',
    },
  };

  // Detailed 6-phase development timeline (Gantt-ready start/end weeks)
  const phaseSpecs = [
    {
      key: 'planning',
      label: 'Project planning',
      weight: 0.12,
      description: 'Finalize scope, clarify missing items, confirm architecture & milestones.',
    },
    {
      key: 'design',
      label: 'Design',
      weight: 0.18,
      description: 'Wireframes, responsive UI system, component states & client sign-off.',
    },
    {
      key: 'development',
      label: 'Development',
      weight: 0.36,
      description: 'Core frontend views, backend APIs, authentication & database models.',
    },
    {
      key: 'integration',
      label: 'Integration',
      weight: 0.14,
      description: 'Third-party APIs (payments, email, CMS, analytics) & end-to-end wiring.',
    },
    {
      key: 'testing',
      label: 'Testing',
      weight: 0.12,
      description: 'Functional QA, responsive checks, security review & bug fixes.',
    },
    {
      key: 'deployment',
      label: 'Final deployment',
      weight: 0.08,
      description: 'Production setup, domain/SSL verification, monitoring & handoff docs.',
    },
  ];

  // Slight realistic overlap for Gantt readability while staying inside durationWeeks
  let cursor = 1;
  const timelinePhases = phaseSpecs.map((phase, idx) => {
    const rawSpan = Math.max(0.5, Number((durationWeeks * phase.weight).toFixed(1)));
    const startWeek = Number(Math.max(1, Math.min(durationWeeks, cursor)).toFixed(1));
    const endWeek = Number(
      idx === phaseSpecs.length - 1
        ? durationWeeks + 1
        : Math.min(durationWeeks + 1, startWeek + rawSpan)
    .toFixed(1));
    const effectiveSpan = Math.max(0.4, Number((endWeek - startWeek).toFixed(1)));
    cursor = Math.max(1, startWeek + effectiveSpan * (idx === 1 || idx === 2 ? 0.85 : 0.95));

    return {
      key: phase.key,
      label: phase.label,
      startWeek,
      durationWeeks: effectiveSpan,
      endWeek,
      hours: Math.max(2, Math.round(totalHours * phase.weight)),
      description: phase.description,
    };
  });

  // Explicit influencing factors grounded in live project data
  const factors = [
    {
      label: 'Technical Complexity',
      impact: complexity === 'Very High' || complexity === 'High' ? 'High' : complexity,
      count: signalCount,
      detail: `${complexity} complexity derived from ${signalCount} functional capability areas and ${reqCount} scoped requirements.`,
    },
    {
      label: 'Unclear Requirements',
      impact: unclearCount >= 2 ? 'High' : unclearCount === 1 ? 'Medium' : 'Low',
      count: unclearCount,
      detail:
        unclearCount > 0
          ? `${unclearCount} unresolved unclear requirement${unclearCount === 1 ? '' : 's'} add +${unclearCount * 3}% buffer.`
          : 'No open unclear requirements are inflating the buffer.',
    },
    {
      label: 'Missing Information',
      impact: missingCount >= 2 ? 'High' : missingCount === 1 ? 'Medium' : 'Low',
      count: missingCount,
      detail:
        missingCount > 0
          ? `${missingCount} unresolved missing item${missingCount === 1 ? '' : 's'} add +${missingCount * 4}% discovery buffer.`
          : 'All critical project inputs are currently covered.',
    },
    {
      label: 'High-Risk Assumptions',
      impact: highRiskOpen >= 2 ? 'High' : highRiskOpen === 1 ? 'Medium' : 'Low',
      count: highRiskOpen,
      detail:
        highRiskOpen > 0
          ? `${highRiskOpen} pending or rejected high-risk assumption${highRiskOpen === 1 ? '' : 's'} add +${highRiskOpen * 5}% risk contingency.`
          : 'No open high-risk assumptions are currently increasing cost.',
    },
  ];

  if (isCompressed) {
    factors.push({
      label: 'Compressed Timeline',
      impact: 'Medium',
      count: naturalWeeks - durationWeeks,
      detail: `Shortened from ${naturalWeeks}w to ${durationWeeks}w—adds a ${Math.round((compressionMultiplier - 1) * 100)}% rush multiplier.`,
    });
  }

  const requiredSkills = deriveRequiredSkills(project, signals);
  const requiredRoles = deriveRequiredRoles(teamSize, signals, project.category);

  const explanation = `Based on ${confirmedCount} confirmed, ${unclearCount} unclear, and ${missingCount} missing requirements plus ${highRiskOpen} open high-risk assumption${highRiskOpen === 1 ? '' : 's'}, this ${complexity.toLowerCase()}-complexity build requires roughly ${totalHours} productive hours (~${formatInrPlain(totalCostInr)} at ${formatInrPlain(hourlyRateInr)}/hr). With ${teamSize} team member${teamSize === 1 ? '' : 's'}, a ${durationWeeks}-week schedule provides realistic room for planning, development, integration, QA, and launch—including a ${uncertaintyBufferPct}% uncertainty buffer for unresolved gaps. Confirming open questions in the Missing Information Checklist and Assumption Simulator can reduce both risk and total cost.`;

  return {
    currency: 'INR',
    hourlyRateInr,
    teamSize,
    durationWeeks,
    naturalDurationWeeks: naturalWeeks,
    selectedScenario,
    complexity,
    uncertaintyBufferPct,
    totalHours,
    totalCostInr,
    requiredRoles,
    requiredSkills,
    costBreakdown,
    timelinePhases,
    scenarios,
    factors,
    explanation,
    generatedBy,
    isIndicative: true,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Optionally enhances the explanation text using the configured LLM API
 * while keeping all INR arithmetic strictly deterministic and auditable.
 */
export async function generateEstimationWithNarrative(project, overrides = {}, isDemo = false) {
  const estimate = calculateProjectEstimation(
    project,
    overrides,
    isDemo ? 'demo-calculator' : env.llm.isConfigured ? 'ai-llm' : 'indicative-calculator'
  );

  if (!isDemo && env.llm.isConfigured) {
    try {
      const result = await generateStructuredJson({
        systemPrompt:
          'You are BriefReady AI, a senior software estimation advisor in India. Write one concise, grounded paragraph (3–4 sentences) explaining why the provided INR cost and timeline estimate is reasonable. Reference the exact figures given. Return JSON: { "explanation": "..." }',
        userPrompt: JSON.stringify({
          projectName: project.name,
          complexity: estimate.complexity,
          totalCostInr: formatInrPlain(estimate.totalCostInr),
          totalHours: estimate.totalHours,
          durationWeeks: estimate.durationWeeks,
          teamSize: estimate.teamSize,
          uncertaintyBufferPct: estimate.uncertaintyBufferPct,
          factors: estimate.factors.map((f) => f.detail),
        }),
        schema: llmNarrativeSchema,
        temperature: 0.2,
        maxTokens: 400,
      });
      if (result?.data?.explanation) {
        estimate.explanation = result.data.explanation;
      }
    } catch {
      // Keep deterministic grounded explanation if LLM narrative call fails
      estimate.generatedBy = 'indicative-calculator';
    }
  }

  return estimate;
}
