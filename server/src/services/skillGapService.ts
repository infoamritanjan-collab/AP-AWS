import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  UpdateSkillProficiencySchema,
  type SkillGapRecord,
  type SkillItem,
} from '../../../shared/schemas/index.js';
import { computeGapLevel } from '../../../shared/types/index.js';
import { withTransaction } from '../database/db.js';
import { AppError } from '../utils/errors.js';
import {
  getLatestAssessment,
  getSkillGapsForAssessment,
} from './assessmentService.js';
import {
  calculateProfileCompletion,
  getActiveProfile,
} from './profileService.js';

interface SkillGapRow {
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
}

export function getCurrentSkillGaps(db: DatabaseSync): {
  gaps: SkillGapRecord[];
  assessmentId: string | null;
  targetRole: string | null;
} {
  const profile = getActiveProfile(db);
  if (!profile) {
    return { gaps: [], assessmentId: null, targetRole: null };
  }

  const latestAssessment = getLatestAssessment(db);
  if (!latestAssessment) {
    return {
      gaps: [],
      assessmentId: null,
      targetRole: profile.primaryTargetRole,
    };
  }

  const gaps = getSkillGapsForAssessment(db, latestAssessment.id);
  return {
    gaps,
    assessmentId: latestAssessment.id,
    targetRole: latestAssessment.targetRole,
  };
}

export function updateSkillGapProficiency(
  db: DatabaseSync,
  skillGapId: string,
  rawBody: unknown
): SkillGapRecord {
  const { currentProficiency } = UpdateSkillProficiencySchema.parse(rawBody);

  const row = db
    .prepare('SELECT * FROM skill_gaps WHERE id = ?')
    .get(skillGapId) as SkillGapRow | undefined;

  if (!row) {
    throw new AppError(
      404,
      'SKILL_GAP_NOT_FOUND',
      'The requested skill gap record could not be found.'
    );
  }

  const profile = getActiveProfile(db);
  if (!profile || profile.id !== row.profile_id) {
    throw new AppError(404, 'PROFILE_NOT_FOUND', 'Associated student profile not found.');
  }

  const newGapLevel = computeGapLevel(currentProficiency, row.expected_proficiency);
  const now = new Date().toISOString();

  withTransaction(db, () => {
    db.prepare(
      `UPDATE skill_gaps
       SET current_proficiency = ?, gap_level = ?, source = 'self_reported', updated_at = ?
       WHERE id = ?`
    ).run(currentProficiency, newGapLevel, now, skillGapId);

    // Sync the proficiency back into student_profiles.skills_json so future assessments & roadmaps reflect it
    const updatedSkills: SkillItem[] = [...profile.skills];
    const matchIdx = updatedSkills.findIndex(
      (s) => s.name.toLowerCase() === row.skill_name.toLowerCase()
    );
    if (matchIdx >= 0) {
      updatedSkills[matchIdx] = {
        ...updatedSkills[matchIdx],
        proficiency: currentProficiency,
        source: 'self_reported',
      };
    } else {
      updatedSkills.push({
        id: `sk-${crypto.randomUUID()}`,
        name: row.skill_name,
        category: row.category,
        proficiency: currentProficiency,
        source: 'self_reported',
      });
    }

    const updatedCompletion = calculateProfileCompletion({
      ...profile,
      skills: updatedSkills,
    });

    db.prepare(
      `UPDATE student_profiles
       SET skills_json = ?, completion_percentage = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      JSON.stringify(updatedSkills),
      updatedCompletion,
      now,
      profile.id
    );
  });

  const updated = db
    .prepare('SELECT * FROM skill_gaps WHERE id = ?')
    .get(skillGapId) as unknown as SkillGapRow;

  return {
    id: updated.id,
    profileId: updated.profile_id,
    assessmentId: updated.assessment_id,
    targetRole: updated.target_role,
    skillName: updated.skill_name,
    category: updated.category,
    currentProficiency: updated.current_proficiency,
    expectedProficiency: updated.expected_proficiency,
    gapLevel: updated.gap_level,
    importance: updated.importance,
    source: updated.source,
    whyItMatters: updated.why_it_matters,
    recommendedActivity: updated.recommended_activity,
    updatedAt: updated.updated_at,
  };
}
