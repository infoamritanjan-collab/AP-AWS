import { z } from 'zod';
import {
  EXPERIENCE_TYPES,
  GAP_LEVELS,
  LEARNING_STYLES,
  PRIORITY_LEVELS,
  PROFICIENCY_LEVELS,
  PROJECT_DIFFICULTIES,
  PROJECT_STATUSES,
  ROADMAP_PHASES,
  SKILL_CATEGORIES,
  SKILL_SOURCES,
} from '../types/index.js';

export const ProficiencySchema = z.enum(PROFICIENCY_LEVELS);
export const SkillCategorySchema = z.enum(SKILL_CATEGORIES);
export const SkillSourceSchema = z.enum(SKILL_SOURCES);
export const ExperienceTypeSchema = z.enum(EXPERIENCE_TYPES);
export const LearningStyleSchema = z.enum(LEARNING_STYLES);
export const PrioritySchema = z.enum(PRIORITY_LEVELS);
export const GapLevelSchema = z.enum(GAP_LEVELS);
export const RoadmapPhaseKeySchema = z.enum(ROADMAP_PHASES);
export const ProjectStatusSchema = z.enum(PROJECT_STATUSES);
export const ProjectDifficultySchema = z.enum(PROJECT_DIFFICULTIES);

export const SkillItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  category: SkillCategorySchema,
  proficiency: ProficiencySchema,
  source: SkillSourceSchema.default('self_reported'),
});

export const ExperienceItemSchema = z.object({
  id: z.string().min(1),
  type: ExperienceTypeSchema,
  title: z.string().trim().min(1).max(160),
  organization: z.string().trim().max(160).default(''),
  period: z.string().trim().max(80).default(''),
  description: z.string().trim().max(1000).default(''),
});

export const StudentProfileInputSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required').max(120),
  currentEducation: z.string().trim().max(120).default(''),
  degree: z.string().trim().max(120).default(''),
  specialization: z.string().trim().max(120).default(''),
  university: z.string().trim().max(160).default(''),
  currentAcademicYear: z.string().trim().max(60).default(''),
  graduationYear: z.string().trim().max(20).default(''),

  primaryTargetRole: z
    .string()
    .trim()
    .min(1, 'Primary target role is required')
    .max(120),
  secondaryCareerInterests: z.array(z.string().trim().min(1).max(100)).default([]),
  preferredIndustries: z.array(z.string().trim().min(1).max(100)).default([]),
  preferredWorkType: z.string().trim().max(100).default(''),
  longTermAmbitions: z.string().trim().max(1000).default(''),

  skills: z.array(SkillItemSchema).default([]),
  leadershipExperience: z.string().trim().max(1200).default(''),
  toolsAndPlatforms: z.array(z.string().trim().min(1).max(80)).default([]),

  experiences: z.array(ExperienceItemSchema).default([]),

  weeklyLearningHours: z.coerce
    .number()
    .int()
    .min(1, 'Weekly learning hours must be at least 1')
    .max(60, 'Weekly learning hours cannot exceed 60')
    .default(10),
  preferredLearningStyle: LearningStyleSchema.default('blended'),
  currentLearningPriorities: z.array(z.string().trim().min(1).max(120)).default([]),
});

