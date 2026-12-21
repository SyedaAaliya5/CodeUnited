import crypto from 'node:crypto';
import { countWords, recalculateReadinessFromRequirements } from '../models/Project.js';
import { simulateDeterministicAssumptions } from './assumptionSimulator.js';
import { calculateProjectEstimation } from './estimationService.js';
import { buildFinalReport } from './finalReportService.js';
import {
  createHistoryEntry,
  extractDeterministicRequirements,
} from './requirementClassifier.js';
import { calculateProjectReadiness } from './readinessService.js';
import { computeRoadmapSummary, generateProjectRoadmap } from './roadmapService.js';

const DEMO_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_DEMO_SESSIONS = 200;

const demoSessions = new Map();

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [id, session] of demoSessions.entries()) {
    if (now - session.lastAccessedAt > DEMO_TTL_MS) {
      demoSessions.delete(id);
    }
  }
  while (demoSessions.size > MAX_DEMO_SESSIONS) {
    const oldestKey = demoSessions.keys().next().value;
    demoSessions.delete(oldestKey);
  }
}

function buildUserJson(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    termsAccepted: true,
    isEmailVerified: true,
    profileCompleted: user.profileCompleted,
    isDemo: true,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function createSampleProjects() {
  const now = Date.now();
  const daysAgo = (days) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();

  const reqVelour = `Hi team,
We're launching Velour, an online clothing brand focused on minimalist essentials.
We need a clean, modern website where shoppers can browse collections, filter by size and color, and pay online using Stripe or Apple Pay.
Customers should be able to track their order status and request returns within 14 days.
Our marketing lead also wants to update homepage banners and product drops without calling a developer.
We're hoping to go live in about a month for our autumn drop. Maybe we'll also do a loyalty points app later.`;

  const velourRequirements = [
    {
      id: 'v-r1',
      title: 'Catalog browsing with size & color filters',
      description: 'Storefront pages allowing shoppers to filter clothing collections by size and color variants.',
      classification: 'Confirmed',
      evidenceQuote: 'shoppers can browse collections, filter by size and color',
      source: 'Original Request',
      confidenceLevel: 'High',
      confidenceScore: 95,
      priority: 'High',
      resolved: true,
      resolutionNote: '',
      resolvedAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      id: 'v-r2',
      title: 'Stripe & Apple Pay online checkout',
      description: 'Integrated payment checkout supporting Stripe cards and Apple Pay.',
      classification: 'Confirmed',
      evidenceQuote: 'pay online using Stripe or Apple Pay',
      source: 'Original Request',
      confidenceLevel: 'High',
      confidenceScore: 94,
      priority: 'High',
      resolved: true,
      resolutionNote: '',
      resolvedAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      id: 'v-r3',
      title: 'Order tracking & 14-day return requests',
      description: 'Customer-facing order status view plus return submission flow within 14 days of delivery.',
      classification: 'Confirmed',
      evidenceQuote: 'track their order status and request returns within 14 days',
      source: 'Original Request',
      confidenceLevel: 'High',
      confidenceScore: 89,
      priority: 'Medium',
      resolved: true,
      resolutionNote: '',
      resolvedAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      id: 'v-r4',
      title: 'Self-serve CMS for homepage banners & drops',
      description: 'Marketing wants to edit banners and drops without developer help, but the CMS tool and role permissions are unspecified.',
      classification: 'Unclear',
      evidenceQuote:
        'marketing lead also wants to update homepage banners and product drops without calling a developer',
      source: 'Original Request',
      confidenceLevel: 'Medium',
      confidenceScore: 62,
      priority: 'Medium',
      resolved: false,
      resolutionNote: '',
      resolvedAt: null,
      updatedAt: daysAgo(4),
    },
    {
      id: 'v-r5',
      title: 'Loyalty points mobile app scope',
      description: 'Client mentioned a loyalty app "later"—clarify whether any API hooks or Phase 2 scoping are expected now.',
      classification: 'Unclear',
      evidenceQuote: "Maybe we'll also do a loyalty points app later.",
      source: 'Original Request',
      confidenceLevel: 'Low',
      confidenceScore: 48,
      priority: 'Low',
      resolved: false,
      resolutionNote: '',
      resolvedAt: null,
      updatedAt: daysAgo(4),
    },
    {
      id: 'v-r6',
      title: 'Shipping zones, taxes & refund automation',
      description: 'No mention of domestic vs international shipping rates, tax rules, or manual vs automatic return refunds.',
      classification: 'Missing',
      evidenceQuote: '',
      source: 'Gap Analysis',
      confidenceLevel: 'High',
      confidenceScore: 91,
      priority: 'High',
      resolved: false,
      resolutionNote: '',
      resolvedAt: null,
      updatedAt: daysAgo(5),
    },
    {
      id: 'v-r7',
      title: 'Product catalog size (SKU count) & inventory source',
      description: 'Missing total SKU estimate and whether inventory syncs with an external ERP or manual admin panel.',
      classification: 'Missing',
      evidenceQuote: '',
      source: 'Gap Analysis',
      confidenceLevel: 'High',
      confidenceScore: 87,
      priority: 'Medium',
      resolved: false,
      resolutionNote: '',
      resolvedAt: null,
      updatedAt: daysAgo(5),
    },
  ];

  const velourAssumptions = simulateDeterministicAssumptions({
    name: 'Velour Apparel E-Commerce Store',
    originalRequest: reqVelour,
    additionalContext: 'Brand guidelines and product photography are already prepared in Figma.',
    requirements: velourRequirements,
  });
  // Mark one Low-risk assumption pre-confirmed to demonstrate live tracking
  if (velourAssumptions.length > 0) {
    const lowItem = velourAssumptions.find((a) => a.riskLevel === 'Low');
    if (lowItem) {
      lowItem.status = 'confirmed';
      lowItem.userNote = 'Confirmed during kickoff—brand assets are already ready in Figma.';
    }
  }
  const velourEstimation = calculateProjectEstimation(
    {
      name: 'Velour Apparel E-Commerce Store',
      category: 'Web Development',
      projectType: 'Team',
      originalRequest: reqVelour,
      additionalContext: 'Brand guidelines and product photography are already prepared in Figma.',
      requirements: velourRequirements,
      assumptions: velourAssumptions,
    },
    { hourlyRateInr: 1400, teamSize: 3, selectedScenario: 'recommended' },
    'demo-calculator'
  );
  const velourRoadmap = generateProjectRoadmap({
    name: 'Velour Apparel E-Commerce Store',
    requirements: velourRequirements,
    assumptions: velourAssumptions,
    estimation: velourEstimation,
  });
  // Seed realistic progress & one overdue task to showcase tracker + delay detection
  if (velourRoadmap.phases[1]?.tasks[0]) {
    velourRoadmap.phases[1].tasks[0].status = 'In Progress';
    velourRoadmap.phases[1].tasks[0].assignee = 'Meera (UI/UX)';
    velourRoadmap.phases[1].tasks[0].deadline = daysAgo(2).slice(0, 10);
  }
  if (velourRoadmap.phases[2]?.tasks[0]) {
    velourRoadmap.phases[2].tasks[0].assignee = 'Aarav (Frontend)';
  }
  velourRoadmap.summary = computeRoadmapSummary(velourRoadmap);
  const velourReadinessObj = calculateProjectReadiness(
    {
      name: 'Velour Apparel E-Commerce Store',
      category: 'Web Development',
      originalRequest: reqVelour,
      requirements: velourRequirements,
      assumptions: velourAssumptions,
      estimation: velourEstimation,
      roadmap: velourRoadmap,
    },
    {
      // Seed realistic earlier snapshot so Previous vs Current comparison shines right away
      previousReadiness: {
        score: 54,
        level: 'Needs Improvement',
        scoreHistory: [
          {
            score: 54,
            level: 'Needs Improvement',
            trigger: 'initial_intake',
            recordedAt: daysAgo(5),
          },
        ],
      },
      trigger: 'full_evaluation',
      generatedBy: 'demo-evaluator',
    }
  );
  const velourReadiness = {
    readinessScore: velourReadinessObj.score,
    readinessStatus: velourReadinessObj.level,
  };
  const velourReport = buildFinalReport(
    {
      name: 'Velour Apparel E-Commerce Store',
      clientName: 'Velour Studio',
      category: 'Web Development',
      projectType: 'Team',
      expectedTimeline: '1 Month',
      originalRequest: reqVelour,
      requestWordCount: countWords(reqVelour),
      additionalContext: 'Brand guidelines and product photography are already prepared in Figma.',
      requirements: velourRequirements,
      assumptions: velourAssumptions,
      estimation: velourEstimation,
      roadmap: velourRoadmap,
      readiness: velourReadinessObj,
      readinessScore: velourReadinessObj.score,
      readinessStatus: velourReadinessObj.level,
    },
    { generatedBy: 'demo-compiler' }
  );

  const velourHistory = [
    {
      id: 'vh-2',
      requirementId: 'v-r2',
      requirementTitle: 'Stripe & Apple Pay online checkout',
      action: 'reclassified',
      previousClassification: 'Unclear',
      nextClassification: 'Confirmed',
      note: 'Client confirmed Stripe merchant account is active.',
      changedBy: 'Aarav Mehta',
      changedAt: daysAgo(3),
    },
    {
      id: 'vh-1',
      requirementId: 'v-r6',
      requirementTitle: 'Shipping zones, taxes & refund automation',
      action: 'extracted',
      previousClassification: '',
      nextClassification: 'Missing',
      note: 'Flagged by initial requirement extraction as a critical gap.',
      changedBy: 'BriefReady Demo Classifier',
      changedAt: daysAgo(5),
    },
  ];

  const reqCalmNest = `Hello,
Our pilates studio (CalmNest) needs a booking website. Right now clients message us on Instagram and it's getting hard to manage.
Clients should pick a class slot, pay a small deposit to confirm, and receive automatic email reminders.
I have 3 instructors who need to see who booked their sessions.
Not sure yet about monthly membership plans or gift cards—maybe include them if it's simple.
Would love something warm, calm, and easy to use on mobile.`;

  const calmNestRequirements = [
    {
      id: 'c-r1',
      title: 'Class slot picker & deposit booking flow',
      description: 'Mobile-friendly schedule allowing clients to choose a slot and pay a deposit to reserve.',
      classification: 'Confirmed',
      evidenceQuote: 'pick a class slot, pay a small deposit to confirm',
      source: 'Original Request',
      confidenceLevel: 'High',
      confidenceScore: 93,
      priority: 'High',
      resolved: true,
      resolutionNote: '',
      resolvedAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      id: 'c-r2',
      title: 'Automated booking & reminder emails',
      description: 'Send instant confirmation and scheduled class reminder emails automatically.',
      classification: 'Confirmed',
      evidenceQuote: 'receive automatic email reminders',
      source: 'Original Request',
      confidenceLevel: 'High',
      confidenceScore: 90,
      priority: 'High',
      resolved: true,
      resolutionNote: '',
      resolvedAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      id: 'c-r3',
      title: 'Instructor session roster access (3 instructors)',
      description: 'Client mentions 3 instructors viewing bookings, but did not clarify individual logins vs shared link.',
      classification: 'Unclear',
      evidenceQuote: '3 instructors who need to see who booked their sessions',
      source: 'Original Request',
      confidenceLevel: 'Medium',
      confidenceScore: 60,
      priority: 'Medium',
      resolved: false,
      resolutionNote: '',
      resolvedAt: null,
      updatedAt: daysAgo(3),
    },
    {
      id: 'c-r4',
      title: 'Monthly membership plans & gift cards',
      description: 'Tentatively mentioned ("if it\'s simple"); recurring billing significantly impacts scope.',
      classification: 'Unclear',
      evidenceQuote:
        "Not sure yet about monthly membership plans or gift cards—maybe include them if it's simple.",
      source: 'Original Request',
      confidenceLevel: 'Low',
      confidenceScore: 42,
      priority: 'Low',
      resolved: false,
      resolutionNote: '',
      resolvedAt: null,
      updatedAt: daysAgo(3),
    },
    {
      id: 'c-r5',
      title: 'Deposit cancellation & no-show policy',
      description: 'Cancellation cutoff window and refund vs studio credit rules were not provided.',
      classification: 'Missing',
      evidenceQuote: '',
      source: 'Gap Analysis',
      confidenceLevel: 'High',
      confidenceScore: 92,
      priority: 'High',
      resolved: false,
      resolutionNote: '',
      resolvedAt: null,
      updatedAt: daysAgo(3),
    },
  ];

  const calmNestAssumptions = simulateDeterministicAssumptions({
    name: 'CalmNest Studio Booking Portal',
    originalRequest: reqCalmNest,
    additionalContext: 'Owner currently uses Instagram DMs and a shared Google Calendar.',
    requirements: calmNestRequirements,
  });
  const calmNestEstimation = calculateProjectEstimation(
    {
      name: 'CalmNest Studio Booking Portal',
      category: 'UI/UX Design',
      projectType: 'Individual',
      originalRequest: reqCalmNest,
      additionalContext: 'Owner currently uses Instagram DMs and a shared Google Calendar.',
      requirements: calmNestRequirements,
      assumptions: calmNestAssumptions,
    },
    { hourlyRateInr: 1000, teamSize: 1, selectedScenario: 'recommended' },
    'demo-calculator'
  );
  const calmNestRoadmap = generateProjectRoadmap({
    name: 'CalmNest Studio Booking Portal',
    requirements: calmNestRequirements,
    assumptions: calmNestAssumptions,
    estimation: calmNestEstimation,
  });
  const calmNestReadinessObj = calculateProjectReadiness(
    {
      name: 'CalmNest Studio Booking Portal',
      category: 'UI/UX Design',
      originalRequest: reqCalmNest,
      requirements: calmNestRequirements,
      assumptions: calmNestAssumptions,
      estimation: calmNestEstimation,
      roadmap: calmNestRoadmap,
    },
    {
      previousReadiness: {
        score: 48,
        level: 'Needs Improvement',
        scoreHistory: [
          {
            score: 48,
            level: 'Needs Improvement',
            trigger: 'initial_intake',
            recordedAt: daysAgo(3),
          },
        ],
      },
      trigger: 'full_evaluation',
      generatedBy: 'demo-evaluator',
    }
  );
  const calmNestReadiness = {
    readinessScore: calmNestReadinessObj.score,
    readinessStatus: calmNestReadinessObj.level,
  };
  const calmNestReport = buildFinalReport(
    {
      name: 'CalmNest Studio Booking Portal',
      clientName: 'CalmNest Pilates',
      category: 'UI/UX Design',
      projectType: 'Individual',
      expectedTimeline: '1–2 Weeks',
      originalRequest: reqCalmNest,
      requestWordCount: countWords(reqCalmNest),
      additionalContext: 'Owner currently uses Instagram DMs and a shared Google Calendar.',
      requirements: calmNestRequirements,
      assumptions: calmNestAssumptions,
      estimation: calmNestEstimation,
      roadmap: calmNestRoadmap,
      readiness: calmNestReadinessObj,
      readinessScore: calmNestReadinessObj.score,
      readinessStatus: calmNestReadinessObj.level,
    },
    { generatedBy: 'demo-compiler' }
  );

  const calmNestHistory = [
    {
      id: 'ch-1',
      requirementId: 'c-r5',
      requirementTitle: 'Deposit cancellation & no-show policy',
      action: 'extracted',
      previousClassification: '',
      nextClassification: 'Missing',
      note: 'No refund or cancellation policy found in original message.',
      changedBy: 'BriefReady Demo Classifier',
      changedAt: daysAgo(3),
    },
  ];

  const reqFinTrack = `We have a messy Google Sheet of weekly startup expenses and vendor invoices.
Need a lightweight internal dashboard where finance can upload CSVs, see monthly spend by category, and flag duplicate bills.
No login system mentioned yet—just wondering if two founders can share it securely.`;

  return [
    {
      id: 'demo-proj-velour',
      name: 'Velour Apparel E-Commerce Store',
      clientName: 'Velour Studio',
      originalRequest: reqVelour,
      requestWordCount: countWords(reqVelour),
      category: 'Web Development',
      projectType: 'Team',
      expectedTimeline: '1 Month',
      additionalContext: 'Brand guidelines and product photography are already prepared in Figma.',
      analysisStatus: 'completed',
      status: 'completed',
      readinessScore: velourReadiness.readinessScore,
      readinessStatus: velourReadiness.readinessStatus,
      briefSaved: true,
      requirements: velourRequirements,
      assumptions: velourAssumptions,
      estimation: velourEstimation,
      roadmap: velourRoadmap,
      readiness: velourReadinessObj,
      finalReport: velourReport,
      classificationHistory: velourHistory,
      submittedAt: daysAgo(6),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(2),
      analysis: {
        isDemoSample: true,
        summary:
          'Well-scoped e-commerce launch with clear storefront, checkout, and tracking needs. Resolve the 2 missing shipping/SKU gaps and 2 unclear CMS/loyalty questions to lock Phase 1.',
        skillMatch: {
          score: 92,
          summary: 'Strong overlap with your React, Node.js, MongoDB, and UI/UX Design skills.',
          breakdown: [
            { skill: 'React', match: 96, note: 'Storefront, filters & checkout UI' },
            { skill: 'Node.js & MongoDB', match: 90, note: 'Orders, catalog & return workflow' },
            { skill: 'UI/UX Design', match: 88, note: 'Minimalist responsive brand experience' },
            { skill: 'Native Mobile App', match: 42, note: 'Deferred to Phase 2 (Out of Scope)' },
          ],
        },
        requirements: velourRequirements,
        assumptions: [
          'Inventory counts are managed manually inside the admin dashboard (no external ERP sync).',
          'Shipping carrier rates use flat-rate zones rather than live DHL/FedEx API quotes.',
          'All checkout transactions operate in a single currency for the initial autumn launch.',
        ],
        risks: [
          {
            title: '1-month launch timeline is tight with custom CMS',
            severity: 'Medium',
            impact: 'Timeline',
            mitigation: 'Use a lightweight headless CMS or scoped banner editor for Phase 1.',
          },
          {
            title: 'Return policy automation rules are unspecified',
            severity: 'Medium',
            impact: 'Scope',
            mitigation: 'Confirm manual approval vs automatic refund handling before sprint 1.',
          },
          {
            title: 'Apple Pay domain verification requires production HTTPS setup',
            severity: 'Low',
            impact: 'Technical',
            mitigation: 'Complete Stripe Apple Pay domain verification at least 1 week before launch.',
          },
        ],
        smartQuestions: [
          'Are returns refunded automatically upon request, or reviewed manually by your team first?',
          'How many SKUs and product collections will be included in the autumn drop?',
          'Do you need international shipping zones, tax calculation, or multi-currency pricing at launch?',
        ],
        deliverables: [
          'Responsive storefront with collection filtering and product detail pages',
          'Secure Stripe Checkout & Apple Pay integration with order confirmation emails',
          'Customer order-tracking lookup and 14-day return request form',
          'Lightweight banner & product drop editor for the marketing team',
          'Launch QA checklist and deployment documentation',
        ],
      },
    },
    {
      id: 'demo-proj-calmnest',
      name: 'CalmNest Studio Booking Portal',
      clientName: 'CalmNest Pilates',
      originalRequest: reqCalmNest,
      requestWordCount: countWords(reqCalmNest),
      category: 'UI/UX Design',
      projectType: 'Individual',
      expectedTimeline: '1–2 Weeks',
      additionalContext: 'Owner currently uses Instagram DMs and a shared Google Calendar.',
      analysisStatus: 'completed',
      status: 'completed',
      readinessScore: calmNestReadiness.readinessScore,
      readinessStatus: calmNestReadiness.readinessStatus,
      briefSaved: true,
      requirements: calmNestRequirements,
      assumptions: calmNestAssumptions,
      estimation: calmNestEstimation,
      roadmap: calmNestRoadmap,
      readiness: calmNestReadinessObj,
      finalReport: calmNestReport,
      classificationHistory: calmNestHistory,
      submittedAt: daysAgo(4),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
      analysis: {
        isDemoSample: true,
        summary:
          'Strong core booking workflow with clear pain points. Clarifying deposit refunds and deferring memberships keeps delivery inside 2 weeks.',
        skillMatch: {
          score: 86,
          summary: 'Well-aligned with your UI/UX Design, Figma, React, and SQL/MongoDB skills.',
          breakdown: [
            { skill: 'Figma & UI/UX Design', match: 95, note: 'Mobile-first calm booking flow' },
            { skill: 'React', match: 92, note: 'Schedule picker & instructor roster view' },
            { skill: 'Payments & Deposits', match: 78, note: 'Requires refund rule clarity' },
          ],
        },
        requirements: calmNestRequirements,
        assumptions: [
          'Instructors receive read-only roster views rather than full schedule-editing permissions.',
          'Each class has a fixed participant capacity set once during initial setup.',
        ],
        risks: [
          {
            title: 'Recurring memberships significantly expand billing complexity',
            severity: 'High',
            impact: 'Scope & Cost',
            mitigation: 'Propose memberships and gift cards as a separate Phase 2 add-on.',
          },
          {
            title: 'Missing cancellation and no-show deposit rules',
            severity: 'Medium',
            impact: 'Operations',
            mitigation: 'Confirm cutoff window (e.g., 24 hours) prior to building payment flow.',
          },
        ],
        smartQuestions: [
          'If a client cancels inside 24 hours, should the deposit be forfeited or credited?',
          'Do the 3 instructors need individual logins, or one shared studio roster link?',
          'Should memberships and gift cards move to Phase 2 so booking launches in 2 weeks?',
        ],
        deliverables: [
          'Mobile-first class schedule and booking UI design in Figma',
          'Deposit checkout flow with booking confirmation & 24h reminder emails',
          'Instructor roster view showing booked attendees per class',
          'Clear Phase 2 scope boundary covering memberships and gift cards',
        ],
      },
    },
    {
      id: 'demo-proj-fintrack',
      name: 'FinTrack Weekly Expense Dashboard',
      clientName: 'FinTrack Internal',
      originalRequest: reqFinTrack,
      requestWordCount: countWords(reqFinTrack),
      category: 'Data Analysis',
      projectType: 'Not Decided',
      expectedTimeline: '1–2 Weeks',
      additionalContext: 'Founders shared one sample anonymized CSV schema.',
      analysisStatus: 'pending',
      status: 'pending_analysis',
      readinessScore: null,
      readinessStatus: '',
      briefSaved: false,
      requirements: [],
      assumptions: [],
      estimation: null,
      roadmap: null,
      readiness: null,
      finalReport: null,
      classificationHistory: [],
      submittedAt: daysAgo(1),
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      analysis: null,
    },
    {
      id: 'demo-proj-clinic',
      name: 'Neighborhood Clinic App Idea',
      clientName: 'Oakridge Health',
      originalRequest:
        'Interested in a simple patient check-in and appointment reminder portal for two reception desks.',
      requestWordCount: 15,
      category: 'Mobile App Development',
      projectType: 'Not Decided',
      expectedTimeline: 'More Than a Month',
      additionalContext: '',
      analysisStatus: 'draft',
      status: 'draft',
      readinessScore: null,
      readinessStatus: '',
      briefSaved: false,
      requirements: [],
      assumptions: [],
      estimation: null,
      roadmap: null,
      readiness: null,
      finalReport: null,
      classificationHistory: [],
      submittedAt: null,
      createdAt: daysAgo(0.5),
      updatedAt: daysAgo(0.5),
      analysis: null,
    },
  ];
}

function createSampleProfile() {
  return {
    id: 'demo-profile-1',
    userId: 'demo-user-1',
    skills: [
      { name: 'React', category: 'Development', proficiency: 'Advanced', isCustom: false },
      { name: 'Node.js', category: 'Development', proficiency: 'Intermediate', isCustom: false },
      { name: 'MongoDB', category: 'Development', proficiency: 'Intermediate', isCustom: false },
      { name: 'UI/UX Design', category: 'Design', proficiency: 'Advanced', isCustom: false },
      { name: 'Figma', category: 'Design', proficiency: 'Intermediate', isCustom: false },
      { name: 'Python', category: 'Data and AI', proficiency: 'Intermediate', isCustom: false },
      { name: 'SQL', category: 'Development', proficiency: 'Intermediate', isCustom: false },
    ],
    tools: [
      { name: 'VS Code', isCustom: false },
      { name: 'Git', isCustom: false },
      { name: 'GitHub', isCustom: false },
      { name: 'Figma', isCustom: false },
      { name: 'Postman', isCustom: false },
      { name: 'MongoDB', isCustom: false },
    ],
    experienceLevel: '3–5 years',
    bio: 'Full-stack freelancer focused on turning ambiguous client ideas into calm, dependable web products.',
    interests: ['Web Applications', 'SaaS Dashboards', 'AI & Automation'],
    preferredProjectType: 'Both',
    completionPercentage: 100,
    isComplete: true,
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoSession() {
  pruneExpiredSessions();
  const sessionId = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  const user = {
    id: `demo-user-${sessionId.slice(0, 8)}`,
    name: 'Aarav Mehta',
    email: 'demo@briefready.ai',
    role: 'user',
    profileCompleted: true,
    isEmailVerified: true,
    isDemo: true,
    createdAt: nowIso,
    updatedAt: nowIso,
    toJSON() {
      return buildUserJson(this);
    },
  };

  const session = {
    sessionId,
    createdAt: Date.now(),
    lastAccessedAt: Date.now(),
    user,
    profile: { ...createSampleProfile(), userId: user.id },
    projects: createSampleProjects(),
    idempotencyMap: new Map(),
  };

  demoSessions.set(sessionId, session);
  return session;
}

export function getDemoSession(sessionId) {
  if (!sessionId) return null;
  const session = demoSessions.get(sessionId);
  if (!session) return null;
  if (Date.now() - session.lastAccessedAt > DEMO_TTL_MS) {
    demoSessions.delete(sessionId);
    return null;
  }
  session.lastAccessedAt = Date.now();
  return session;
}

export function deleteDemoSession(sessionId) {
  if (sessionId) {
    demoSessions.delete(sessionId);
  }
}

/**
 * Returns only the count of currently active demo sessions (no private session data).
 */
export function getActiveDemoSessionCount() {
  pruneExpiredSessions();
  return demoSessions.size;
}

/**
 * Generates a deterministic, quote-backed sample analysis (including Confirmed,
 * Unclear, and Missing requirements + history) for a DEMO project ONLY.
 */
export function buildDemoProjectAnalysis(project) {
  const requirements = extractDeterministicRequirements(project);
  const assumptions = simulateDeterministicAssumptions({
    ...project,
    requirements,
  });
  const { readinessScore, readinessStatus } = recalculateReadinessFromRequirements(
    requirements,
    assumptions
  );
  const estimation = calculateProjectEstimation(
    { ...project, requirements, assumptions },
    {},
    'demo-calculator'
  );
  const roadmap = generateProjectRoadmap({
    ...project,
    requirements,
    assumptions,
    estimation,
  });
  const readiness = calculateProjectReadiness(
    { ...project, requirements, assumptions, estimation, roadmap },
    { trigger: 'demo_analysis', generatedBy: 'demo-evaluator' }
  );
  const finalReport = buildFinalReport(
    {
      ...project,
      requirements,
      assumptions,
      estimation,
      roadmap,
      readiness,
      readinessScore: readiness.score,
      readinessStatus: readiness.level,
    },
    { generatedBy: 'demo-compiler' }
  );
  const historyEntries = requirements.map((item) =>
    createHistoryEntry({
      requirementId: item.id,
      requirementTitle: item.title,
      action: 'extracted',
      previousClassification: '',
      nextClassification: item.classification,
      note: 'Extracted from client request during Demo Analysis.',
      changedBy: 'BriefReady Demo Classifier',
    })
  );

  return {
    isDemoSample: true,
    summary:
      'Sample Demo Mode preview generated deterministically from your submitted text. Review Confirmed, Unclear, and Missing items below and update classifications or resolve gaps directly.',
    skillMatch: {
      score: project.category === 'Web Development' ? 91 : 80,
      summary: 'Matched against the demo profile skills (React, Node.js, MongoDB, UI/UX, Python, SQL).',
      breakdown: [
        { skill: 'React & UI', match: 92, note: 'Primary interface delivery' },
        { skill: 'Backend & Data', match: 84, note: 'API, storage & workflow logic' },
        { skill: 'Scope Clarity', match: readinessScore ?? 60, note: 'Synced with requirement classifications' },
      ],
    },
    requirements,
    assumptions: [
      'Initial release prioritizes a responsive web application unless native apps are explicitly approved.',
      'Existing brand assets, copy, and sample data are supplied by the client prior to development.',
      'No legacy database migration is included unless documented in the final signed brief.',
    ],
    risks: [
      {
        title: 'Unresolved Missing/Unclear items increase rework risk',
        severity: requirements.some((r) => r.classification === 'Missing') ? 'High' : 'Medium',
        impact: 'Scope & Cost',
        mitigation: 'Work through the Missing Information Checklist before quoting or starting build.',
      },
      {
        title: 'Open scope boundaries could extend delivery',
        severity: 'Medium',
        impact: 'Timeline',
        mitigation: 'Separate Phase 1 Confirmed items from optional enhancements before kickoff.',
      },
    ],
    smartQuestions: [
      'Who are the primary user roles, and what should each role be allowed to view or edit?',
      'Which single feature must work on day one for this launch to count as a success?',
      'Are there any existing tools, spreadsheets, or APIs this project must connect to?',
    ],
    deliverables: [
      `Confirmed project brief for ${project.name}`,
      'Prioritized Phase 1 deliverables checklist with explicit exclusions',
      'Core responsive UI flows and backend data schema',
      'QA verification and handoff documentation',
    ],
    __meta: {
      score: readiness.score,
      readinessStatus: readiness.level,
      requirements,
      assumptions,
      estimation,
      roadmap,
      readiness,
      finalReport,
      historyEntries,
    },
  };
}
