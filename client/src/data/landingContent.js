import {
  AlertTriangle,
  Clock,
  FileQuestion,
  GitBranch,
  Layers,
  ListChecks,
  MessageSquareMore,
  ReceiptText,
  Scale,
  SearchCheck,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';

export const BRAND = {
  name: 'BriefReady AI',
  tagline: 'Clarify first. Build with confidence.',
  description: 'From Vague Requests to Perfect Project Plans.',
};

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'About', href: '#about' },
];

export const PROBLEMS = [
  {
    icon: MessageSquareMore,
    title: 'Vague client briefs',
    description:
      'Messages like "build something clean and modern like Airbnb" leave goals, user roles, and edge cases open to guesswork.',
    impact: 'Ambiguous scope',
  },
  {
    icon: GitBranch,
    title: 'Unchecked scope creep',
    description:
      'When deliverables are never formally separated from nice-to-haves, small tweaks quietly turn into weeks of unpaid work.',
    impact: 'Margin erosion',
  },
  {
    icon: Clock,
    title: 'Costly back-and-forth',
    description:
      'Missing constraints discovered mid-sprint trigger rework, delayed milestones, and frustrated client conversations.',
    impact: 'Missed deadlines',
  },
  {
    icon: AlertTriangle,
    title: 'Hidden technical assumptions',
    description:
      'Integrations, hosting, data migration, and security requirements often go unspoken until launch week.',
    impact: 'Avoidable risk',
  },
];

export const SOLUTION_PILLARS = [
  {
    step: '01',
    title: 'Analyse',
    summary: 'Break raw messages down into structured signals.',
    description:
      'Paste an email, call transcript, or short note. BriefReady AI identifies explicit asks, hidden assumptions, technical risks, and missing context in seconds.',
    highlights: [
      'Automatic requirement classification',
      'Gap & assumption detection',
      'Effort and risk signal surfacing',
    ],
  },
  {
    step: '02',
    title: 'Clarify',
    summary: 'Ask only the questions that actually matter.',
    description:
      'Replace long discovery chains with focused, prioritized questions mapped directly to the gaps affecting timeline, budget, and architecture.',
    highlights: [
      'Context-aware smart questions',
      'Client-ready phrasing',
      'Decision & evidence tracking',
    ],
  },
  {
    step: '03',
    title: 'Plan',
    summary: 'Lock a build-ready brief before line one.',
    description:
      'Turn confirmed answers into a crisp project brief, deliverables checklist, and readiness score both your team and client can sign off on.',
    highlights: [
      'Structured project brief',
      'Clear deliverables & exclusions',
      'Shareable readiness baseline',
    ],
  },
];

/**
 * First 2 items are rendered as spotlight cards above the symmetrical 4 x 2 grid.
 */
