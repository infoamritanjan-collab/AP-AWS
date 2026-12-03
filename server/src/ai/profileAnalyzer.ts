import {
  CareerAssessmentAIOutputSchema,
  type CareerAssessmentAIOutput,
  type StudentProfile,
} from '../../../shared/schemas/index.js';
import { ASSESSMENT_RESPONSE_SCHEMA } from '../schemas/aiSchemas.js';
import type { AIClient } from './geminiClient.js';

export async function analyzeStudentProfile(
  ai: AIClient,
  profile: StudentProfile
): Promise<CareerAssessmentAIOutput> {
  const systemInstruction = `You are CareerPilot's senior career advisor.
Your job is to evaluate a student's complete profile against their chosen primary target role.
STRICT HONESTY & GROUNDING RULES:
1. Respect the student's actual reported education, skills, and experiences. Never invent qualifications, internships, or achievements they did not report.
2. Do NOT claim that AI can objectively determine someone's ideal career from a profile form. Frame suitability observations as grounded patterns and trade-offs worth exploring.
3. Explicitly note uncertainty where profile information is thin or unverified (in uncertaintyNotes).
4. Tailor recommendedLearningPriorities and suggestedFirstActions to the student's available ${profile.weeklyLearningHours} hours/week and "${profile.preferredLearningStyle}" learning style.
5. Never invent current job vacancies, salaries, certifications, or live course availability.`;

  const prompt = `Evaluate this student profile against their primary target role "${profile.primaryTargetRole}".

STUDENT PROFILE:
${JSON.stringify(
  {
    name: profile.name,
    education: {
      currentEducation: profile.currentEducation,
      degree: profile.degree,
      specialization: profile.specialization,
      university: profile.university,
      currentAcademicYear: profile.currentAcademicYear,
      graduationYear: profile.graduationYear,
    },
    careerPreferences: {
      primaryTargetRole: profile.primaryTargetRole,
      secondaryCareerInterests: profile.secondaryCareerInterests,
      preferredIndustries: profile.preferredIndustries,
      preferredWorkType: profile.preferredWorkType,
      longTermAmbitions: profile.longTermAmbitions,
    },
    skills: profile.skills,
    leadershipExperience: profile.leadershipExperience,
    toolsAndPlatforms: profile.toolsAndPlatforms,
    experiences: profile.experiences,
    learningPreferences: {
      weeklyLearningHours: profile.weeklyLearningHours,
      preferredLearningStyle: profile.preferredLearningStyle,
      currentLearningPriorities: profile.currentLearningPriorities,
    },
  },
  null,
  2
)}

Return structured JSON matching the schema with concrete, specific observations tied directly to the student's background.`;

  return ai.generateStructured({
    systemInstruction,
    prompt,
    responseSchema: ASSESSMENT_RESPONSE_SCHEMA,
    zodSchema: CareerAssessmentAIOutputSchema,
    temperature: 0.35,
  });
}
