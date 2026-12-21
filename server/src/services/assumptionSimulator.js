import crypto from 'node:crypto';
import { z } from 'zod';
import {
  ASSUMPTION_RISK_LEVELS,
  CONFIDENCE_LEVELS,
} from '../models/Project.js';
import { generateStructuredJson } from './llmService.js';

const llmAssumptionsOutputSchema = z.object({
  assumptions: z
    .array(
      z.object({
        title: z.string().min(3).max(160),
        explanation: z.string().min(10).max(800),
        rationale: z.string().min(6).max(600),
        relatedRequirementTitle: z.string().max(160).optional().default(''),
        confidenceLevel: z.enum(CONFIDENCE_LEVELS),
        confidenceScore: z.number().min(0).max(100),
        riskLevel: z.enum(ASSUMPTION_RISK_LEVELS),
        simulation: z.object({
          ifCorrect: z.string().min(6).max(600),
          ifIncorrect: z.string().min(6).max(600),
          overallImpact: z.string().min(6).max(600),
          consequences: z.object({
            cost: z.string().min(3).max(300),
            time: z.string().min(3).max(300),
            complexity: z.string().min(3).max(300),
            scope: z.string().min(3).max(300),
          }),
        }),
      })
    )
    .min(1)
    .max(20),
});

function buildItem(raw) {
  return {
    id: `asmp-${crypto.randomUUID().slice(0, 8)}`,
    title: raw.title,
    explanation: raw.explanation,
    rationale: raw.rationale,
    relatedRequirementId: raw.relatedRequirementId || '',
    relatedRequirementTitle: raw.relatedRequirementTitle || '',
    confidenceLevel: raw.confidenceLevel || 'Medium',
    confidenceScore: Math.round(Math.max(0, Math.min(100, raw.confidenceScore ?? 65))),
    riskLevel: raw.riskLevel || 'Medium',
    status: 'pending',
    userNote: '',
    simulation: raw.simulation,
    updatedAt: new Date().toISOString(),
  };
}

function findReqByKeyword(requirements = [], regex) {
  return requirements.find((r) => regex.test(`${r.title} ${r.description}`)) || null;
}

/**
 * Deterministic hidden-assumption simulator for Demo Mode projects ONLY.
 * Derives assumptions directly from the client request and extracted requirements.
 */
