import type { StudentProfileInput } from '../../../shared/schemas/index.js';

export const SAMPLE_STUDENT_PROFILE: StudentProfileInput = {
  name: 'Aarav Mehta',
  currentEducation: 'Undergraduate (B.Tech / B.S.)',
  degree: 'Bachelor of Technology',
  specialization: 'Computer Science',
  university: 'State Institute of Technology',
  currentAcademicYear: '3rd Year (Junior)',
  graduationYear: '2027',
  primaryTargetRole: 'Product Manager',
  secondaryCareerInterests: ['Product Strategy', 'Startup Operations', 'Growth Analytics'],
  preferredIndustries: ['Technology', 'B2B SaaS', 'Developer Tools', 'FinTech'],
  preferredWorkType: 'Internship / Entry-Level Hybrid',
  longTermAmbitions:
    'Lead user-centric technology products from 0-to-1 discovery through launch and scale.',
  skills: [
    {
      id: 'sk-sample-1',
      name: 'Communication',
      category: 'communication',
      proficiency: 'Proficient',
      source: 'self_reported',
    },
    {
      id: 'sk-sample-2',
      name: 'Basic programming',
      category: 'technical',
      proficiency: 'Developing',
      source: 'self_reported',
    },
    {
      id: 'sk-sample-3',
      name: 'Team coordination',
      category: 'leadership',
      proficiency: 'Proficient',
      source: 'self_reported',
    },
    {
      id: 'sk-sample-4',
      name: 'Leadership',
      category: 'leadership',
      proficiency: 'Proficient',
      source: 'self_reported',
    },
    {
      id: 'sk-sample-5',
      name: 'Event management',
      category: 'business',
      proficiency: 'Proficient',
      source: 'self_reported',
    },
  ],
  leadershipExperience:
    'Coordinated campus technical fest logistics across 4 student committees and 30+ volunteers.',
  toolsAndPlatforms: ['Git', 'Python', 'Notion', 'Google Workspace', 'Figma (Basic)'],
  experiences: [
    {
      id: 'exp-sample-1',
      type: 'club',
      title: 'Events & Operations Coordinator',
      organization: 'Campus Entrepreneurship & Product Club',
      period: '2025 – Present',
      description:
        'Organized speaker sessions and startup pitch nights for 250+ students; managed cross-team timelines.',
    },
    {
      id: 'exp-sample-2',
      type: 'hackathon',
      title: 'Campus Smart Study Planner Prototype',
      organization: 'Annual University Hackathon',
      period: '2025',
      description:
        'Defined user problem scope, coordinated a 4-person developer team, and pitched the MVP demo.',
    },
  ],
  weeklyLearningHours: 10,
  preferredLearningStyle: 'hands_on_projects',
  currentLearningPriorities: [
    'Product strategy',
    'Startups & entrepreneurship',
    'User discovery & prioritization',
  ],
};
