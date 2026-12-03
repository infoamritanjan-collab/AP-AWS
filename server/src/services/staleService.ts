import type { DatabaseSync } from 'node:sqlite';
import type { StaleStatus, StudentProfile } from '../../../shared/schemas/index.js';

export function computeStaleStatus(
  db: DatabaseSync,
  profile: StudentProfile | null
): StaleStatus {
  if (!profile) {
    return {
      assessmentStale: false,
      skillGapsStale: false,
      roadmapStale: false,
      projectsStale: false,
      reasons: [],
    };
  }

  const reasons: string[] = [];

  const latestAssessment = db
    .prepare(
      'SELECT id, target_role, profile_updated_at_snapshot, created_at FROM career_assessments WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(profile.id) as
    | {
        id: string;
        target_role: string;
        profile_updated_at_snapshot: string;
        created_at: string;
      }
    | undefined;

  const assessmentStale = Boolean(
    latestAssessment &&
      (latestAssessment.profile_updated_at_snapshot < profile.updatedAt ||
        latestAssessment.target_role !== profile.primaryTargetRole)
  );
  if (assessmentStale) {
    reasons.push(
      latestAssessment!.target_role !== profile.primaryTargetRole
        ? `Target role changed from "${latestAssessment!.target_role}" to "${profile.primaryTargetRole}" — regenerate your Career Assessment.`
        : 'Your profile was updated after your latest Career Assessment — regenerate to include recent changes.'
    );
  }

  const latestSkillGap = db
    .prepare(
      'SELECT assessment_id, target_role, updated_at FROM skill_gaps WHERE profile_id = ? ORDER BY updated_at DESC LIMIT 1'
    )
    .get(profile.id) as
    | { assessment_id: string; target_role: string; updated_at: string }
    | undefined;

  const skillGapsStale = Boolean(
    latestSkillGap &&
      (assessmentStale ||
        (latestAssessment && latestSkillGap.assessment_id !== latestAssessment.id) ||
        latestSkillGap.target_role !== profile.primaryTargetRole)
  );
  if (skillGapsStale && !assessmentStale) {
    reasons.push(
      'Your Skill Gap Analysis reflects an earlier assessment or role — refresh your analysis.'
    );
  }

  const latestRoadmap = db
    .prepare(
      'SELECT id, assessment_id, target_role, profile_updated_at_snapshot, created_at FROM roadmaps WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(profile.id) as
    | {
        id: string;
        assessment_id: string;
        target_role: string;
        profile_updated_at_snapshot: string;
        created_at: string;
      }
    | undefined;

  const roadmapStale = Boolean(
    latestRoadmap &&
      (latestRoadmap.profile_updated_at_snapshot < profile.updatedAt ||
        latestRoadmap.target_role !== profile.primaryTargetRole ||
        (latestAssessment && latestRoadmap.assessment_id !== latestAssessment.id))
  );
  if (roadmapStale) {
    reasons.push(
      'Your 90-Day Roadmap was generated before recent profile or assessment updates — consider regenerating while preserving completed tasks.'
    );
  }

  const latestProject = db
    .prepare(
      'SELECT target_role, profile_updated_at_snapshot FROM recommended_projects WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(profile.id) as
    | { target_role: string; profile_updated_at_snapshot: string }
    | undefined;

  const projectsStale = Boolean(
    latestProject &&
      (latestProject.profile_updated_at_snapshot < profile.updatedAt ||
        latestProject.target_role !== profile.primaryTargetRole)
  );
  if (projectsStale) {
    reasons.push(
      'Your Project Recommendations may not reflect your latest skills or target career.'
    );
  }

  return {
    assessmentStale,
    skillGapsStale,
    roadmapStale,
    projectsStale,
    reasons,
  };
}