export const StudentProfileSchema = StudentProfileInputSchema.extend({
  id: z.string(),
  completionPercentage: z.number().int().min(0).max(100),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// Resume Analysis Schemas
export const ResumeDetectedSkillSchema = z.object({
  name: z.string().trim().min(1),
  category: SkillCategorySchema,
  suggestedProficiency: ProficiencySchema,
  evidence: z.string().trim(),
});

export const ResumeDetectedExperienceSchema = z.object({
  type: ExperienceTypeSchema,
  title: z.string().trim().min(1),
  organization: z.string().trim().default(''),
  period: z.string().trim().default(''),
  description: z.string().trim().default(''),
});

export const ResumeAIOutputSchema = z.object({
  detectedEducation: z.object({
    currentEducation: z.string().default(''),
    degree: z.string().default(''),
    specialization: z.string().default(''),
    university: z.string().default(''),
    graduationYear: z.string().default(''),
    notes: z.string().default(''),
  }),
  detectedSkills: z.array(ResumeDetectedSkillSchema).default([]),
  detectedExperiences: z.array(ResumeDetectedExperienceSchema).default([]),
  detectedTools: z.array(z.string().trim().min(1)).default([]),
  strengths: z.array(z.string().trim().min(1)).default([]),
  missingInformation: z.array(z.string().trim().min(1)).default([]),
  careerRelevance: z.object({
    targetRole: z.string(),
    alignmentSummary: z.string(),
    relevantHighlights: z.array(z.string()).default([]),
    gapsForRole: z.array(z.string()).default([]),
  }),
  suggestedImprovements: z.array(z.string().trim().min(1)).default([]),
});

export const ResumeAnalysisRecordSchema = z.object({
  id: z.string(),
  profileId: z.string(),
  fileName: z.string(),
  fileSizeBytes: z.number().int(),
  pageCount: z.number().int(),
  extractedCharacterCount: z.number().int(),
  extractionStatus: z.enum(['success', 'scanned_or_empty', 'failed']),
  extractionNotice: z.string(),
  storagePolicyNote: z.string(),
  analysis: ResumeAIOutputSchema.nullable(),
  createdAt: z.string(),
});

// Career Assessment Schemas
export const CareerAssessmentAIOutputSchema = z.object({
  careerSuitabilityObservations: z.string().min(1),
  existingStrengths: z.array(z.string().min(1)).min(1),
  relevantExperience: z.array(z.string().min(1)).default([]),
  existingCompetencies: z.array(z.string().min(1)).min(1),
  missingCompetencies: z.array(z.string().min(1)).min(1),
  importantSkillsToDevelop: z.array(z.string().min(1)).min(1),
  recommendedLearningPriorities: z.array(z.string().min(1)).min(1),
  suggestedFirstActions: z.array(z.string().min(1)).min(1),
  uncertaintyNotes: z.string().min(1),
});

export const CareerAssessmentRecordSchema = CareerAssessmentAIOutputSchema.extend({
  id: z.string(),
  profileId: z.string(),
  targetRole: z.string(),
  profileUpdatedAtSnapshot: z.string(),
  isOutdated: z.boolean(),
  createdAt: z.string(),
});

// Skill Gap Schemas
export const SkillGapAIItemSchema = z.object({
  skillName: z.string().min(1),
  category: SkillCategorySchema,
  currentProficiency: ProficiencySchema,
  expectedProficiency: ProficiencySchema,
  importance: PrioritySchema,
  source: z.enum(['self_reported', 'gemini_inferred']),
  whyItMatters: z.string().min(1),
  recommendedActivity: z.string().min(1),
});

export const SkillGapAIOutputSchema = z.object({
  frameworkSummary: z.string().min(1),
  skills: z.array(SkillGapAIItemSchema).min(3),
});

export const SkillGapRecordSchema = SkillGapAIItemSchema.extend({
  id: z.string(),
  profileId: z.string(),
  assessmentId: z.string(),
  targetRole: z.string(),
  gapLevel: GapLevelSchema,
  updatedAt: z.string(),
});

export const UpdateSkillProficiencySchema = z.object({
  currentProficiency: ProficiencySchema,
});

// Roadmap Schemas
export const RoadmapPhaseOverviewAIItemSchema = z.object({
  phase: RoadmapPhaseKeySchema,
  title: z.string().min(1),
  daysRange: z.string().min(1),
  focusSummary: z.string().min(1),
  learningObjectives: z.array(z.string().min(1)).min(1),
  weeklyGoals: z.array(z.string().min(1)).min(1),
});

export const RoadmapTaskAIItemSchema = z.object({
  taskCode: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  relatedSkill: z.string().min(1),
  skillGapId: z.string().nullable().optional(),
  phase: RoadmapPhaseKeySchema,
  weekRange: z.string().min(1),
  priority: PrioritySchema,
  estimatedEffort: z.string().min(1),
});

export const RoadmapAIOutputSchema = z.object({
  summary: z.string().min(1),
  weeklyCommitmentNote: z.string().min(1),
  phases: z.array(RoadmapPhaseOverviewAIItemSchema).length(3),
  tasks: z.array(RoadmapTaskAIItemSchema).min(6),
});

export const RoadmapTaskRecordSchema = z.object({
  id: z.string(),
  roadmapId: z.string(),
  taskCode: z.string(),
  title: z.string(),
  description: z.string(),
  relatedSkill: z.string(),
  skillGapId: z.string().nullable(),
  phase: RoadmapPhaseKeySchema,
  weekRange: z.string(),
  priority: PrioritySchema,
  estimatedEffort: z.string(),
  status: z.enum(['pending', 'completed']),
  completedAt: z.string().nullable(),
  sortOrder: z.number().int(),
});

export const RoadmapRecordSchema = z.object({
  id: z.string(),
  profileId: z.string(),
  assessmentId: z.string(),
  targetRole: z.string(),
  summary: z.string(),
  weeklyCommitmentNote: z.string(),
  phases: z.array(RoadmapPhaseOverviewAIItemSchema),
  tasks: z.array(RoadmapTaskRecordSchema),
  profileUpdatedAtSnapshot: z.string(),
  isOutdated: z.boolean(),
  createdAt: z.string(),
});

export const GenerateRoadmapRequestSchema = z.object({
  preserveCompleted: z.boolean().default(true),
});

export const UpdateTaskStatusSchema = z.object({
  status: z.enum(['pending', 'completed']),
});

// Project Recommendation Schemas
export const ProjectAIItemSchema = z.object({
  projectName: z.string().min(1),
  problemStatement: z.string().min(1),
  explanation: z.string().min(1),
  difficulty: ProjectDifficultySchema,
  skillsDemonstrated: z.array(z.string().min(1)).min(1),
  relatedSkillGapIds: z.array(z.string()).default([]),
  estimatedTime: z.string().min(1),
  implementationSteps: z.array(z.string().min(1)).min(2),
  expectedDeliverable: z.string().min(1),
});

export const ProjectsAIOutputSchema = z.object({
  projects: z.array(ProjectAIItemSchema).min(3),
});

export const ProjectRecordSchema = ProjectAIItemSchema.extend({
  id: z.string(),
  profileId: z.string(),
  targetRole: z.string(),
  status: ProjectStatusSchema,
  portfolioNotes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const UpdateProjectSchema = z.object({
  status: ProjectStatusSchema.optional(),
  portfolioNotes: z.string().max(2000).optional(),
});

// Career Assistant Schemas
export const AssistantChatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
});

export const AssistantAIOutputSchema = z.object({
  reply: z.string().min(1),
  referencedSkills: z.array(z.string()).default([]),
  referencedTasks: z.array(z.string()).default([]),
  guidanceDistinction: z.string().default(''),
});

export const ChatMessageRecordSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  referencedSkills: z.array(z.string()).default([]),
  referencedTasks: z.array(z.string()).default([]),
  guidanceDistinction: z.string().default(''),
  createdAt: z.string(),
});

