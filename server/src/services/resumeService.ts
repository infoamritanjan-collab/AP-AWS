import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { ResumeAnalysisRecord } from '../../../shared/schemas/index.js';
import { analyzeResume, type AIClient } from '../ai/index.js';
import { AppError } from '../utils/errors.js';
import { extractTextFromPdfBuffer } from '../utils/pdfExtractor.js';
import { getActiveProfile } from './profileService.js';

interface ResumeRow {
  id: string;
  profile_id: string;
  file_name: string;
  file_size_bytes: number;
  page_count: number;
  extracted_character_count: number;
  extraction_status: 'success' | 'scanned_or_empty' | 'failed';
  extraction_notice: string;
  storage_policy_note: string;
  analysis_json: string | null;
  created_at: string;
}

const STORAGE_POLICY_NOTE =
  'Privacy policy: Original PDF files are processed strictly in server memory for text extraction and are immediately discarded — CareerPilot does not store your raw resume file permanently.';

function rowToRecord(row: ResumeRow): ResumeAnalysisRecord {
  return {
    id: row.id,
    profileId: row.profile_id,
    fileName: row.file_name,
    fileSizeBytes: row.file_size_bytes,
    pageCount: row.page_count,
    extractedCharacterCount: row.extracted_character_count,
    extractionStatus: row.extraction_status,
    extractionNotice: row.extraction_notice,
    storagePolicyNote: row.storage_policy_note,
    analysis: row.analysis_json ? JSON.parse(row.analysis_json) : null,
    createdAt: row.created_at,
  };
}

export async function analyzeAndSaveResume(
  db: DatabaseSync,
  ai: AIClient,
  input: {
    fileName: string;
    fileSizeBytes: number;
    buffer: Buffer;
  }
): Promise<ResumeAnalysisRecord> {
  const profile = getActiveProfile(db);
  if (!profile) {
    throw new AppError(
      400,
      'PROFILE_REQUIRED',
      'Please create or load a student profile before analyzing a resume so we can evaluate relevance against your target role.'
    );
  }

  const extraction = await extractTextFromPdfBuffer(input.buffer);
  const now = new Date().toISOString();
  const id = `res-${crypto.randomUUID()}`;

  if (extraction.status === 'scanned_or_empty') {
    db.prepare(
      `INSERT INTO resume_analyses (
        id, profile_id, file_name, file_size_bytes, page_count,
        extracted_character_count, extraction_status, extraction_notice,
        storage_policy_note, analysis_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      profile.id,
      input.fileName,
      input.fileSizeBytes,
      extraction.pageCount,
      extraction.characterCount,
      'scanned_or_empty',
      extraction.notice,
      STORAGE_POLICY_NOTE,
      null,
      now
    );
    return getLatestResumeAnalysis(db)!;
  }

  const aiAnalysis = await analyzeResume(ai, extraction.text, profile);

  db.prepare(
    `INSERT INTO resume_analyses (
      id, profile_id, file_name, file_size_bytes, page_count,
      extracted_character_count, extraction_status, extraction_notice,
      storage_policy_note, analysis_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    profile.id,
    input.fileName,
    input.fileSizeBytes,
    extraction.pageCount,
    extraction.characterCount,
    'success',
    extraction.notice,
    STORAGE_POLICY_NOTE,
    JSON.stringify(aiAnalysis),
    now
  );

  return getLatestResumeAnalysis(db)!;
}

export function getLatestResumeAnalysis(
  db: DatabaseSync
): ResumeAnalysisRecord | null {
  const profile = getActiveProfile(db);
  if (!profile) return null;
  const row = db
    .prepare(
      'SELECT * FROM resume_analyses WHERE profile_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(profile.id) as ResumeRow | undefined;
  return row ? rowToRecord(row) : null;
}
