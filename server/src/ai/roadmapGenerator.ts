import {
  RoadmapAIOutputSchema,
  type CareerAssessmentRecord,
  type RoadmapAIOutput,
  type SkillGapRecord,
  type StudentProfile,
} from '../../../shared/schemas/index.js';
import { ROADMAP_RESPONSE_SCHEMA } from '../schemas/aiSchemas.js';
import type { AIClient } from './geminiClient.js';

export async function generateCareerRoadmap(
  ai: AIClient,
  profile: StudentProfile,
  assessment: CareerAssessmentRecord,
  skillGaps: SkillGapRecord[]
): Promise<RoadmapAIOutput> {
  const systemInstruction = `You are CareerPilot's 90-day learning architect.
Create a realistic, structured 90-day roadmap for "${profile.primaryTargetRole}" divided into exactly three connected phases:
- phase_1: "DAYS 1–30: BUILD THE FOUNDATION" (learning objectives, foundational knowledge, practical exercises, introductory activities, weekly goals)
- phase_2: "DAYS 31–60: DEVELOP PRACTICAL SKILLS" (practical assignments, case studies, hands-on learning, portfolio development, role-specific activities)
- phase_3: "DAYS 61–90: DEMONSTRATE READINESS" (portfolio completion, resume refinement, interview preparation, mock assignments, internship application preparation)

STRICT RULES:
1. Respect the student's ${profile.weeklyLearningHours} hours/week availability and "${profile.preferredLearningStyle}" style. Total weekly effort per phase must fit realistically inside ~${profile.weeklyLearningHours} hrs/week (do NOT assign 30-hour weeks to a 10-hour/week student).
2. Generate 9 to 12 concrete tasks (3 to 4 per phase) with unique taskCode values like "RM-P1-01", "RM-P2-01", "RM-P3-01".
3. Link each task to an existing skillGapId from the provided skill gaps list whenever applicable (use the exact id string, or null if general readiness).
4. Never invent real-time external course prices, specific live cohorts, or job openings.`;

  const prompt = `STUDENT CONTEXT:
- Name: ${profile.name}
- Target Role: ${profile.primaryTargetRole}
- Education: ${profile.currentEducation} in ${profile.degree} (${profile.specialization})
- Weekly Hours Available: ${profile.weeklyLearningHours} hrs/week
- Learning Style: ${profile.preferredLearningStyle}
- Current Learning Priorities: ${profile.currentLearningPriorities.join(', ') || 'General role readiness'}

ASSESSMENT PRIORITIES:
${JSON.stringify(
  {
    recommendedLearningPriorities: assessment.recommendedLearningPriorities,
    suggestedFirstActions: assessment.suggestedFirstActions,
  },
  null,
  2
)}

PERSISTED SKILL GAPS (use exact "id" values for skillGapId):
${JSON.stringify(
  skillGaps.map((g) => ({
    id: g.id,
    skillName: g.skillName,
    currentProficiency: g.currentProficiency,
    expectedProficiency: g.expectedProficiency,
    gapLevel: g.gapLevel,
    importance: g.importance,
  })),
  null,
  2
)}

Return structured JSON with all 3 phases and 9-12 connected tasks.`;

  return ai.generateStructured({
    systemInstruction,
    prompt,
    responseSchema: ROADMAP_RESPONSE_SCHEMA,
    zodSchema: RoadmapAIOutputSchema,
    temperature: 0.35,
  });
}
