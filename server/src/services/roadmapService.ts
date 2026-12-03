import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  GenerateRoadmapRequestSchema,
  UpdateTaskStatusSchema,
  type RoadmapRecord,
  type RoadmapTaskRecord,
} from '../../../shared/schemas/index.js';
import { generateCareerRoadmap, type AIClient } from '../ai/index.js';
import { withTransaction } from '../database/db.js';
import { AppError } from '../utils/errors.js';
import {
  getLatestAssessment,
  getSkillGapsForAssessment,
} from './assessmentService.js';
import { getActiveProfile } from './profileService.js';

interface RoadmapRow {
  id: string;
  profile_id: string;
  assessment_id: string;
  target_role: string;
  summary: string;
  weekly_commitment_note: string;
  phases_json: string;
  profile_updated_at_snapshot: string;
  created_at: string;
}

interface TaskRow {
  id: string;
  roadmap_id: string;
  task_code: string;
  title: string;
  description: string;
  related_skill: string;
  skill_gap_id: string | null;
  phase: RoadmapTaskRecord['phase'];
  week_range: string;
  priority: RoadmapTaskRecord['priority'];
  estimated_effort: string;
  status: 'pending' | 'completed';
  completed_at: string | null;
  sort_order: number;
}

function rowToTask(row: TaskRow): RoadmapTaskRecord {
  return {
    id: row.id,
    roadmapId: row.roadmap_id,
    taskCode: row.task_code,
    title: row.title,
    description: row.description,
    relatedSkill: row.related_skill,
    skillGapId: row.skill_gap_id,
    phase: row.phase,
    weekRange: row.week_range,
    priority: row.priority,
    estimatedEffort: row.estimated_effort,
    status: row.status,
    completedAt: row.completed_at,
    sortOrder: row.sort_order,
  };
}

export async function generateRoadmap(
  db: DatabaseSync,
  ai: AIClient,
  rawOptions: unknown
): Promise<RoadmapRecord> {
  const { preserveCompleted } = GenerateRoadmapRequestSchema.parse(
    rawOptions ?? {}
  );

  const profile = getActiveProfile(db);
  if (!profile) {
    throw new AppError(
      400,
      'PROFILE_REQUIRED',
      'Create or load your student profile before generating a roadmap.'
    );
  }

  const latestAssessment = getLatestAssessment(db);
  if (!latestAssessment) {
    throw new AppError(
      400,
      'ASSESSMENT_REQUIRED',
      'Generate a Career Assessment first so your 90-day roadmap is grounded in your evaluated strengths and skill gaps.'
    );
  }

  const skillGaps = getSkillGapsForAssessment(db, latestAssessment.id);
  const validGapIds = new Set(skillGaps.map((g) => g.id));

  const aiRoadmap = await generateCareerRoadmap(
    ai,
    profile,
    latestAssessment,
    skillGaps
  );

  const existingRoadmap = getCurrentRoadmap(db);
  const previousCompletedTasks =
    preserveCompleted && existingRoadmap
      ? existingRoadmap.tasks.filter((t) => t.status === 'completed')
      : [];

  const sameRoleAsPrevious =
    existingRoadmap?.targetRole.toLowerCase() ===
    profile.primaryTargetRole.toLowerCase();

  const roadmapId = `rm-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO roadmaps (
        id, profile_id, assessment_id, target_role, summary,
        weekly_commitment_note, phases_json, profile_updated_at_snapshot, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      roadmapId,
      profile.id,
      latestAssessment.id,
      profile.primaryTargetRole,
      aiRoadmap.summary,
      aiRoadmap.weeklyCommitmentNote,
      JSON.stringify(aiRoadmap.phases),
      profile.updatedAt,
      now
    );

    const insertTask = db.prepare(
      `INSERT INTO roadmap_tasks (
        id, roadmap_id, task_code, title, description, related_skill,
        skill_gap_id, phase, week_range, priority, estimated_effort,
        status, completed_at, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const matchedPrevIds = new Set<string>();
    let sortOrder = 0;

    // Preserve completed tasks from same target role first if requested
    if (preserveCompleted && sameRoleAsPrevious) {
      for (const prev of previousCompletedTasks) {
        const matchesNew = aiRoadmap.tasks.find(
          (nt) =>
            nt.title.toLowerCase() === prev.title.toLowerCase() ||
            nt.taskCode.toLowerCase() === prev.taskCode.toLowerCase()
        );
        if (!matchesNew) {
          const preservedGapId =
            prev.skillGapId && validGapIds.has(prev.skillGapId)
              ? prev.skillGapId
              : null;
          insertTask.run(
            `task-${crypto.randomUUID()}`,
            roadmapId,
            prev.taskCode,
            prev.title,
            prev.description,
            prev.relatedSkill,
            preservedGapId,
            prev.phase,
            prev.weekRange,
            prev.priority,
            prev.estimatedEffort,
            'completed',
            prev.completedAt || now,
            sortOrder++
          );
          matchedPrevIds.add(prev.id);
        }
      }
    }

    for (const task of aiRoadmap.tasks) {
      let resolvedGapId: string | null = null;
      if (task.skillGapId && validGapIds.has(task.skillGapId)) {
        resolvedGapId = task.skillGapId;
      } else {
        const matchedGap = skillGaps.find(
          (g) =>
            g.skillName.toLowerCase() === task.relatedSkill.toLowerCase() ||
            task.relatedSkill.toLowerCase().includes(g.skillName.toLowerCase()) ||
            g.skillName.toLowerCase().includes(task.relatedSkill.toLowerCase())
        );
        resolvedGapId = matchedGap?.id ?? null;
      }

      const prevMatch = preserveCompleted
        ? previousCompletedTasks.find(
            (p) =>
              !matchedPrevIds.has(p.id) &&
              (p.title.toLowerCase() === task.title.toLowerCase() ||
                p.taskCode.toLowerCase() === task.taskCode.toLowerCase())
          )
        : undefined;

      if (prevMatch) {
        matchedPrevIds.add(prevMatch.id);
      }

      insertTask.run(
        `task-${crypto.randomUUID()}`,
        roadmapId,
        task.taskCode,
        task.title,
        task.description,
        task.relatedSkill,
        resolvedGapId,
        task.phase,
        task.weekRange,
        task.priority,
        task.estimatedEffort,
        prevMatch ? 'completed' : 'pending',
        prevMatch ? prevMatch.completedAt || now : null,
        sortOrder++
      );
    }
  });

  return getCurrentRoadmap(db)!;
}

