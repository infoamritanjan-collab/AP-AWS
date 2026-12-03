import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  type CareerAssessmentRecord,
  type SkillGapRecord,
} from '../../../shared/schemas/index.js';
import { computeGapLevel } from '../../../shared/types/index.js';
import {
  analyzeStudentProfile,
  identifySkillGaps,
  type AIClient,
} from '../ai/index.js';
import type { RoleFrameworkContext } from '../ai/skillGapAnalyzer.js';
import { withTransaction } from '../database/db.js';
import { AppError } from '../utils/errors.js';
import { getActiveProfile } from './profileService.js';

interface AssessmentRow {
  id: string;
  profile_id: string;
  target_role: string;
  career_suitability_observations: string;
  existing_strengths_json: string;
  relevant_experience_json: string;
  existing_competencies_json: string;
  missing_competencies_json: string;
  important_skills_to_develop_json: string;
  recommended_learning_priorities_json: string;
  suggested_first_actions_json: string;
  uncertainty_notes: string;
  profile_updated_at_snapshot: string;
  created_at: string;
}

interface FrameworkRow {
  role_name: string;
  framework_summary: string;
  competencies_json: string;
}

function rowToAssessment(
  row: AssessmentRow,
  currentProfileUpdatedAt: string,
  currentTargetRole: string
): CareerAssessmentRecord {
  const isOutdated =
    row.profile_updated_at_snapshot < currentProfileUpdatedAt ||
    row.target_role !== currentTargetRole;

  return {
    id: row.id,
    profileId: row.profile_id,
    targetRole: row.target_role,
    careerSuitabilityObservations: row.career_suitability_observations,
    existingStrengths: JSON.parse(row.existing_strengths_json),
    relevantExperience: JSON.parse(row.relevant_experience_json),
    existingCompetencies: JSON.parse(row.existing_competencies_json),
    missingCompetencies: JSON.parse(row.missing_competencies_json),
    importantSkillsToDevelop: JSON.parse(row.important_skills_to_develop_json),
    recommendedLearningPriorities: JSON.parse(
      row.recommended_learning_priorities_json
    ),
    suggestedFirstActions: JSON.parse(row.suggested_first_actions_json),
    uncertaintyNotes: row.uncertainty_notes,
    profileUpdatedAtSnapshot: row.profile_updated_at_snapshot,
    isOutdated,
    createdAt: row.created_at,
  };
}

function findRoleFramework(
  db: DatabaseSync,
  roleName: string
): RoleFrameworkContext | null {
  const row = db
    .prepare(
      'SELECT role_name, framework_summary, competencies_json FROM skill_frameworks WHERE lower(role_name) = lower(?) LIMIT 1'
    )
    .get(roleName.trim()) as FrameworkRow | undefined;

  if (!row) return null;
  return {
    roleName: row.role_name,
    frameworkSummary: row.framework_summary,
    competencies: JSON.parse(row.competencies_json),
  };
}

