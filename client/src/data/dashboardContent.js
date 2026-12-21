import {
  FileQuestion,
  FileText,
  FolderKanban,
  HelpCircle,
  Layers,
  LayoutDashboard,
  PlusCircle,
  ReceiptText,
  SearchCheck,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCog,
  CreditCard,
} from 'lucide-react';

export const SIDEBAR_NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'New Project Analysis', to: '/projects/new', icon: PlusCircle },
  { label: 'My Projects', to: '/projects', icon: FolderKanban },
  { label: 'Project Briefs', to: '/briefs', icon: FileText },
  { label: 'Subscription & Billing', to: '/billing', icon: CreditCard },
  { label: 'Profile Settings', to: '/profile-setup', icon: UserCog },
  { label: 'Security & 2FA', to: '/settings/security', icon: ShieldCheck },
  { label: 'Help and Support', to: '/help', icon: HelpCircle },
];

export const ADMIN_NAV_ITEM = {
  label: 'Admin Dashboard',
  to: '/admin',
  icon: Shield,
};

export const QUICK_ACCESS_TOOLS = [
  {
    slug: 'requirement-classification',
    title: 'Requirement Classification',
    description:
      'Sort raw client statements into must-haves, nice-to-haves, open questions, and out-of-scope asks.',
    icon: SearchCheck,
    category: 'Analysis',
  },
  {
    slug: 'ai-assumption-simulator',
    title: 'AI Assumption Simulator',
    description:
      'Preview the risky assumptions your team would have to make if a client request stayed vague.',
    icon: Sparkles,
    category: 'Analysis',
  },
  {
    slug: 'skill-to-scope-matching',
    title: 'Skill-to-Scope Matching',
    description:
      'Compare incoming project scope against your saved skills, tools, and proficiency levels.',
    icon: Layers,
    category: 'Matching',
  },
  {
    slug: 'impact-and-risk-analysis',
    title: 'Impact and Risk Analysis',
    description:
      'Spot timeline, complexity, integration, and scope-creep risks before quoting or starting work.',
    icon: ShieldAlert,
    category: 'Risk',
  },
  {
    slug: 'smart-question-generator',
    title: 'Smart Question Generator',
    description:
      'Generate prioritized, client-friendly clarification questions to resolve high-impact gaps fast.',
    icon: FileQuestion,
    category: 'Clarification',
  },
  {
    slug: 'project-brief-generator',
    title: 'Project Brief Generator',
    description:
      'Convert confirmed requirements into a clear, shareable project brief with deliverables and exclusions.',
    icon: ReceiptText,
    category: 'Planning',
  },
];

export function getInitials(name = '') {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'BR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
