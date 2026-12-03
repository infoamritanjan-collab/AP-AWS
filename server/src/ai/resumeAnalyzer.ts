import {
  ResumeAIOutputSchema,
  type ResumeAIOutput,
  type StudentProfile,
} from '../../../shared/schemas/index.js';
import { RESUME_RESPONSE_SCHEMA } from '../schemas/aiSchemas.js';
import type { AIClient } from './geminiClient.js';

export async function analyzeResume(
  ai: AIClient,
  resumeText: string,
  profile: StudentProfile | null
): Promise<ResumeAIOutput> {
  const targetRole = profile?.primaryTargetRole || 'Entry-Level Technology / Product Role';

  const systemInstruction = `You are CareerPilot's resume extraction and review specialist.
Extract factual structured information from the student's resume text and evaluate its relevance to the target role "${targetRole}".
STRICT RULES:
1. Extract ONLY education, skills, experiences, projects, and tools actually evidenced in the resume text. Do NOT fabricate dates, employers, GPAs, or metrics.
2. In missingInformation, identify important career details that are absent or unclear in the resume (e.g., quantified impact metrics, target-role keywords, GitHub/portfolio links).
3. In careerRelevance, provide honest observations on alignment and gaps for "${targetRole}".
4. In suggestedImprovements, give concrete, actionable edits the student can make to their resume.`;

  const prompt = `TARGET ROLE: ${targetRole}
EXISTING PROFILE SUMMARY (for comparison only, do not fabricate into resume extraction):
${profile ? JSON.stringify({ name: profile.name, degree: profile.degree, specialization: profile.specialization, primaryTargetRole: profile.primaryTargetRole }) : 'No saved profile yet.'}

EXTRACTED RESUME TEXT:
"""
${resumeText.slice(0, 24000)}
"""

Extract structured resume data and return career relevance analysis as JSON.`;

  return ai.generateStructured({
    systemInstruction,
    prompt,
    responseSchema: RESUME_RESPONSE_SCHEMA,
    zodSchema: ResumeAIOutputSchema,
    temperature: 0.2,
  });
}