export function simulateDeterministicAssumptions(project) {
  const combined = `${project.originalRequest || ''}\n${project.additionalContext || ''}`.toLowerCase();
  const reqs = Array.isArray(project.requirements) ? project.requirements : [];
  const items = [];

  // 1. Authentication / access assumption
  const authReq = findReqByKeyword(reqs, /auth|login|role|access|permission|instructor|founder/i);
  if (/no login|share|instructor|role|account|login/.test(combined) || authReq?.classification === 'Missing') {
    items.push(
      buildItem({
        title: 'Standard email/password login with 2 basic roles',
        explanation:
          'Assuming the app only requires basic authenticated access with an Admin and standard User role rather than SSO, magic links, or granular team RBAC.',
        rationale:
          'The client mentioned sharing/access without specifying authentication providers, SSO, or permission matrices.',
        relatedRequirementId: authReq?.id || '',
        relatedRequirementTitle: authReq?.title || 'User access, roles & authentication',
        confidenceLevel: 'Medium',
        confidenceScore: 62,
        riskLevel: 'High',
        simulation: {
          ifCorrect:
            'Standard JWT authentication and role guards can be implemented quickly with minimal maintenance overhead.',
          ifIncorrect:
            'Adding SSO, multi-tenant organizations, or custom per-user permissions mid-build will require redesigning the auth layer and database schema.',
          overallImpact:
            'High architectural impact—authentication assumptions directly shape data isolation, security reviews, and onboarding UX.',
          consequences: {
            cost: 'Potential +20–35% budget increase if SSO or multi-tenancy is needed.',
            time: 'Adds 4–8 engineering days for schema refactor and QA.',
            complexity: 'Raises security and authorization testing complexity significantly.',
            scope: 'Expands Phase 1 into role management screens and invite flows.',
          },
        },
      })
    );
  }

  // 2. Payment / refund assumption
  const payReq = findReqByKeyword(reqs, /pay|stripe|deposit|refund|billing|checkout|return/i);
  if (/pay|stripe|deposit|checkout|return|refund/.test(combined) || payReq) {
    items.push(
      buildItem({
        title: 'Single-currency payments with manual refund approval',
        explanation:
          'Assuming all transactions occur in one currency with manual admin review for refunds, cancellations, or returns.',
        rationale:
          'Payments or returns were requested without defining currencies, tax automation, or automated refund rules.',
        relatedRequirementId: payReq?.id || '',
        relatedRequirementTitle: payReq?.title || 'Payment & refund workflow',
        confidenceLevel: 'Medium',
        confidenceScore: 58,
        riskLevel: 'High',
        simulation: {
          ifCorrect:
            'Checkout stays simple using standard Stripe Checkout webhooks and a straightforward refund queue.',
          ifIncorrect:
            'Multi-currency taxes, partial automated refunds, or dispute handling require extra third-party tooling and edge-case testing.',
          overallImpact:
            'Significant financial and compliance impact—unclear payment rules often cause launch delays or chargeback friction.',
          consequences: {
            cost: '+15–25% effort plus potential tax/compliance service fees.',
            time: 'Adds 3–6 days for webhook edge cases and accounting checks.',
            complexity: 'Higher integration complexity around idempotency and reconciliation.',
            scope: 'Introduces refund policies, credit memos, and tax settings pages.',
          },
        },
      })
    );
  }

  // 3. Hosting / deployment assumption
  const hostReq = findReqByKeyword(reqs, /host|deploy|domain|cloud|ssl/i);
  if (!/vercel|aws|azure|gcp|heroku|render|digitalocean/.test(combined)) {
    items.push(
      buildItem({
        title: 'Client-owned managed cloud hosting (zero legacy migration)',
        explanation:
          'Assuming deployment targets a modern managed platform (e.g., Render/Vercel + MongoDB Atlas) with no on-premise servers or legacy data imports.',
        rationale:
          'No hosting provider, DevOps constraints, or existing database migration details appeared in the client brief.',
        relatedRequirementId: hostReq?.id || '',
        relatedRequirementTitle: hostReq?.title || 'Hosting, deployment & domain ownership',
        confidenceLevel: 'High',
        confidenceScore: 80,
        riskLevel: 'Medium',
        simulation: {
          ifCorrect:
            'CI/CD deployment completes smoothly within a single day using standard environment variables and managed backups.',
          ifIncorrect:
            'On-premise corporate servers, VPNs, or legacy CSV/SQL migrations introduce DevOps friction outside normal feature work.',
          overallImpact:
            'Moderate delivery risk that typically surfaces right before launch if unconfirmed early.',
          consequences: {
            cost: '+5–15% if custom DevOps or data migration scripts are required.',
            time: 'Adds 2–4 days for environment provisioning and cutover.',
            complexity: 'Moderate jump if Docker/VPC or compliance hardening is needed.',
            scope: 'May add ETL migration scripts and infrastructure documentation.',
          },
        },
      })
    );
  }

  // 4. Platform / mobile responsiveness assumption
  const mobileReq = findReqByKeyword(reqs, /mobile|app|ios|android|responsive/i);
  items.push(
    buildItem({
      title: 'Responsive web application (no native iOS/Android binaries)',
      explanation:
        'Assuming Phase 1 delivers a mobile-friendly web interface accessible in browsers rather than App Store / Play Store native apps.',
      rationale:
        mobileReq
          ? 'Mobile usage was referenced vaguely without requesting native store deployment or offline device APIs.'
          : 'No native mobile platform requirement was specified in the original request.',
      relatedRequirementId: mobileReq?.id || '',
      relatedRequirementTitle: mobileReq?.title || 'Platform & device compatibility',
      confidenceLevel: 'High',
      confidenceScore: 86,
      riskLevel: /app|ios|android/.test(combined) ? 'Medium' : 'Low',
      simulation: {
        ifCorrect:
          'A single responsive React codebase serves desktop, tablet, and mobile browsers cleanly with rapid release cycles.',
        ifIncorrect:
          'Requiring native iOS/Android apps multiplies build, QA, and App Store review timelines.',
        overallImpact:
          /app|ios|android/.test(combined)
            ? 'Medium risk because casual mention of "app" can mean either web app or native mobile app.'
            : 'Low risk—responsive web is the standard baseline for the stated workflow.',
        consequences: {
          cost: 'Native apps can increase build cost by 60–100%.',
          time: 'Adds 3–6 weeks including store approvals if native is expected.',
          complexity: 'Shifts stack from single web app to cross-platform mobile + API.',
          scope: 'Adds push notifications, offline storage, and store listing deliverables.',
        },
      },
    })
  );

  // 5. Low-risk design asset assumption
  items.push(
    buildItem({
      title: 'Client supplies final copy, branding & sample data on time',
      explanation:
        'Assuming logos, brand colors, copywriting, and sample datasets are ready before development finishes so QA uses realistic content.',
      rationale:
        'Content creation or copywriting services were not requested as separate deliverables.',
      relatedRequirementId: '',
      relatedRequirementTitle: 'Content & launch readiness',
      confidenceLevel: 'High',
      confidenceScore: 84,
      riskLevel: 'Low',
      simulation: {
        ifCorrect:
          'UI polish and final QA proceed on schedule without placeholder rework.',
        ifIncorrect:
          'Delayed copy or assets can stall final sign-off and require layout adjustments after text lengths change.',
        overallImpact:
          'Low technical risk, mostly affecting final launch polish and sign-off timing.',
        consequences: {
          cost: 'Minimal direct engineering cost; possible copywriting add-on.',
          time: 'May slip final launch by 2–5 days waiting on approvals.',
          complexity: 'Low—primarily affects layout spacing and responsive checks.',
          scope: 'Clarifies that copywriting and photography are client-provided.',
        },
      },
    })
  );

  return items;
}