// Stale State & Dashboard
export const StaleStatusSchema = z.object({
  assessmentStale: z.boolean(),
  skillGapsStale: z.boolean(),
  roadmapStale: z.boolean(),
  projectsStale: z.boolean(),
  reasons: z.array(z.string()),
});

export const DashboardResponseSchema = z.object({
  hasProfile: z.boolean(),
  profile: StudentProfileSchema.nullable(),
  selectedCareer: z.string().nullable(),
  currentDevelopmentPhase: z.string(),
  latestAssessment: CareerAssessmentRecordSchema.nullable(),
  topStrengths: z.array(z.string()),
  topSkillGaps: z.array(SkillGapRecordSchema),
  roadmapSummary: z.object({
    hasRoadmap: z.boolean(),
    roadmapId: z.string().nullable(),
    totalTasks: z.number().int(),
    completedTasks: z.number().int(),
    pendingTasks: z.number().int(),
    completionPercent: z.number().int(),
    phaseProgress: z.array(
      z.object({
        phase: RoadmapPhaseKeySchema,
        label: z.string(),
        total: z.number().int(),
        completed: z.number().int(),
        percent: z.number().int(),
      })
    ),
  }),
  savedProjects: z.array(ProjectRecordSchema),
  recommendedNextAction: z.object({
    title: z.string(),
    description: z.string(),
    route: z.string(),
    actionLabel: z.string(),
    sourceType: z.enum(['roadmap_task', 'onboarding', 'assessment', 'roadmap', 'projects']),
  }),
  staleStatus: StaleStatusSchema,
});

export type StudentProfileInput = z.infer<typeof StudentProfileInputSchema>;
export type StudentProfile = z.infer<typeof StudentProfileSchema>;
export type SkillItem = z.infer<typeof SkillItemSchema>;
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type ResumeAIOutput = z.infer<typeof ResumeAIOutputSchema>;
export type ResumeAnalysisRecord = z.infer<typeof ResumeAnalysisRecordSchema>;
export type CareerAssessmentAIOutput = z.infer<typeof CareerAssessmentAIOutputSchema>;
export type CareerAssessmentRecord = z.infer<typeof CareerAssessmentRecordSchema>;
export type SkillGapAIOutput = z.infer<typeof SkillGapAIOutputSchema>;
export type SkillGapRecord = z.infer<typeof SkillGapRecordSchema>;
export type RoadmapAIOutput = z.infer<typeof RoadmapAIOutputSchema>;
export type RoadmapTaskRecord = z.infer<typeof RoadmapTaskRecordSchema>;
export type RoadmapRecord = z.infer<typeof RoadmapRecordSchema>;
export type ProjectsAIOutput = z.infer<typeof ProjectsAIOutputSchema>;
export type ProjectRecord = z.infer<typeof ProjectRecordSchema>;
export type AssistantAIOutput = z.infer<typeof AssistantAIOutputSchema>;
export type ChatMessageRecord = z.infer<typeof ChatMessageRecordSchema>;
export type StaleStatus = z.infer<typeof StaleStatusSchema>;
export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;
