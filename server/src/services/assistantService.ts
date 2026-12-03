import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  AssistantChatRequestSchema,
  type ChatMessageRecord,
} from '../../../shared/schemas/index.js';
import { answerCareerQuestion, type AIClient } from '../ai/index.js';
import { withTransaction } from '../database/db.js';
import { AppError } from '../utils/errors.js';
import {
  getLatestAssessment,
  getSkillGapsForAssessment,
} from './assessmentService.js';
import { getActiveProfile } from './profileService.js';
import { getProjects } from './projectService.js';
import { getCurrentRoadmap } from './roadmapService.js';

interface MessageRow {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  referenced_skills_json: string;
  referenced_tasks_json: string;
  guidance_distinction: string;
  created_at: string;
}

function rowToMessage(row: MessageRow): ChatMessageRecord {
  return {
    id: row.id,
    sessionId: row.session_id,
    role: row.role,
    content: row.content,
    referencedSkills: JSON.parse(row.referenced_skills_json),
    referencedTasks: JSON.parse(row.referenced_tasks_json),
    guidanceDistinction: row.guidance_distinction,
    createdAt: row.created_at,
  };
}

function getOrCreateSession(db: DatabaseSync, profileId: string): string {
  const existing = db
    .prepare(
      'SELECT id FROM chat_sessions WHERE profile_id = ? ORDER BY updated_at DESC LIMIT 1'
    )
    .get(profileId) as { id: string } | undefined;

  if (existing) return existing.id;

  const id = `chat-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO chat_sessions (id, profile_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, profileId, 'Career Guidance Session', now, now);
  return id;
}

export function getChatHistory(db: DatabaseSync): {
  sessionId: string | null;
  messages: ChatMessageRecord[];
} {
  const profile = getActiveProfile(db);
  if (!profile) return { sessionId: null, messages: [] };

  const session = db
    .prepare(
      'SELECT id FROM chat_sessions WHERE profile_id = ? ORDER BY updated_at DESC LIMIT 1'
    )
    .get(profile.id) as { id: string } | undefined;

  if (!session) return { sessionId: null, messages: [] };

  const rows = db
    .prepare(
      'SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC'
    )
    .all(session.id) as unknown as MessageRow[];

  return {
    sessionId: session.id,
    messages: rows.map(rowToMessage),
  };
}

export async function sendAssistantMessage(
  db: DatabaseSync,
  ai: AIClient,
  rawBody: unknown
): Promise<{
  sessionId: string;
  userMessage: ChatMessageRecord;
  assistantMessage: ChatMessageRecord;
}> {
  const { message } = AssistantChatRequestSchema.parse(rawBody);

  const profile = getActiveProfile(db);
  if (!profile) {
    throw new AppError(
      400,
      'PROFILE_REQUIRED',
      'Create or load a student profile before chatting with the CareerPilot Assistant.'
    );
  }

  const sessionId = getOrCreateSession(db, profile.id);
  const { messages: history } = getChatHistory(db);
  const assessment = getLatestAssessment(db);
  const skillGaps = assessment
    ? getSkillGapsForAssessment(db, assessment.id)
    : [];
  const roadmap = getCurrentRoadmap(db);
  const projects = getProjects(db);

  const aiReply = await answerCareerQuestion(ai, message, {
    profile,
    assessment,
    skillGaps,
    roadmap,
    projects,
    history,
  });

  const userMsgId = `msg-${crypto.randomUUID()}`;
  const assistantMsgId = `msg-${crypto.randomUUID()}`;
  const userTime = new Date().toISOString();
  const assistantTime = new Date(Date.now() + 1).toISOString();

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO chat_messages (
        id, session_id, role, content, referenced_skills_json,
        referenced_tasks_json, guidance_distinction, created_at
      ) VALUES (?, ?, 'user', ?, '[]', '[]', '', ?)`
    ).run(userMsgId, sessionId, message, userTime);

    db.prepare(
      `INSERT INTO chat_messages (
        id, session_id, role, content, referenced_skills_json,
        referenced_tasks_json, guidance_distinction, created_at
      ) VALUES (?, ?, 'assistant', ?, ?, ?, ?, ?)`
    ).run(
      assistantMsgId,
      sessionId,
      aiReply.reply,
      JSON.stringify(aiReply.referencedSkills),
      JSON.stringify(aiReply.referencedTasks),
      aiReply.guidanceDistinction,
      assistantTime
    );

    db.prepare('UPDATE chat_sessions SET updated_at = ? WHERE id = ?').run(
      assistantTime,
      sessionId
    );
  });

  const userRow = db
    .prepare('SELECT * FROM chat_messages WHERE id = ?')
    .get(userMsgId) as unknown as MessageRow;
  const assistantRow = db
    .prepare('SELECT * FROM chat_messages WHERE id = ?')
    .get(assistantMsgId) as unknown as MessageRow;

  return {
    sessionId,
    userMessage: rowToMessage(userRow),
    assistantMessage: rowToMessage(assistantRow),
  };
}
