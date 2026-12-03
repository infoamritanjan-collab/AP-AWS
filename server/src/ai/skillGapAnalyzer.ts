import {
  SkillGapAIOutputSchema,
  type CareerAssessmentRecord,
  type SkillGapAIOutput,
  type StudentProfile,
} from '../../../shared/schemas/index.js';
import { SKILL_GAP_RESPONSE_SCHEMA } from '../schemas/aiSchemas.js';
import type { AIClient } from './geminiClient.js';

export interface RoleFrameworkContext {
  roleName: string;
  frameworkSummary: string;
  competencies: Array<{
    skillName: string;
    category: string;
    expectedProficiency: string;
    importance: string;
  }>;
}

export async function identifySkillGaps(
  ai: AIClient,
  profile: StudentProfile,
  assessment: CareerAssessmentRecord,
  framework: RoleFrameworkContext | null
): Promise<SkillGapAIOutput> {
  const systemInstruction = `You are CareerPilot's competency assessment engine.
Compare the student's self-reported skills and experience against the competency framework for "${profile.primaryTargetRole}".
STRICT RULES:
1. Use ONLY these proficiency levels: "Not started", "Beginner", "Developing", "Proficient", "Advanced".
2. Distinguish clearly between "self_reported" (skills the student explicitly listed in their profile) and "gemini_inferred" (role competencies missing from their profile or inferred from experiences/assessment).
3. Include 7 to 10 high-signal competencies covering both strengths and gaps so the student gets an honest, complete skill map.
4. Keep "whyItMatters" and "recommendedActivity" tailored to a student with ${profile.weeklyLearningHours} hrs/week.`;

  const prompt = `TARGET ROLE: ${profile.primaryTargetRole}
ACADEMIC LEVEL: ${profile.currentEducation} (${profile.degree} ${profile.specialization}, ${profile.currentAcademicYear})

ROLE COMPETENCY FRAMEWORK REFERENCE:
${framework ? JSON.stringify(framework, null, 2) : 'No pre-seeded framework for this custom role; construct an accurate early-career / internship-ready competency framework.'}

STUDENT SELF-REPORTED SKILLS:
${JSON.stringify(profile.skills, null, 2)}

TOOLS & PLATFORMS:
${JSON.stringify(profile.toolsAndPlatforms)}

EXPERIENCES:
${JSON.stringify(profile.experiences, null, 2)}

LATEST CAREER ASSESSMENT:
${JSON.stringify(
  {
    existingCompetencies: assessment.existingCompetencies,
    missingCompetencies: assessment.missingCompetencies,
    importantSkillsToDevelop: assessment.importantSkillsToDevelop,
  },
  null,
  2
)}

Return structured JSON comparing current vs expected proficiency for each competency.`;

  return ai.generateStructured({
    systemInstruction,
    prompt,
    responseSchema: SKILL_GAP_RESPONSE_SCHEMA,
    zodSchema: SkillGapAIOutputSchema,
    temperature: 0.25,
  });
}
