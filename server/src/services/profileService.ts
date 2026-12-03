import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  StudentProfileInputSchema,
  type StudentProfile,
  type StudentProfileInput,
} from '../../../shared/schemas/index.js';
import { SAMPLE_STUDENT_PROFILE } from './sampleData.js';

interface ProfileRow {
  id: string;
  name: string;
  current_education: string;
  degree: string;
  specialization: string;
  university: string;
  current_academic_year: string;
  graduation_year: string;
  primary_target_role: string;
  secondary_career_interests_json: string;
  preferred_industries_json: string;
  preferred_work_type: string;
  long_term_ambitions: string;
  skills_json: string;
  leadership_experience: string;
  tools_and_platforms_json: string;
  experiences_json: string;
  weekly_learning_hours: number;
  preferred_learning_style: StudentProfile['preferredLearningStyle'];
  current_learning_priorities_json: string;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export function calculateProfileCompletion(input: StudentProfileInput): number {
  const checks: boolean[] = [
    Boolean(input.name.trim()),
    Boolean(input.currentEducation.trim()),
    Boolean(input.degree.trim()),
    Boolean(input.specialization.trim()),
    Boolean(input.university.trim()),
    Boolean(input.currentAcademicYear.trim()),
    Boolean(input.graduationYear.trim()),
    Boolean(input.primaryTargetRole.trim()),
    input.secondaryCareerInterests.length > 0,
    input.preferredIndustries.length > 0,
    Boolean(input.preferredWorkType.trim()),
    Boolean(input.longTermAmbitions.trim()),
    input.skills.length > 0,
    Boolean(input.leadershipExperience.trim()),
    input.toolsAndPlatforms.length > 0,
    input.experiences.length > 0,
    input.weeklyLearningHours > 0,
    Boolean(input.preferredLearningStyle),
    input.currentLearningPriorities.length > 0,
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

function rowToProfile(row: ProfileRow): StudentProfile {
  return {
    id: row.id,
    name: row.name,
    currentEducation: row.current_education,
    degree: row.degree,
    specialization: row.specialization,
    university: row.university,
    currentAcademicYear: row.current_academic_year,
    graduationYear: row.graduation_year,
    primaryTargetRole: row.primary_target_role,
    secondaryCareerInterests: JSON.parse(row.secondary_career_interests_json),
    preferredIndustries: JSON.parse(row.preferred_industries_json),
    preferredWorkType: row.preferred_work_type,
    longTermAmbitions: row.long_term_ambitions,
    skills: JSON.parse(row.skills_json),
    leadershipExperience: row.leadership_experience,
    toolsAndPlatforms: JSON.parse(row.tools_and_platforms_json),
    experiences: JSON.parse(row.experiences_json),
    weeklyLearningHours: row.weekly_learning_hours,
    preferredLearningStyle: row.preferred_learning_style,
    currentLearningPriorities: JSON.parse(row.current_learning_priorities_json),
    completionPercentage: row.completion_percentage,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getActiveProfile(db: DatabaseSync): StudentProfile | null {
  const stmt = db.prepare(
    'SELECT * FROM student_profiles ORDER BY updated_at DESC LIMIT 1'
  );
  const row = stmt.get() as ProfileRow | undefined;
  return row ? rowToProfile(row) : null;
}

export function upsertProfile(
  db: DatabaseSync,
  rawInput: StudentProfileInput
): StudentProfile {
  const input = StudentProfileInputSchema.parse(rawInput);
  const existing = getActiveProfile(db);
  const now = new Date().toISOString();
  const completion = calculateProfileCompletion(input);
  const id = existing?.id || `prof-${crypto.randomUUID()}`;
  const createdAt = existing?.createdAt || now;

  db.prepare(
    `INSERT INTO student_profiles (
      id, name, current_education, degree, specialization, university,
      current_academic_year, graduation_year, primary_target_role,
      secondary_career_interests_json, preferred_industries_json, preferred_work_type,
      long_term_ambitions, skills_json, leadership_experience, tools_and_platforms_json,
      experiences_json, weekly_learning_hours, preferred_learning_style,
      current_learning_priorities_json, completion_percentage, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      current_education = excluded.current_education,
      degree = excluded.degree,
      specialization = excluded.specialization,
      university = excluded.university,
      current_academic_year = excluded.current_academic_year,
      graduation_year = excluded.graduation_year,
      primary_target_role = excluded.primary_target_role,
      secondary_career_interests_json = excluded.secondary_career_interests_json,
      preferred_industries_json = excluded.preferred_industries_json,
      preferred_work_type = excluded.preferred_work_type,
      long_term_ambitions = excluded.long_term_ambitions,
      skills_json = excluded.skills_json,
      leadership_experience = excluded.leadership_experience,
      tools_and_platforms_json = excluded.tools_and_platforms_json,
      experiences_json = excluded.experiences_json,
      weekly_learning_hours = excluded.weekly_learning_hours,
      preferred_learning_style = excluded.preferred_learning_style,
      current_learning_priorities_json = excluded.current_learning_priorities_json,
      completion_percentage = excluded.completion_percentage,
      updated_at = excluded.updated_at`
  ).run(
    id,
    input.name,
    input.currentEducation,
    input.degree,
    input.specialization,
    input.university,
    input.currentAcademicYear,
    input.graduationYear,
    input.primaryTargetRole,
    JSON.stringify(input.secondaryCareerInterests),
    JSON.stringify(input.preferredIndustries),
    input.preferredWorkType,
    input.longTermAmbitions,
    JSON.stringify(input.skills),
    input.leadershipExperience,
    JSON.stringify(input.toolsAndPlatforms),
    JSON.stringify(input.experiences),
    input.weeklyLearningHours,
    input.preferredLearningStyle,
    JSON.stringify(input.currentLearningPriorities),
    completion,
    createdAt,
    now
  );

  return getActiveProfile(db)!;
}

export function loadSampleProfile(db: DatabaseSync): StudentProfile {
  return upsertProfile(db, SAMPLE_STUDENT_PROFILE);
}

export function resetWorkspace(db: DatabaseSync): void {
  db.exec('DELETE FROM student_profiles;');
}