export function getCurrentRoadmap(db: DatabaseSync): RoadmapRecord | null {
  const profile = getActiveProfile(db);
  if (!profile) return null;

  const row = db
    .prepare(
      'SELECT * FROM roadmaps WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(profile.id) as RoadmapRow | undefined;

  if (!row) return null;

  const taskRows = db
    .prepare(
      'SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY sort_order ASC'
    )
    .all(row.id) as unknown as TaskRow[];

  const latestAssessment = getLatestAssessment(db);
  const isOutdated = Boolean(
    row.profile_updated_at_snapshot < profile.updatedAt ||
      row.target_role !== profile.primaryTargetRole ||
      (latestAssessment && row.assessment_id !== latestAssessment.id)
  );

  return {
    id: row.id,
    profileId: row.profile_id,
    assessmentId: row.assessment_id,
    targetRole: row.target_role,
    summary: row.summary,
    weeklyCommitmentNote: row.weekly_commitment_note,
    phases: JSON.parse(row.phases_json),
    tasks: taskRows.map(rowToTask),
    profileUpdatedAtSnapshot: row.profile_updated_at_snapshot,
    isOutdated,
    createdAt: row.created_at,
  };
}

export function updateTaskStatus(
  db: DatabaseSync,
  taskId: string,
  rawBody: unknown
): RoadmapTaskRecord {
  const { status } = UpdateTaskStatusSchema.parse(rawBody);

  const existing = db
    .prepare('SELECT * FROM roadmap_tasks WHERE id = ?')
    .get(taskId) as TaskRow | undefined;

  if (!existing) {
    throw new AppError(
      404,
      'TASK_NOT_FOUND',
      'The requested roadmap task could not be found.'
    );
  }

  const completedAt = status === 'completed' ? new Date().toISOString() : null;
  db.prepare(
    'UPDATE roadmap_tasks SET status = ?, completed_at = ? WHERE id = ?'
  ).run(status, completedAt, taskId);

  const updated = db
    .prepare('SELECT * FROM roadmap_tasks WHERE id = ?')
    .get(taskId) as unknown as TaskRow;
  return rowToTask(updated);
}