export async function generateAssessment(
  db: DatabaseSync,
  ai: AIClient
): Promise<{
  assessment: CareerAssessmentRecord;
  skillGaps: SkillGapRecord[];
}> {
  const profile = getActiveProfile(db);
  if (!profile) {
    throw new AppError(
      400,
      'PROFILE_REQUIRED',
      'Create or load your student profile before generating a career assessment.'
    );
  }
  if (!profile.primaryTargetRole.trim()) {
    throw new AppError(
      400,
      'CAREER_GOAL_REQUIRED',
      'Select a primary target career role in your profile before generating an assessment.'
    );
  }

  const aiAssessment = await analyzeStudentProfile(ai, profile);
  const assessmentId = `asmt-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  const tempAssessmentRecord: CareerAssessmentRecord = {
    id: assessmentId,
    profileId: profile.id,
    targetRole: profile.primaryTargetRole,
    ...aiAssessment,
    profileUpdatedAtSnapshot: profile.updatedAt,
    isOutdated: false,
    createdAt: now,
  };

  const framework = findRoleFramework(db, profile.primaryTargetRole);
  const aiSkillGaps = await identifySkillGaps(
    ai,
    profile,
    tempAssessmentRecord,
    framework
  );

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO career_assessments (
        id, profile_id, target_role, career_suitability_observations,
        existing_strengths_json, relevant_experience_json,
        existing_competencies_json, missing_competencies_json,
        important_skills_to_develop_json, recommended_learning_priorities_json,
        suggested_first_actions_json, uncertainty_notes,
        profile_updated_at_snapshot, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      assessmentId,
      profile.id,
      profile.primaryTargetRole,
      aiAssessment.careerSuitabilityObservations,
      JSON.stringify(aiAssessment.existingStrengths),
      JSON.stringify(aiAssessment.relevantExperience),
      JSON.stringify(aiAssessment.existingCompetencies),
      JSON.stringify(aiAssessment.missingCompetencies),
      JSON.stringify(aiAssessment.importantSkillsToDevelop),
      JSON.stringify(aiAssessment.recommendedLearningPriorities),
      JSON.stringify(aiAssessment.suggestedFirstActions),
      aiAssessment.uncertaintyNotes,
      profile.updatedAt,
      now
    );

    if (!framework) {
      db.prepare(
        `INSERT INTO skill_frameworks (id, role_name, framework_summary, competencies_json, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(role_name) DO UPDATE SET
           framework_summary = excluded.framework_summary,
           competencies_json = excluded.competencies_json,
           updated_at = excluded.updated_at`
      ).run(
        `fw-${crypto.randomUUID()}`,
        profile.primaryTargetRole,
        aiSkillGaps.frameworkSummary,
        JSON.stringify(
          aiSkillGaps.skills.map((s) => ({
            skillName: s.skillName,
            category: s.category,
            expectedProficiency: s.expectedProficiency,
            importance: s.importance,
          }))
        ),
        now
      );
    }

    const insertGap = db.prepare(
      `INSERT INTO skill_gaps (
        id, profile_id, assessment_id, target_role, skill_name, category,
        current_proficiency, expected_proficiency, gap_level, importance,
        source, why_it_matters, recommended_activity, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const sk of aiSkillGaps.skills) {
      const gapLevel = computeGapLevel(
        sk.currentProficiency,
        sk.expectedProficiency
      );
      insertGap.run(
        `gap-${crypto.randomUUID()}`,
        profile.id,
        assessmentId,
        profile.primaryTargetRole,
        sk.skillName,
        sk.category,
        sk.currentProficiency,
        sk.expectedProficiency,
        gapLevel,
        sk.importance,
        sk.source,
        sk.whyItMatters,
        sk.recommendedActivity,
        now
      );
    }
  });

  const savedAssessment = getLatestAssessment(db)!;
  const savedGaps = getSkillGapsForAssessment(db, assessmentId);
  return { assessment: savedAssessment, skillGaps: savedGaps };
}

export function getLatestAssessment(
  db: DatabaseSync
): CareerAssessmentRecord | null {
  const profile = getActiveProfile(db);
  if (!profile) return null;

  const row = db
    .prepare(
      'SELECT * FROM career_assessments WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(profile.id) as AssessmentRow | undefined;

  return row
    ? rowToAssessment(row, profile.updatedAt, profile.primaryTargetRole)
    : null;
}

export function getAssessmentHistory(
  db: DatabaseSync
): CareerAssessmentRecord[] {
  const profile = getActiveProfile(db);
  if (!profile) return [];

  const rows = db
    .prepare(
      'SELECT * FROM career_assessments WHERE profile_id = ? ORDER BY created_at DESC'
    )
    .all(profile.id) as unknown as AssessmentRow[];

  return rows.map((r) =>
    rowToAssessment(r, profile.updatedAt, profile.primaryTargetRole)
  );
}

export function getSkillGapsForAssessment(
  db: DatabaseSync,
  assessmentId: string
): SkillGapRecord[] {
  const rows = db
    .prepare(
      'SELECT * FROM skill_gaps WHERE assessment_id = ? ORDER BY CASE importance WHEN \'High\' THEN 1 WHEN \'Medium\' THEN 2 ELSE 3 END, skill_name ASC'
    )
    .all(assessmentId) as Array<{
    id: string;
    profile_id: string;
    assessment_id: string;
    target_role: string;
    skill_name: string;
    category: SkillGapRecord['category'];
    current_proficiency: SkillGapRecord['currentProficiency'];
    expected_proficiency: SkillGapRecord['expectedProficiency'];
    gap_level: SkillGapRecord['gapLevel'];
    importance: SkillGapRecord['importance'];
    source: SkillGapRecord['source'];
    why_it_matters: string;
    recommended_activity: string;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    profileId: r.profile_id,
    assessmentId: r.assessment_id,
    targetRole: r.target_role,
    skillName: r.skill_name,
    category: r.category,
    currentProficiency: r.current_proficiency,
    expectedProficiency: r.expected_proficiency,
    gapLevel: r.gap_level,
    importance: r.importance,
    source: r.source,
    whyItMatters: r.why_it_matters,
    recommendedActivity: r.recommended_activity,
    updatedAt: r.updated_at,
  }));
}
