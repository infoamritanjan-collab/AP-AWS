import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../../server/src/app.js';
import { createDatabase } from '../../server/src/database/db.js';
import { AppError } from '../../server/src/utils/errors.js';
import { MockAIClient } from './mockAi.js';

function createValidPdfBuffer(text: string): Buffer {
  const escaped = text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const streamContent = `BT\n/F1 12 Tf\n72 720 Td\n(${escaped}) Tj\nET\n`;

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

describe('CareerPilot Backend & Integration Scenarios', () => {
  const tempFiles: string[] = [];

  afterEach(() => {
    for (const file of tempFiles) {
      if (fs.existsSync(file)) fs.rmSync(file, { force: true });
    }
    tempFiles.length = 0;
  });

  function setupTestEnv(dbPath = ':memory:') {
    const db = createDatabase(dbPath);
    const ai = new MockAIClient();
    const app = createApp({ db, ai, enableRateLimit: false });
    return { db, ai, app };
  }

  it('Scenario A + B: Complete career planning, progress tracking & SQLite persistence across restart', async () => {
    const dbFile = path.join(os.tmpdir(), `careerpilot-test-${Date.now()}.db`);
    tempFiles.push(dbFile, `${dbFile}-wal`, `${dbFile}-shm`);

    const env1 = setupTestEnv(dbFile);

    // 1. Health check
    const health = await request(env1.app).get('/api/health').expect(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.database).toBe('connected');

    // 2. Load sample student profile (Product Manager, CS undergrad, 10 hrs/wk)
    const profileRes = await request(env1.app).post('/api/profile/sample').expect(200);
    expect(profileRes.body.profile.primaryTargetRole).toBe('Product Manager');
    expect(profileRes.body.profile.completionPercentage).toBeGreaterThan(70);

    // 3. Generate career assessment + skill gaps
    const asmtRes = await request(env1.app)
      .post('/api/assessment/generate')
      .expect(201);
    expect(asmtRes.body.assessment.targetRole).toBe('Product Manager');
    expect(asmtRes.body.skillGaps.length).toBeGreaterThanOrEqual(3);

    // 4. Generate 90-day roadmap
    const roadmapRes = await request(env1.app)
      .post('/api/roadmap/generate')
      .send({ preserveCompleted: true })
      .expect(201);
    expect(roadmapRes.body.roadmap.phases).toHaveLength(3);
    expect(roadmapRes.body.roadmap.tasks.length).toBeGreaterThanOrEqual(6);

    // 5. Complete three tasks (Scenario B)
    const tasksToComplete = roadmapRes.body.roadmap.tasks.slice(0, 3);
    for (const t of tasksToComplete) {
      const patchRes = await request(env1.app)
        .patch(`/api/tasks/${t.id}`)
        .send({ status: 'completed' })
        .expect(200);
      expect(patchRes.body.task.status).toBe('completed');
    }

    // 6. Generate project recommendations and mark one completed
    const projRes = await request(env1.app).post('/api/projects/recommend').expect(201);
    expect(projRes.body.projects.length).toBeGreaterThanOrEqual(3);
    const firstProject = projRes.body.projects[0];
    await request(env1.app)
      .patch(`/api/projects/${firstProject.id}`)
      .send({ status: 'completed', portfolioNotes: 'https://example.com/prd' })
      .expect(200);

    // Close DB to simulate server restart and reopen same SQLite file
    env1.db.close();
    const env2 = setupTestEnv(dbFile);

    const dashRes = await request(env2.app).get('/api/dashboard').expect(200);
    expect(dashRes.body.hasProfile).toBe(true);
    expect(dashRes.body.roadmapSummary.completedTasks).toBe(3);
    expect(dashRes.body.roadmapSummary.pendingTasks).toBe(
      roadmapRes.body.roadmap.tasks.length - 3
    );
    expect(dashRes.body.savedProjects).toHaveLength(1);
    expect(dashRes.body.savedProjects[0].status).toBe('completed');
    env2.db.close();
  });

  it('Scenario C: Profile update marks assessment/roadmap outdated and skill updates propagate', async () => {
    const { db, app } = setupTestEnv();
    const sampleRes = await request(app).post('/api/profile/sample').expect(200);
    const sample = sampleRes.body.profile;

    await request(app).post('/api/assessment/generate').expect(201);
    await request(app).post('/api/roadmap/generate').send({ preserveCompleted: true }).expect(201);

    // Wait a brief moment so updated_at strictly advances
    await new Promise((r) => setTimeout(r, 15));

    // Change target role to Software Engineer
    const updatedProfileRes = await request(app)
      .put('/api/profile')
      .send({
        name: sample.name,
        currentEducation: sample.currentEducation,
        degree: sample.degree,
        specialization: sample.specialization,
        university: sample.university,
        currentAcademicYear: sample.currentAcademicYear,
        graduationYear: sample.graduationYear,
        primaryTargetRole: 'Software Engineer',
        secondaryCareerInterests: sample.secondaryCareerInterests,
        preferredIndustries: sample.preferredIndustries,
        preferredWorkType: sample.preferredWorkType,
        longTermAmbitions: sample.longTermAmbitions,
        skills: sample.skills,
        leadershipExperience: sample.leadershipExperience,
        toolsAndPlatforms: sample.toolsAndPlatforms,
        experiences: sample.experiences,
        weeklyLearningHours: 15,
        preferredLearningStyle: sample.preferredLearningStyle,
        currentLearningPriorities: sample.currentLearningPriorities,
      })
      .expect(200);

    expect(updatedProfileRes.body.staleStatus.assessmentStale).toBe(true);
    expect(updatedProfileRes.body.staleStatus.roadmapStale).toBe(true);

    // Regenerate assessment -> history has 2 records
    await request(app).post('/api/assessment/generate').expect(201);
    const historyRes = await request(app).get('/api/assessment/history').expect(200);
    expect(historyRes.body.assessments).toHaveLength(2);
    expect(historyRes.body.assessments[0].targetRole).toBe('Software Engineer');

    // Update a skill proficiency and confirm profile sync + stale roadmap flag
    const gapsRes = await request(app).get('/api/skills/gaps').expect(200);
    const gapToUpdate = gapsRes.body.gaps[0];
    await new Promise((r) => setTimeout(r, 15));
    const skillUpdateRes = await request(app)
      .put(`/api/skills/${gapToUpdate.id}`)
      .send({ currentProficiency: 'Advanced' })
      .expect(200);
    expect(skillUpdateRes.body.skillGap.currentProficiency).toBe('Advanced');
    expect(skillUpdateRes.body.staleStatus.roadmapStale).toBe(true);
    db.close();
  });

  it('Scenario D: PDF Resume validation, scanned-PDF notice, and valid PDF extraction', async () => {
    const { db, app } = setupTestEnv();
    await request(app).post('/api/profile/sample').expect(200);

    // Reject non-PDF file
    await request(app)
      .post('/api/resume/analyze')
      .attach('resume', Buffer.from('plain text file'), 'resume.txt')
      .expect(400);

    // Scanned / empty PDF returns honest extractionStatus: 'scanned_or_empty'
    const emptyPdf = createValidPdfBuffer('Hi');
    const scannedRes = await request(app)
      .post('/api/resume/analyze')
      .attach('resume', emptyPdf, 'scanned.pdf')
      .expect(201);
    expect(scannedRes.body.resumeAnalysis.extractionStatus).toBe('scanned_or_empty');
    expect(scannedRes.body.resumeAnalysis.analysis).toBeNull();

    // Valid text-based PDF extracts text and returns structured Gemini review
    const validPdf = createValidPdfBuffer(
      'Maya Lin Computer Science Student Metro University Product Operations Intern CampusTech Labs SQL Python Figma Notion User Research'
    );
    const parsedRes = await request(app)
      .post('/api/resume/analyze')
      .attach('resume', validPdf, 'maya_resume.pdf')
      .expect(201);

    expect(parsedRes.body.resumeAnalysis.extractionStatus).toBe('success');
    expect(parsedRes.body.resumeAnalysis.analysis.detectedSkills.length).toBeGreaterThan(0);
    expect(parsedRes.body.resumeAnalysis.storagePolicyNote).toContain('does not store');
    db.close();
  });

  it('Scenario E: AI Assistant receives full student context and persists conversation history', async () => {
    const { db, ai, app } = setupTestEnv();
    await request(app).post('/api/profile/sample').expect(200);
    await request(app).post('/api/assessment/generate').expect(201);
    await request(app).post('/api/roadmap/generate').send({ preserveCompleted: true }).expect(201);

    const chatRes = await request(app)
      .post('/api/assistant/chat')
      .send({ message: 'What should I learn this week?' })
      .expect(201);

    expect(chatRes.body.assistantMessage.content).toContain('RM-P1-01');
    expect(chatRes.body.assistantMessage.referencedSkills).toContain('User Research & Discovery');

    // Verify the prompt sent to AI contained profile, skill gaps, and roadmap task context
    const lastAiCall = ai.calls.at(-1)!;
    expect(lastAiCall.prompt).toContain('Product Manager');
    expect(lastAiCall.prompt).toContain('RM-P1-01');
    expect(lastAiCall.prompt).toContain('User Research & Discovery');

    const historyRes = await request(app).get('/api/assistant/history').expect(200);
    expect(historyRes.body.messages).toHaveLength(2);
    db.close();
  });

  it('Error resilience: AI failure preserves existing saved data and returns structured error', async () => {
    const { db, ai, app } = setupTestEnv();
    await request(app).post('/api/profile/sample').expect(200);
    await request(app).post('/api/assessment/generate').expect(201);

    ai.failNextWithError = new AppError(
      503,
      'AI_UNAVAILABLE',
      'Gemini service temporarily unavailable.'
    );

    const failRes = await request(app)
      .post('/api/assessment/generate')
      .expect(503);
    expect(failRes.body.error.code).toBe('AI_UNAVAILABLE');

    // Existing assessment must remain intact
    const latestRes = await request(app).get('/api/assessment/latest').expect(200);
    expect(latestRes.body.assessment).not.toBeNull();
    db.close();
  });
});
