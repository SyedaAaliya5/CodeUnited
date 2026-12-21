import crypto from 'node:crypto';
import { z } from 'zod';
import {
  CONFIDENCE_LEVELS,
  REQUIREMENT_CLASSIFICATIONS,
} from '../models/Project.js';
import { generateStructuredJson } from './llmService.js';

const llmRequirementOutputSchema = z.object({
  requirements: z
    .array(
      z.object({
        title: z.string().min(2).max(160),
        description: z.string().min(4).max(600),
        classification: z.enum(REQUIREMENT_CLASSIFICATIONS),
        evidenceQuote: z.string().max(1000).optional().default(''),
        source: z.string().max(100).optional().default('Original Request'),
        confidenceLevel: z.enum(CONFIDENCE_LEVELS),
        confidenceScore: z.number().min(0).max(100),
        priority: z.enum(['High', 'Medium', 'Low']).optional().default('Medium'),
      })
    )
    .min(1)
    .max(30),
});

function createReqItem({
  title,
  description,
  classification,
  evidenceQuote = '',
  source = 'Original Request',
  confidenceLevel = 'Medium',
  confidenceScore = 65,
  priority = 'Medium',
}) {
  const nowIso = new Date().toISOString();
  return {
    id: `req-${crypto.randomUUID().slice(0, 8)}`,
    title,
    description,
    classification,
    evidenceQuote,
    source: classification === 'Missing' && !evidenceQuote ? 'Gap Analysis' : source,
    confidenceLevel,
    confidenceScore: Math.round(Math.max(0, Math.min(100, confidenceScore))),
    priority,
    resolved: false,
    resolutionNote: '',
    resolvedAt: null,
    updatedAt: nowIso,
  };
}

/**
 * Splits a raw client request into meaningful sentences/lines while preserving
 * exact client wording for verbatim evidence citations.
 */
function splitSentences(raw = '') {
  return raw
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 10);
}

/**
 * Deterministic, quote-backed requirement extractor used for Demo Mode projects.
 * Classifies extracted items into Confirmed, Unclear, and Missing categories.
 */
