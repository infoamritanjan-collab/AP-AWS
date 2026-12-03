import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  UpdateProjectSchema,
  type ProjectRecord,
} from '../../../shared/schemas/index.js';
import { recommendPortfolioProjects, type AIClient } from '../ai/index.js';
import { withTransaction } from '../database/db.js';
import { AppError } from '../utils/errors.js';
import {
  getLatestAssessment,
  getSkillGapsForAssessment,
} from './assessmentService.js';
import { getActiveProfile } from './profileService.js';
import { getCurrentRoadmap } from './roadmapService.js';

interface JoinedProjectRow {
  id: string;
  profile_id: string;
  target_role: string;
  project_name: string;
  problem_statement: string;
  explanation: string;
  difficulty: ProjectRecord['difficulty'];
  skills_demonstrated_json: string;
  related_skill_gap_ids_json: string;
  estimated_time: string;
  implementation_steps_json: string;
  expected_deliverable: string;
  created_at: string;
  status: ProjectRecord['status'];
  portfolio_notes: string;
  updated_at: string;
}

function rowToProject(row: JoinedProjectRow): ProjectRecord {
  return {
    id: row.id,
    profileId: row.profile_id,
    targetRole: row.target_role,
    projectName: row.project_name,
    problemStatement: row.problem_statement,
    explanation: row.explanation,
    difficulty: row.difficulty,
    skillsDemonstrated: JSON.parse(row.skills_demonstrated_json),
    relatedSkillGapIds: JSON.parse(row.related_skill_gap_ids_json),
    estimatedTime: row.estimated_time,
    implementationSteps: JSON.parse(row.implementation_steps_json),
    expectedDeliverable: row.expected_deliverable,
    status: row.status || 'recommended',
    portfolioNotes: row.portfolio_notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

export async function recommendProjects(
  db: DatabaseSync,
  ai: AIClient
): Promise<ProjectRecord[]> {
  const profile = getActiveProfile(db);
  if (!profile) {
    throw new AppError(
      400,
      'PROFILE_REQUIRED',
      'Create or load your student profile before generating project recommendations.'
    );
  }

  const latestAssessment = getLatestAssessment(db);
  const skillGaps = latestAssessment
    ? getSkillGapsForAssessment(db, latestAssessment.id)
    : [];
  const currentRoadmap = getCurrentRoadmap(db);

  const aiProjects = await recommendPortfolioProjects(
    ai,
    profile,
    latestAssessment,
    skillGaps,
    currentRoadmap
  );

  const validGapIds = new Set(skillGaps.map((g) => g.id));
  const now = new Date().toISOString();

  withTransaction(db, () => {
    // Remove only un-saved 'recommended' projects so user's saved/in_progress/completed portfolio stays intact
    db.prepare(
      `DELETE FROM recommended_projects
       WHERE profile_id = ?
         AND id IN (
           SELECT project_id FROM student_projects WHERE status = 'recommended'
         )`
    ).run(profile.id);

    const existingNames = new Set(
      (
        db
          .prepare(
            'SELECT lower(project_name) AS name FROM recommended_projects WHERE profile_id = ?'
          )
          .all(profile.id) as Array<{ name: string }>
      ).map((r) => r.name)
    );

    const insertProject = db.prepare(
      `INSERT INTO recommended_projects (
        id, profile_id, target_role, project_name, problem_statement,
        explanation, difficulty, skills_demonstrated_json,
        related_skill_gap_ids_json, estimated_time, implementation_steps_json,
        expected_deliverable, profile_updated_at_snapshot, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const insertStudentState = db.prepare(
      `INSERT INTO student_projects (project_id, profile_id, status, portfolio_notes, updated_at)
       VALUES (?, ?, 'recommended', '', ?)`
    );

    for (const proj of aiProjects.projects) {
      if (existingNames.has(proj.projectName.toLowerCase())) {
        continue;
      }

      const projectId = `proj-${crypto.randomUUID()}`;
      const cleanedGapIds = proj.relatedSkillGapIds.filter((id) =>
        validGapIds.has(id)
      );

      insertProject.run(
        projectId,
        profile.id,
        profile.primaryTargetRole,
        proj.projectName,
        proj.problemStatement,
        proj.explanation,
        proj.difficulty,
        JSON.stringify(proj.skillsDemonstrated),
        JSON.stringify(cleanedGapIds),
        proj.estimatedTime,
        JSON.stringify(proj.implementationSteps),
        proj.expectedDeliverable,
        profile.updatedAt,
        now
      );

      insertStudentState.run(projectId, profile.id, now);
    }
  });

  return getProjects(db);
}

export function getProjects(db: DatabaseSync): ProjectRecord[] {
  const profile = getActiveProfile(db);
  if (!profile) return [];

  const rows = db
    .prepare(
      `SELECT rp.*, sp.status, sp.portfolio_notes, sp.updated_at
       FROM recommended_projects rp
       LEFT JOIN student_projects sp ON sp.project_id = rp.id
       WHERE rp.profile_id = ?
       ORDER BY
         CASE sp.status
           WHEN 'completed' THEN 1
           WHEN 'in_progress' THEN 2
           WHEN 'interested' THEN 3
           ELSE 4
         END,
         rp.created_at DESC`
    )
    .all(profile.id) as unknown as JoinedProjectRow[];

  return rows.map(rowToProject);
}

export function updateProjectState(
  db: DatabaseSync,
  projectId: string,
  rawBody: unknown
): ProjectRecord {
  const parsed = UpdateProjectSchema.parse(rawBody);

  const existing = db
    .prepare(
      `SELECT rp.*, sp.status, sp.portfolio_notes, sp.updated_at
       FROM recommended_projects rp
       LEFT JOIN student_projects sp ON sp.project_id = rp.id
       WHERE rp.id = ?`
    )
    .get(projectId) as JoinedProjectRow | undefined;

  if (!existing) {
    throw new AppError(
      404,
      'PROJECT_NOT_FOUND',
      'The requested project could not be found.'
    );
  }

  const nextStatus = parsed.status ?? existing.status ?? 'recommended';
  const nextNotes =
    parsed.portfolioNotes !== undefined
      ? parsed.portfolioNotes
      : existing.portfolio_notes || '';
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO student_projects (project_id, profile_id, status, portfolio_notes, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(project_id) DO UPDATE SET
       status = excluded.status,
       portfolio_notes = excluded.portfolio_notes,
       updated_at = excluded.updated_at`
  ).run(projectId, existing.profile_id, nextStatus, nextNotes, now);

  const updated = db
    .prepare(
      `SELECT rp.*, sp.status, sp.portfolio_notes, sp.updated_at
       FROM recommended_projects rp
       LEFT JOIN student_projects sp ON sp.project_id = rp.id
       WHERE rp.id = ?`
    )
    .get(projectId) as unknown as JoinedProjectRow;

  return rowToProject(updated);
}