export const FEATURES = [
  {
    id: 'project-readiness-score',
    title: 'Project Readiness Score',
    category: 'Readiness',
    description:
      'Get an instant 0–100 confidence score measuring how clearly scope, goals, constraints, and dependencies are defined before development begins.',
    icon: Target,
    featured: true,
    metric: 'Example: 84 / 100 Ready',
  },
  {
    id: 'ai-assumption-simulator',
    title: 'AI Assumption Simulator',
    category: 'Analysis',
    description:
      'Preview what your team would have to assume if a request stayed vague—and see exactly which decisions could derail timelines or budgets.',
    icon: Sparkles,
    featured: true,
    metric: 'Flags unstated defaults early',
  },
  {
    id: 'skill-to-scope-matching',
    title: 'Skill-to-Scope Matching',
    category: 'Planning',
    description:
      'Compare requested deliverables against your strengths and stack to spot unfamiliar work, specialist needs, or subcontracting requirements.',
    icon: Layers,
  },
  {
    id: 'requirement-classification',
    title: 'Requirement Classification',
    category: 'Analysis',
    description:
      'Automatically sort client statements into core features, nice-to-haves, open questions, constraints, and out-of-scope requests.',
    icon: SearchCheck,
  },
  {
    id: 'impact-and-risk-analysis',
    title: 'Impact and Risk Analysis',
    category: 'Risk',
    description:
      'Evaluate how ambiguities affect timeline, cost, security, and complexity so you can price realistically and plan sensible buffers.',
    icon: ShieldAlert,
  },
  {
    id: 'smart-question-generator',
    title: 'Smart Question Generator',
    category: 'Clarification',
    description:
      'Generate crisp, client-friendly follow-up questions prioritized by impact—ready to copy into an email or review call agenda.',
    icon: FileQuestion,
  },
  {
    id: 'project-brief-generator',
    title: 'Project Brief Generator',
    category: 'Planning',
    description:
      'Transform raw notes and clarified answers into a polished, structured project brief covering objectives, scope, milestones, and exclusions.',
    icon: ReceiptText,
  },
  {
    id: 'deliverables-checklist',
    title: 'Deliverables Checklist',
    category: 'Execution',
    description:
      'Convert approved requirements into concrete, verifiable deliverables so handoffs and sign-offs stay completely unambiguous.',
    icon: ListChecks,
  },
  {
    id: 'scope-change-detector',
    title: 'Scope Change Detector',
    category: 'Protection',
    description:
      'Compare new client requests against the original baseline brief to immediately highlight additions, drift, and change-order candidates.',
    icon: Scale,
  },
  {
    id: 'requirement-evidence-tracking',
    title: 'Requirement Evidence Tracking',
    category: 'Governance',
    description:
      'Link every requirement and decision back to the exact client message or note that introduced it—creating a dependable audit trail.',
    icon: TrendingUp,
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Paste the raw request',
    description:
      'Drop in a messy email thread, chat snippet, discovery note, or rough client wishlist—no formatting required.',
  },
  {
    number: '02',
    title: 'Review risks & assumptions',
    description:
      'See classified requirements, unspoken technical assumptions, skill alignment, and an initial readiness score.',
  },
  {
    number: '03',
    title: 'Clarify with smart questions',
    description:
      'Share prioritized follow-up questions with your client to resolve high-impact gaps before quoting or building.',
  },
  {
    number: '04',
    title: 'Export your locked brief',
    description:
      'Finalize a structured project plan with an itemized deliverables checklist and clear baseline for future changes.',
  },
];

export const BENEFITS = [
  {
    audience: 'For Independent Freelancers',
    headline: 'Quote with accuracy and protect every hour.',
    description:
      'Stop underpricing vague projects or eating surprise revisions. Enter kickoff calls looking prepared, structured, and senior.',
    points: [
      'Spot missing auth, payment, or CMS details before quoting',
      'Send crisp clarification questions in minutes, not hours',
      'Maintain a clear boundary between included scope and extras',
      'Present structured briefs that build immediate client trust',
    ],
  },
  {
    audience: 'For Small Dev Teams & Agencies',
    headline: 'Keep sales, product, and engineering aligned.',
    description:
      'Standardize how every new inquiry gets evaluated so nothing important slips between the first call and sprint one.',
    points: [
      'Consistent brief quality across every client and project lead',
      'Faster discovery handoffs from sales calls to developers',
      'Traceable requirement evidence when stakeholders change course',
      'Early visibility into technical risk and required team skills',
    ],
  },
];

export const PREVIEW_METRICS = [
  { label: 'Core Requirements', value: '6', tone: 'emerald' },
  { label: 'Open Assumptions', value: '3', tone: 'amber' },
  { label: 'Skill Match', value: '92%', tone: 'emerald' },
];

export const PREVIEW_REQUIREMENTS = [
  {
    text: 'Customer portal with booking calendar and email reminders',
    tag: 'Must Have',
    tone: 'emerald',
  },
  {
    text: 'Stripe deposits & cancellation refund policy',
    tag: 'Clarify',
    tone: 'amber',
  },
  {
    text: 'Multi-region native mobile app sync',
    tag: 'Out of Scope',
    tone: 'neutral',
  },
];

export const PREVIEW_QUESTIONS = [
  'Should cancellations inside 24 hours forfeit the deposit automatically?',
  'Do staff members need individual calendar logins or one shared view?',
];