/**
 * Generates hidden assumptions and simulation impact scenarios using the
 * configured LLM API with strict structured JSON + Zod validation.
 */
export async function simulateAssumptionsWithLlm(project) {
  const reqSummary = (project.requirements || [])
    .map((r) => `- [${r.classification}] ${r.title}: ${r.description}`)
    .join('\n');

  const systemPrompt = [
    'You are BriefReady AI, a senior software risk & scoping strategist.',
    'Identify hidden assumptions buried in the client request and extracted requirements.',
    'For every assumption provide:',
    '- title, explanation, rationale (why this assumption was made), relatedRequirementTitle',
    '- confidenceLevel ("High" | "Medium" | "Low"), confidenceScore (0-100)',
    '- riskLevel ("Low" | "Medium" | "High")',
    '- simulation: { ifCorrect, ifIncorrect, overallImpact, consequences: { cost, time, complexity, scope } }',
    'Return JSON matching: { "assumptions": [ ... ] }',
  ].join('\n');

  const userPrompt = [
    `Project Name: ${project.name}`,
    `Category: ${project.category || 'Unspecified'}`,
    `Timeline: ${project.expectedTimeline || 'Not Decided'}`,
    '',
    "Client's Original Request:",
    project.originalRequest || '(none)',
    '',
    'Extracted Requirements:',
    reqSummary || '(none yet)',
  ].join('\n');

  const result = await generateStructuredJson({
    systemPrompt,
    userPrompt,
    schema: llmAssumptionsOutputSchema,
    temperature: 0.2,
    maxTokens: 2800,
  });

  return result.data.assumptions.map((raw) => {
    const matchedReq = (project.requirements || []).find(
      (r) =>
        raw.relatedRequirementTitle &&
        r.title.toLowerCase() === raw.relatedRequirementTitle.toLowerCase()
    );
    return buildItem({
      ...raw,
      relatedRequirementId: matchedReq?.id || '',
    });
  });
}
