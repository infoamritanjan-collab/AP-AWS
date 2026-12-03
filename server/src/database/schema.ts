import type { DatabaseSync } from 'node:sqlite';

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS student_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  current_education TEXT NOT NULL DEFAULT '',
  degree TEXT NOT NULL DEFAULT '',
  specialization TEXT NOT NULL DEFAULT '',
  university TEXT NOT NULL DEFAULT '',
  current_academic_year TEXT NOT NULL DEFAULT '',
  graduation_year TEXT NOT NULL DEFAULT '',
  primary_target_role TEXT NOT NULL,
  secondary_career_interests_json TEXT NOT NULL DEFAULT '[]',
  preferred_industries_json TEXT NOT NULL DEFAULT '[]',
  preferred_work_type TEXT NOT NULL DEFAULT '',
  long_term_ambitions TEXT NOT NULL DEFAULT '',
  skills_json TEXT NOT NULL DEFAULT '[]',
  leadership_experience TEXT NOT NULL DEFAULT '',
  tools_and_platforms_json TEXT NOT NULL DEFAULT '[]',
  experiences_json TEXT NOT NULL DEFAULT '[]',
  weekly_learning_hours INTEGER NOT NULL DEFAULT 10,
  preferred_learning_style TEXT NOT NULL DEFAULT 'blended',
  current_learning_priorities_json TEXT NOT NULL DEFAULT '[]',
  completion_percentage INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS career_assessments (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  target_role TEXT NOT NULL,
  career_suitability_observations TEXT NOT NULL,
  existing_strengths_json TEXT NOT NULL,
  relevant_experience_json TEXT NOT NULL,
  existing_competencies_json TEXT NOT NULL,
  missing_competencies_json TEXT NOT NULL,
  important_skills_to_develop_json TEXT NOT NULL,
  recommended_learning_priorities_json TEXT NOT NULL,
  suggested_first_actions_json TEXT NOT NULL,
  uncertainty_notes TEXT NOT NULL,
  profile_updated_at_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS skill_frameworks (
  id TEXT PRIMARY KEY,
  role_name TEXT NOT NULL UNIQUE,
  framework_summary TEXT NOT NULL,
  competencies_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skill_gaps (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  assessment_id TEXT NOT NULL,
  target_role TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  category TEXT NOT NULL,
  current_proficiency TEXT NOT NULL,
  expected_proficiency TEXT NOT NULL,
  gap_level TEXT NOT NULL,
  importance TEXT NOT NULL,
  source TEXT NOT NULL,
  why_it_matters TEXT NOT NULL,
  recommended_activity TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (assessment_id) REFERENCES career_assessments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS roadmaps (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  assessment_id TEXT NOT NULL,
  target_role TEXT NOT NULL,
  summary TEXT NOT NULL,
  weekly_commitment_note TEXT NOT NULL,
  phases_json TEXT NOT NULL,
  profile_updated_at_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (assessment_id) REFERENCES career_assessments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS roadmap_tasks (
  id TEXT PRIMARY KEY,
  roadmap_id TEXT NOT NULL,
  task_code TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  related_skill TEXT NOT NULL,
  skill_gap_id TEXT,
  phase TEXT NOT NULL,
  week_range TEXT NOT NULL,
  priority TEXT NOT NULL,
  estimated_effort TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  completed_at TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_gap_id) REFERENCES skill_gaps(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS recommended_projects (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  target_role TEXT NOT NULL,
  project_name TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  explanation TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  skills_demonstrated_json TEXT NOT NULL,
  related_skill_gap_ids_json TEXT NOT NULL,
  estimated_time TEXT NOT NULL,
  implementation_steps_json TEXT NOT NULL,
  expected_deliverable TEXT NOT NULL,
  profile_updated_at_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_projects (
  project_id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'recommended',
  portfolio_notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES recommended_projects(id) ON DELETE CASCADE,
  FOREIGN KEY (profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resume_analyses (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  page_count INTEGER NOT NULL,
  extracted_character_count INTEGER NOT NULL,
  extraction_status TEXT NOT NULL,
  extraction_notice TEXT NOT NULL,
  storage_policy_note TEXT NOT NULL,
  analysis_json TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES student_profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  referenced_skills_json TEXT NOT NULL DEFAULT '[]',
  referenced_tasks_json TEXT NOT NULL DEFAULT '[]',
  guidance_distinction TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_assessments_profile ON career_assessments(profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_skill_gaps_profile ON skill_gaps(profile_id, assessment_id);
CREATE INDEX IF NOT EXISTS idx_roadmaps_profile ON roadmaps(profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_roadmap ON roadmap_tasks(roadmap_id, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_projects_profile ON recommended_projects(profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id, created_at ASC);
`;

const SEED_FRAMEWORKS = [
  {
    id: 'fw-product-manager',
    roleName: 'Product Manager',
    frameworkSummary:
      'Core entry-level / associate Product Manager competencies spanning user discovery, product strategy, analytics, technical fluency, and cross-functional execution.',
    competencies: [
      { skillName: 'User Research & Discovery', category: 'business', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Product Strategy & Roadmapping', category: 'business', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Data & Product Analytics (SQL / Metrics)', category: 'technical', expectedProficiency: 'Developing', importance: 'High' },
      { skillName: 'Feature Prioritization & PRD Writing', category: 'business', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Stakeholder Communication', category: 'communication', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'UX Wireframing & Prototyping', category: 'tools', expectedProficiency: 'Developing', importance: 'Medium' },
      { skillName: 'Technical Architecture Fluency', category: 'technical', expectedProficiency: 'Developing', importance: 'Medium' },
      { skillName: 'Cross-functional Team Leadership', category: 'leadership', expectedProficiency: 'Proficient', importance: 'Medium' },
    ],
  },
  {
    id: 'fw-software-engineer',
    roleName: 'Software Engineer',
    frameworkSummary:
      'Early-career Software Engineer competencies covering data structures, full-stack web engineering, testing, APIs, databases, and collaborative Git workflows.',
    competencies: [
      { skillName: 'Data Structures & Algorithms', category: 'technical', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'TypeScript / JavaScript or Python', category: 'technical', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'REST API & Backend Design', category: 'technical', expectedProficiency: 'Developing', importance: 'High' },
      { skillName: 'Relational Databases & SQL', category: 'technical', expectedProficiency: 'Developing', importance: 'High' },
      { skillName: 'Automated Testing & Debugging', category: 'technical', expectedProficiency: 'Developing', importance: 'High' },
      { skillName: 'Git & Collaborative Code Review', category: 'tools', expectedProficiency: 'Proficient', importance: 'Medium' },
      { skillName: 'System Design Fundamentals', category: 'technical', expectedProficiency: 'Beginner', importance: 'Medium' },
      { skillName: 'Technical Communication', category: 'communication', expectedProficiency: 'Proficient', importance: 'Medium' },
    ],
  },
  {
    id: 'fw-data-analyst',
    roleName: 'Data Analyst',
    frameworkSummary:
      'Entry-level Data Analyst competencies covering SQL querying, Python/R analysis, experiment interpretation, BI dashboards, and business storytelling.',
    competencies: [
      { skillName: 'SQL & Relational Querying', category: 'technical', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Python (pandas) / Spreadsheet Modeling', category: 'technical', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Statistical Reasoning & A/B Testing', category: 'technical', expectedProficiency: 'Developing', importance: 'High' },
      { skillName: 'Data Visualization & BI Tools', category: 'tools', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Executive Storytelling & Insight Framing', category: 'communication', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Data Cleaning & Pipeline Hygiene', category: 'technical', expectedProficiency: 'Developing', importance: 'Medium' },
    ],
  },
  {
    id: 'fw-ux-designer',
    roleName: 'UX Designer',
    frameworkSummary:
      'Associate UX Designer competencies across user interviews, information architecture, Figma systems, usability testing, and accessibility.',
    competencies: [
      { skillName: 'User Research & Usability Testing', category: 'business', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Wireframing & Interaction Design', category: 'technical', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Figma & Design Systems', category: 'tools', expectedProficiency: 'Proficient', importance: 'High' },
      { skillName: 'Accessibility (WCAG) Fundamentals', category: 'technical', expectedProficiency: 'Developing', importance: 'High' },
      { skillName: 'Design Critique & Stakeholder Storytelling', category: 'communication', expectedProficiency: 'Proficient', importance: 'Medium' },
    ],
  },
];

export function initializeSchema(db: DatabaseSync): void {
  db.exec(SCHEMA_SQL);

  const insertFramework = db.prepare(`
    INSERT INTO skill_frameworks (id, role_name, framework_summary, competencies_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(role_name) DO NOTHING
  `);

  const now = new Date().toISOString();
  for (const fw of SEED_FRAMEWORKS) {
    insertFramework.run(
      fw.id,
      fw.roleName,
      fw.frameworkSummary,
      JSON.stringify(fw.competencies),
      now
    );
  }
}
