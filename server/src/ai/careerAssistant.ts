import {
  AssistantAIOutputSchema,
  type AssistantAIOutput,
  type CareerAssessmentRecord,
  type ChatMessageRecord,
  type ProjectRecord,
  type RoadmapRecord,
  type SkillGapRecord,
  type StudentProfile,
} from '../../../shared/schemas/index.js';
import { ASSISTANT_RESPONSE_SCHEMA } from '../schemas/aiSchemas.js';
import type { AIClient } from './geminiClient.js';

export interface AssistantContext {
  profile: StudentProfile | null;
  assessment: CareerAssessmentRecord | null;
  skillGaps: SkillGapRecord[];
  roadmap: RoadmapRecord | null;
  projects: ProjectRecord[];
  history: ChatMessageRecord[];
}

export async function answerCareerQuestion(
  ai: AIClient,
  question: string,
  context: AssistantContext
): Promise<AssistantAIOutput> {
  const systemInstruction = `You are CareerPilot's conversational career coach.
You MUST ground every answer in the student's actual saved profile, latest career assessment, identified skill gaps, 90-day roadmap tasks, and recommended projects.
STRICT RULES:
1. Refer to specific existing roadmap tasks (by taskCode and title) and skill gaps (by skillName and gapLevel) whenever relevant — do NOT give disconnected generic advice.
2. Never invent current job vacancies, salary figures, specific external certifications, or live course availability.
3. Whenever external market/hiring specifics are unavailable, clearly distinguish between general career guidance and verified facts from the student's saved records (summarize this briefly in guidanceDistinction).
4. List the exact skill names you referenced in referencedSkills and exact task codes/titles in referencedTasks.`;

  const compactContext = {
    profile: context.profile
      ? {
          name: context.profile.name,
          education: `${context.profile.currentEducation} ${context.profile.degree} (${context.profile.specialization})`,
          primaryTargetRole: context.profile.primaryTargetRole,
          weeklyLearningHours: context.profile.weeklyLearningHours,
          preferredLearningStyle: context.profile.preferredLearningStyle,
          skills: context.profile.skills.map((s) => `${s.name}: ${s.proficiency}`),
          experiences: context.profile.experiences.map((e) => `${e.type} - ${e.title}`),
        }
      : null,
    assessment: context.assessment
      ? {
          isOutdated: context.assessment.isOutdated,
          careerSuitabilityObservations: context.assessment.careerSuitabilityObservations,
          existingStrengths: context.assessment.existingStrengths,
          missingCompetencies: context.assessment.missingCompetencies,
          recommendedLearningPriorities: context.assessment.recommendedLearningPriorities,
        }
      : null,
    skillGaps: context.skillGaps.map((g) => ({
      skillName: g.skillName,
      current: g.currentProficiency,
      expected: g.expectedProficiency,
      gapLevel: g.gapLevel,
      importance: g.importance,
    })),
    roadmap: context.roadmap
      ? {
          isOutdated: context.roadmap.isOutdated,
          tasks: context.roadmap.tasks.map((t) => ({
            taskCode: t.taskCode,
            title: t.title,
            phase: t.phase,
            priority: t.priority,
            status: t.status,
            relatedSkill: t.relatedSkill,
          })),
        }
      : null,
    projects: context.projects.map((p) => ({
      projectName: p.projectName,
      status: p.status,
      difficulty: p.difficulty,
    })),
  };

  const recentHistory = context.history.slice(-8).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const prompt = `STUDENT WORKSPACE CONTEXT:
${JSON.stringify(compactContext, null, 2)}

RECENT CONVERSATION HISTORY:
${JSON.stringify(recentHistory, null, 2)}

STUDENT QUESTION:
${question}

Respond concisely, clearly, and practically in structured JSON.`;

  return ai.generateStructured({
    systemInstruction,
    prompt,
    responseSchema: ASSISTANT_RESPONSE_SCHEMA,
    zodSchema: AssistantAIOutputSchema,
    temperature: 0.4,
  });
}
