export const PROFICIENCY_LEVELS = [
  'Not started',
  'Beginner',
  'Developing',
  'Proficient',
  'Advanced',
] as const;

export type ProficiencyLevel = (typeof PROFICIENCY_LEVELS)[number];

export const PROFICIENCY_RANK: Record<ProficiencyLevel, number> = {
  'Not started': 0,
  Beginner: 1,
  Developing: 2,
  Proficient: 3,
  Advanced: 4,
};

export const SKILL_CATEGORIES = [
  'technical',
  'business',
  'communication',
  'leadership',
  'tools',
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const SKILL_SOURCES = [
  'self_reported',
  'gemini_inferred',
  'resume_imported',
] as const;

export type SkillSource = (typeof SKILL_SOURCES)[number];

export const EXPERIENCE_TYPES = [
  'internship',
  'club',
  'leadership',
  'volunteering',
  'hackathon',
  'project',
  'entrepreneurship',
  'achievement',
] as const;

export type ExperienceType = (typeof EXPERIENCE_TYPES)[number];

export const LEARNING_STYLES = [
  'hands_on_projects',
  'structured_courses',
  'reading_case_studies',
  'mentorship_and_peer',
  'blended',
] as const;

export type LearningStyle = (typeof LEARNING_STYLES)[number];

export const PRIORITY_LEVELS = ['High', 'Medium', 'Low'] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const GAP_LEVELS = [
  'None',
  'Small',
  'Moderate',
  'Significant',
  'Critical',
] as const;
export type GapLevel = (typeof GAP_LEVELS)[number];

export const ROADMAP_PHASES = ['phase_1', 'phase_2', 'phase_3'] as const;
export type RoadmapPhaseKey = (typeof ROADMAP_PHASES)[number];

export const PROJECT_STATUSES = [
  'recommended',
  'interested',
  'in_progress',
  'completed',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_DIFFICULTIES = ['Starter', 'Intermediate', 'Stretch'] as const;
export type ProjectDifficulty = (typeof PROJECT_DIFFICULTIES)[number];

export const CAREER_CATEGORIES = [
  {
    category: 'Product & Strategy',
    roles: ['Product Manager', 'Product Operations Specialist', 'Associate Strategy Consultant'],
  },
  {
    category: 'Software & Data Engineering',
    roles: ['Software Engineer', 'Full-Stack Developer', 'Data Analyst', 'Machine Learning Engineer'],
  },
  {
    category: 'Design & Research',
    roles: ['UX Designer', 'UX Researcher', 'Product Designer'],
  },
  {
    category: 'Business & Growth',
    roles: ['Business Analyst', 'Growth Marketing Analyst', 'Startup Operations Associate'],
  },
] as const;

export function computeGapLevel(
  current: ProficiencyLevel,
  expected: ProficiencyLevel
): GapLevel {
  const diff = PROFICIENCY_RANK[expected] - PROFICIENCY_RANK[current];
  if (diff <= 0) return 'None';
  if (diff === 1) return 'Small';
  if (diff === 2) return 'Moderate';
  if (diff === 3) return 'Significant';
  return 'Critical';
}
