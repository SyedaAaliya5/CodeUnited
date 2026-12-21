export const SKILL_CATEGORIES = [
  {
    name: 'Development',
    skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Python', 'Java', 'C', 'Node.js', 'SQL', 'MongoDB'],
  },
  {
    name: 'Design',
    skills: ['UI/UX Design', 'Figma', 'Canva', 'Graphic Design'],
  },
  {
    name: 'Data and AI',
    skills: ['Data Analysis', 'Machine Learning', 'Artificial Intelligence', 'NumPy', 'Pandas'],
  },
  {
    name: 'Other',
    skills: ['Content Writing', 'Digital Marketing', 'Project Management', 'Communication'],
  },
];

export const TOOL_OPTIONS = [
  'VS Code',
  'Git',
  'GitHub',
  'Figma',
  'Canva',
  'Postman',
  'MySQL',
  'MongoDB',
  'Jupyter Notebook',
  'Google Colab',
];

export const PROFICIENCY_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export const EXPERIENCE_LEVELS = [
  {
    value: 'Student / Fresher',
    description: 'Learning, building personal projects, or starting your first client work.',
  },
  {
    value: 'Less than 1 year',
    description: 'Early hands-on experience delivering small projects or internships.',
  },
  {
    value: '1–2 years',
    description: 'Comfortable owning scoped features and collaborating with clients.',
  },
  {
    value: '3–5 years',
    description: 'Experienced delivering end-to-end projects and estimating scope reliably.',
  },
  {
    value: 'More than 5 years',
    description: 'Senior practitioner guiding architecture, planning, and technical risk.',
  },
];

export const PROJECT_TYPES = [
  { value: 'Individual', label: 'Individual', hint: 'Solo freelance builds' },
  { value: 'Team', label: 'Team', hint: 'Collaborative team projects' },
  { value: 'Both', label: 'Both', hint: 'Open to solo and team work' },
];

export const SUGGESTED_INTERESTS = [
  'Web Applications',
  'SaaS Dashboards',
  'E-commerce',
  'AI & Automation',
  'Data Visualization',
  'Mobile UI',
  'API Development',
  'Brand & Design Systems',
];

/**
 * Mirrors server/src/models/UserProfile.js computeProfileCompletion so the live
 * indicator always matches the persisted score.
 */
export function calculateProfileCompletion({
  name = '',
  skills = [],
  tools = [],
  experienceLevel = '',
  bio = '',
  interests = [],
  preferredProjectType = '',
}) {
  let score = 0;

  if (name.trim().length >= 2) score += 15;
  if (skills.length > 0) score += 20;
  if (skills.length > 0 && skills.every((s) => PROFICIENCY_LEVELS.includes(s.proficiency))) {
    score += 20;
  }
  if (EXPERIENCE_LEVELS.some((e) => e.value === experienceLevel)) score += 15;
  if (tools.length > 0) score += 10;
  if (bio.trim().length > 0) score += 10;
  if (interests.length > 0) score += 5;
  if (PROJECT_TYPES.some((t) => t.value === preferredProjectType)) score += 5;

  return Math.min(100, score);
}
