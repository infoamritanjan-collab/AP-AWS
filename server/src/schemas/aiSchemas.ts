import { Type, type Schema } from '@google/genai';

export const RESUME_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    detectedEducation: {
      type: Type.OBJECT,
      properties: {
        currentEducation: { type: Type.STRING },
        degree: { type: Type.STRING },
        specialization: { type: Type.STRING },
        university: { type: Type.STRING },
        graduationYear: { type: Type.STRING },
        notes: { type: Type.STRING },
      },
      required: ['currentEducation', 'degree', 'specialization', 'university', 'graduationYear', 'notes'],
    },
    detectedSkills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['technical', 'business', 'communication', 'leadership', 'tools'],
          },
          suggestedProficiency: {
            type: Type.STRING,
            enum: ['Not started', 'Beginner', 'Developing', 'Proficient', 'Advanced'],
          },
          evidence: { type: Type.STRING },
        },
        required: ['name', 'category', 'suggestedProficiency', 'evidence'],
      },
    },
    detectedExperiences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            enum: [
              'internship',
              'club',
              'leadership',
              'volunteering',
              'hackathon',
              'project',
              'entrepreneurship',
              'achievement',
            ],
          },
          title: { type: Type.STRING },
          organization: { type: Type.STRING },
          period: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['type', 'title', 'organization', 'period', 'description'],
      },
    },
    detectedTools: { type: Type.ARRAY, items: { type: Type.STRING } },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
    careerRelevance: {
      type: Type.OBJECT,
      properties: {
        targetRole: { type: Type.STRING },
        alignmentSummary: { type: Type.STRING },
        relevantHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
        gapsForRole: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['targetRole', 'alignmentSummary', 'relevantHighlights', 'gapsForRole'],
    },
    suggestedImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'detectedEducation',
    'detectedSkills',
    'detectedExperiences',
    'detectedTools',
    'strengths',
    'missingInformation',
    'careerRelevance',
    'suggestedImprovements',
  ],
};

export const ASSESSMENT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    careerSuitabilityObservations: { type: Type.STRING },
    existingStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    relevantExperience: { type: Type.ARRAY, items: { type: Type.STRING } },
    existingCompetencies: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingCompetencies: { type: Type.ARRAY, items: { type: Type.STRING } },
    importantSkillsToDevelop: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendedLearningPriorities: { type: Type.ARRAY, items: { type: Type.STRING } },
    suggestedFirstActions: { type: Type.ARRAY, items: { type: Type.STRING } },
    uncertaintyNotes: { type: Type.STRING },
  },
  required: [
    'careerSuitabilityObservations',
    'existingStrengths',
    'relevantExperience',
    'existingCompetencies',
    'missingCompetencies',
    'importantSkillsToDevelop',
    'recommendedLearningPriorities',
    'suggestedFirstActions',
    'uncertaintyNotes',
  ],
};

export const SKILL_GAP_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    frameworkSummary: { type: Type.STRING },
    skills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          skillName: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['technical', 'business', 'communication', 'leadership', 'tools'],
          },
          currentProficiency: {
            type: Type.STRING,
            enum: ['Not started', 'Beginner', 'Developing', 'Proficient', 'Advanced'],
          },
          expectedProficiency: {
            type: Type.STRING,
            enum: ['Not started', 'Beginner', 'Developing', 'Proficient', 'Advanced'],
          },
          importance: {
            type: Type.STRING,
            enum: ['High', 'Medium', 'Low'],
          },
          source: {
            type: Type.STRING,
            enum: ['self_reported', 'gemini_inferred'],
          },
          whyItMatters: { type: Type.STRING },
          recommendedActivity: { type: Type.STRING },
        },
        required: [
          'skillName',
          'category',
          'currentProficiency',
          'expectedProficiency',
          'importance',
          'source',
          'whyItMatters',
          'recommendedActivity',
        ],
      },
    },
  },
  required: ['frameworkSummary', 'skills'],
};

export const ROADMAP_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    weeklyCommitmentNote: { type: Type.STRING },
    phases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING, enum: ['phase_1', 'phase_2', 'phase_3'] },
          title: { type: Type.STRING },
          daysRange: { type: Type.STRING },
          focusSummary: { type: Type.STRING },
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          weeklyGoals: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'phase',
          'title',
          'daysRange',
          'focusSummary',
          'learningObjectives',
          'weeklyGoals',
        ],
      },
    },
    tasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          taskCode: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          relatedSkill: { type: Type.STRING },
          skillGapId: { type: Type.STRING, nullable: true },
          phase: { type: Type.STRING, enum: ['phase_1', 'phase_2', 'phase_3'] },
          weekRange: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          estimatedEffort: { type: Type.STRING },
        },
        required: [
          'taskCode',
          'title',
          'description',
          'relatedSkill',
          'phase',
          'weekRange',
          'priority',
          'estimatedEffort',
        ],
      },
    },
  },
  required: ['summary', 'weeklyCommitmentNote', 'phases', 'tasks'],
};

export const PROJECTS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    projects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          projectName: { type: Type.STRING },
          problemStatement: { type: Type.STRING },
          explanation: { type: Type.STRING },
          difficulty: { type: Type.STRING, enum: ['Starter', 'Intermediate', 'Stretch'] },
          skillsDemonstrated: { type: Type.ARRAY, items: { type: Type.STRING } },
          relatedSkillGapIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          estimatedTime: { type: Type.STRING },
          implementationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedDeliverable: { type: Type.STRING },
        },
        required: [
          'projectName',
          'problemStatement',
          'explanation',
          'difficulty',
          'skillsDemonstrated',
          'relatedSkillGapIds',
          'estimatedTime',
          'implementationSteps',
          'expectedDeliverable',
        ],
      },
    },
  },
  required: ['projects'],
};

export const ASSISTANT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    referencedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    referencedTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
    guidanceDistinction: { type: Type.STRING },
  },
  required: ['reply', 'referencedSkills', 'referencedTasks', 'guidanceDistinction'],
};