export function extractDeterministicRequirements(project) {
  const raw = `${project.originalRequest || ''}`.trim();
  const extra = `${project.additionalContext || ''}`.trim();
  const combinedLower = `${raw}\n${extra}`.toLowerCase();
  const sentences = splitSentences(raw);

  const findQuote = (regex) => sentences.find((s) => regex.test(s)) || '';

  const items = [];

  // Core deliverable from the request opening
  if (sentences[0]) {
    items.push(
      createReqItem({
        title: `Primary project objective (${project.name})`,
        description:
          'Main deliverable explicitly described by the client at the start of the request.',
        classification: 'Confirmed',
        evidenceQuote: sentences[0],
        source: 'Original Request',
        confidenceLevel: 'High',
        confidenceScore: 91,
        priority: 'High',
      })
    );
  }

  // Payment / checkout / invoicing
  if (/pay|stripe|apple pay|checkout|deposit|invoice|billing/.test(combinedLower)) {
    const quote = findQuote(/pay|stripe|apple pay|checkout|deposit|invoice|billing/i);
    const hasSpecificProvider = /stripe|paypal|apple pay|razorpay/.test(combinedLower);
    items.push(
      createReqItem({
        title: hasSpecificProvider
          ? 'Online payment gateway integration'
          : 'Payment & billing workflow',
        description: hasSpecificProvider
          ? 'Payment provider is named directly; refund and failure-state handling should still be confirmed.'
          : 'Payments are mentioned, but the specific provider, currencies, and refund rules are not defined.',
        classification: hasSpecificProvider ? 'Confirmed' : 'Unclear',
        evidenceQuote: quote,
        confidenceLevel: hasSpecificProvider ? 'High' : 'Medium',
        confidenceScore: hasSpecificProvider ? 88 : 58,
        priority: 'High',
      })
    );
  }

  // Data / dashboard / CSV / analytics
  if (/csv|spreadsheet|google sheet|dashboard|report|expense|analytic|filter|track/.test(combinedLower)) {
    const quote = findQuote(/csv|spreadsheet|google sheet|dashboard|report|expense|analytic|filter|track/i);
    items.push(
      createReqItem({
        title: 'Data import, filtering, or tracking interface',
        description:
          'Client asks for structured browsing, filtering, reporting, or data uploads inside the app.',
        classification: 'Confirmed',
        evidenceQuote: quote,
        confidenceLevel: 'High',
        confidenceScore: 86,
        priority: 'High',
      })
    );
  }

  // Email notifications / reminders
  if (/email|reminder|notification|alert/.test(combinedLower)) {
    const quote = findQuote(/email|reminder|notification|alert/i);
    items.push(
      createReqItem({
        title: 'Automated notifications & reminders',
        description:
          'Trigger timing, email templates, and sender domain settings should be verified before build.',
        classification: /automatic email/.test(combinedLower) ? 'Confirmed' : 'Unclear',
        evidenceQuote: quote,
        confidenceLevel: /automatic email/.test(combinedLower) ? 'High' : 'Medium',
        confidenceScore: /automatic email/.test(combinedLower) ? 84 : 61,
        priority: 'Medium',
      })
    );
  }

  // Ambiguous / tentative phrases -> Unclear
  const unsureQuote = findQuote(/maybe|not sure|might|later|if it's simple|wondering|possibly|probably/i);
  if (unsureQuote) {
    items.push(
      createReqItem({
        title: 'Tentative optional feature mentioned',
        description:
          'Client used uncertain wording; clarify whether this belongs in Phase 1 or should move to a later phase.',
        classification: 'Unclear',
        evidenceQuote: unsureQuote,
        confidenceLevel: 'Medium',
        confidenceScore: 54,
        priority: 'Low',
      })
    );
  }

  // Auth / roles / sharing
  const authQuote = findQuote(/login|account|signup|role|admin|staff|instructor|founder|permission|share/i);
  if (authQuote) {
    const isAmbiguous = /no login|wondering|not sure|share/.test(authQuote.toLowerCase());
    items.push(
      createReqItem({
        title: 'User access, roles & authentication',
        description: isAmbiguous
          ? 'Access expectations are hinted at without defining logins, roles, or password/security rules.'
          : 'Multiple user roles or shared views are referenced; verify individual permissions per role.',
        classification: isAmbiguous ? 'Unclear' : 'Confirmed',
        evidenceQuote: authQuote,
        confidenceLevel: isAmbiguous ? 'Low' : 'Medium',
        confidenceScore: isAmbiguous ? 44 : 76,
        priority: 'High',
      })
    );
  } else {
    items.push(
      createReqItem({
        title: 'Authentication & user role permissions',
        description:
          'No login, admin access, or user-role expectations were provided in the client request.',
        classification: 'Missing',
        evidenceQuote: '',
        source: 'Gap Analysis',
        confidenceLevel: 'High',
        confidenceScore: 90,
        priority: 'High',
      })
    );
  }

  // Missing critical project inputs
  if (!/host|deploy|domain|vercel|aws|cloud|server/.test(combinedLower)) {
    items.push(
      createReqItem({
        title: 'Hosting, deployment & domain ownership',
        description:
          'Client has not specified where the application will be hosted or who manages domain/SSL setup.',
        classification: 'Missing',
        evidenceQuote: '',
        source: 'Gap Analysis',
        confidenceLevel: 'High',
        confidenceScore: 88,
        priority: 'Medium',
      })
    );
  }

  if (!/budget|\$\d|usd|inr|eur|price|cost/.test(combinedLower)) {
    items.push(
      createReqItem({
        title: 'Budget range & commercial expectations',
        description:
          'No budget range or payment milestone expectation is included in the client request.',
        classification: 'Missing',
        evidenceQuote: '',
        source: 'Gap Analysis',
        confidenceLevel: 'High',
        confidenceScore: 92,
        priority: 'High',
      })
    );
  }

  if (
    (!project.expectedTimeline || project.expectedTimeline === 'Not Decided') &&
    !/week|month|deadline|launch|by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(
      combinedLower
    )
  ) {
    items.push(
      createReqItem({
        title: 'Target launch deadline & milestones',
        description:
          'Neither the request nor the project metadata defines a target delivery date.',
        classification: 'Missing',
        evidenceQuote: '',
        source: 'Gap Analysis',
        confidenceLevel: 'High',
        confidenceScore: 89,
        priority: 'High',
      })
    );
  }

  return items;
}

/**
 * Extracts & classifies project requirements using the configured LLM API
 * with strict structured JSON + Zod validation.
 */
export async function extractRequirementsWithLlm(project) {
  const systemPrompt = [
    'You are BriefReady AI, a senior software scoping analyst.',
    'Extract project requirements strictly from the provided client request and additional context.',
    'Classify every requirement into exactly one of:',
    '- "Confirmed": Clearly stated and directly supported by the client statement.',
    '- "Unclear": Mentioned vaguely or tentatively and requires further clarification.',
    '- "Missing": Critical information (such as auth/roles, budget, hosting, error/refund rules, or acceptance criteria) NOT provided.',
    'For Confirmed and Unclear items, copy the exact verbatim quote from the client request into "evidenceQuote".',
    'For Missing items, leave "evidenceQuote" empty and set "source" to "Gap Analysis".',
    'Include confidenceLevel ("High", "Medium", or "Low") and confidenceScore (0-100).',
    'Return JSON matching: { "requirements": [ { "title", "description", "classification", "evidenceQuote", "source", "confidenceLevel", "confidenceScore", "priority" } ] }',
  ].join('\n');

  const userPrompt = [
    `Project Name: ${project.name}`,
    `Category: ${project.category || 'Unspecified'}`,
    `Project Type: ${project.projectType || 'Not Decided'}`,
    `Expected Timeline: ${project.expectedTimeline || 'Not Decided'}`,
    '',
    "Client's Original Request:",
    project.originalRequest || '(none)',
    '',
    'Additional Context:',
    project.additionalContext || '(none)',
  ].join('\n');

  const result = await generateStructuredJson({
    systemPrompt,
    userPrompt,
    schema: llmRequirementOutputSchema,
    temperature: 0.15,
    maxTokens: 2500,
  });

  return result.data.requirements.map((item) => createReqItem(item));
}

export function createHistoryEntry({
  requirementId,
  requirementTitle,
  action,
  previousClassification = '',
  nextClassification = '',
  note = '',
  changedBy = 'User',
}) {
  return {
    id: `hist-${crypto.randomUUID().slice(0, 8)}`,
    requirementId,
    requirementTitle,
    action,
    previousClassification,
    nextClassification,
    note,
    changedBy,
    changedAt: new Date().toISOString(),
  };
}
