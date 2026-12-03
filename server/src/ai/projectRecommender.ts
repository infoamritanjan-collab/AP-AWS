import {
  ProjectsAIOutputSchema,
  type CareerAssessmentRecord,
  type ProjectsAIOutput,
  type RoadmapRecord,
  type SkillGapRecord,
  type StudentProfile,
} from '../../../shared/schemas/index.js';
import { PROJECTS_RESPONSE_SCHEMA } from '../schemas/aiSchemas.js';
import type { AIClient } from './geminiClient.js';

export async function recommendPortfolioProjects(
  ai: AIClient,
  profile: StudentProfile,
  assessment: CareerAssessmentRecord | null,
  skillGaps: SkillGapRecord[],
  roadmap: RoadmapRecord | null
): Promise<ProjectsAIOutput> {
  const systemInstruction = `You are CareerPilot's portfolio project designer.
Recommend 4 realistic, high-impact portfolio projects tailored to the student's target role "${profile.primaryTargetRole}", identified skill gaps, current capabilities, academic level, and ${profile.weeklyLearningHours} hrs/week availability.
STRICT RULES:
1. Projects must solve realistic problems (e.g., for Product Manager: product teardown & competitor analysis, user discovery study, PRD & metrics spec, feature prioritization case).
2. Include a range of difficulties ("Starter", "Intermediate", "Stretch").
3. Reference exact skillGapId strings in relatedSkillGapIds where applicable.
4. Provide concrete step-by-step implementationSteps and a tangible expectedDeliverable.`;

  const prompt = `STUDENT PROFILE:
- Target Role: ${profile.primaryTargetRole}
- Education: ${profile.currentEducation} (${profile.degree} ${profile.specialization}, Year: ${profile.currentAcademicYear})
- Existing Skills: ${profile.skills.map((s) => `${s.name} (${s.proficiency})`).join(', ') || 'None listed'}
- Existing Experiences: ${profile.experiences.map((e) => `${e.type}: ${e.title}`).join('; ') || 'None listed'}
- Weekly Learning Hours: ${profile.weeklyLearningHours}

SKILL GAPS (use exact "id" values in relatedSkillGapIds):
${JSON.stringify(
  skillGaps.map((g) => ({
    id: g.id,
    skillName: g.skillName,
    gapLevel: g.gapLevel,
    importance: g.importance,
  })),
  null,
  2
)}

ASSESSMENT FOCUS:
${assessment ? JSON.stringify(assessment.recommendedLearningPriorities) : 'No assessment yet'}

CURRENT ROADMAP SUMMARY:
${roadmap ? roadmap.summary : 'No roadmap generated yet'}

Generate 4 tailored portfolio projects as structured JSON.`;

  return ai.generateStructured({
    systemInstruction,
    prompt,
    responseSchema: PROJECTS_RESPONSE_SCHEMA,
    zodSchema: ProjectsAIOutputSchema,
    temperature: 0.4,
  });
}
