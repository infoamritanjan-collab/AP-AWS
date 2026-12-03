import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import multer from 'multer';
import { StudentProfileInputSchema } from '../../../shared/schemas/index.js';
import type { AIClient } from '../ai/index.js';
import { createAIRateLimiter } from '../middleware/rateLimiter.js';
import {
  generateAssessment,
  getAssessmentHistory,
  getLatestAssessment,
} from '../services/assessmentService.js';
import { getChatHistory, sendAssistantMessage } from '../services/assistantService.js';
import { getDashboardData } from '../services/dashboardService.js';
import {
  getActiveProfile,
  loadSampleProfile,
  resetWorkspace,
  upsertProfile,
} from '../services/profileService.js';
import {
  getProjects,
  recommendProjects,
  updateProjectState,
} from '../services/projectService.js';
import {
  analyzeAndSaveResume,
  getLatestResumeAnalysis,
} from '../services/resumeService.js';
import {
  generateRoadmap,
  getCurrentRoadmap,
  updateTaskStatus,
} from '../services/roadmapService.js';
import {
  getCurrentSkillGaps,
  updateSkillGapProficiency,
} from '../services/skillGapService.js';
import { computeStaleStatus } from '../services/staleService.js';
import { AppError } from '../utils/errors.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime =
      file.mimetype === 'application/pdf' ||
      file.mimetype === 'application/x-pdf' ||
      file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      cb(
        new AppError(
          400,
          'UNSUPPORTED_FILE_TYPE',
          'Only PDF files (.pdf) are accepted for resume analysis.'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export function createApiRouter(
  db: DatabaseSync,
  ai: AIClient,
  options: { enableRateLimit?: boolean } = {}
): Router {
  const router = Router();
  const aiLimiter = createAIRateLimiter(options.enableRateLimit ?? true);

  // Health
  router.get('/health', (_req, res) => {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok: number };
    res.json({
      status: 'ok',
      database: row.ok === 1 ? 'connected' : 'error',
      aiConfigured: ai.isConfigured(),
      aiModel: ai.getModelName(),
      timestamp: new Date().toISOString(),
    });
  });

  // Profile
  router.get('/profile', (_req, res) => {
    const profile = getActiveProfile(db);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ profile, staleStatus });
  });

  router.put('/profile', (req, res) => {
    const parsed = StudentProfileInputSchema.parse(req.body);
    const profile = upsertProfile(db, parsed);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ profile, staleStatus });
  });

  router.post('/profile/sample', (_req, res) => {
    const profile = loadSampleProfile(db);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ profile, staleStatus });
  });

  router.delete('/profile', (_req, res) => {
    resetWorkspace(db);
    res.json({ reset: true });
  });

  // Resume
  router.post(
    '/resume/analyze',
    aiLimiter,
    upload.single('resume'),
    async (req, res, next) => {
      try {
        if (!req.file) {
          throw new AppError(
            400,
            'FILE_REQUIRED',
            'Please select a PDF resume file to upload.'
          );
        }
        const record = await analyzeAndSaveResume(db, ai, {
          fileName: req.file.originalname,
          fileSizeBytes: req.file.size,
          buffer: req.file.buffer,
        });
        res.status(201).json({ resumeAnalysis: record });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/resume/latest', (_req, res) => {
    const resumeAnalysis = getLatestResumeAnalysis(db);
    res.json({ resumeAnalysis });
  });

  // Assessment
  router.post('/assessment/generate', aiLimiter, async (_req, res, next) => {
    try {
      const result = await generateAssessment(db, ai);
      const profile = getActiveProfile(db);
      const staleStatus = computeStaleStatus(db, profile);
      res.status(201).json({ ...result, staleStatus });
    } catch (err) {
      next(err);
    }
  });

  router.get('/assessment/latest', (_req, res) => {
    const assessment = getLatestAssessment(db);
    const profile = getActiveProfile(db);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ assessment, staleStatus });
  });

  router.get('/assessment/history', (_req, res) => {
    const assessments = getAssessmentHistory(db);
    res.json({ assessments });
  });

  // Skills
  router.get('/skills/gaps', (_req, res) => {
    const result = getCurrentSkillGaps(db);
    const profile = getActiveProfile(db);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ ...result, staleStatus });
  });

  router.put('/skills/:id', (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const skillGap = updateSkillGapProficiency(db, id, req.body);
    const profile = getActiveProfile(db);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ skillGap, staleStatus });
  });

  // Roadmap & Tasks
  router.post('/roadmap/generate', aiLimiter, async (req, res, next) => {
    try {
      const roadmap = await generateRoadmap(db, ai, req.body);
      const profile = getActiveProfile(db);
      const staleStatus = computeStaleStatus(db, profile);
      res.status(201).json({ roadmap, staleStatus });
    } catch (err) {
      next(err);
    }
  });

  router.get('/roadmap/current', (_req, res) => {
    const roadmap = getCurrentRoadmap(db);
    const profile = getActiveProfile(db);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ roadmap, staleStatus });
  });

  router.patch('/tasks/:id', (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const task = updateTaskStatus(db, id, req.body);
    res.json({ task });
  });

  // Projects
  router.post('/projects/recommend', aiLimiter, async (_req, res, next) => {
    try {
      const projects = await recommendProjects(db, ai);
      const profile = getActiveProfile(db);
      const staleStatus = computeStaleStatus(db, profile);
      res.status(201).json({ projects, staleStatus });
    } catch (err) {
      next(err);
    }
  });

  router.get('/projects', (_req, res) => {
    const projects = getProjects(db);
    const profile = getActiveProfile(db);
    const staleStatus = computeStaleStatus(db, profile);
    res.json({ projects, staleStatus });
  });

  router.patch('/projects/:id', (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const project = updateProjectState(db, id, req.body);
    res.json({ project });
  });

  // Assistant
  router.post('/assistant/chat', aiLimiter, async (req, res, next) => {
    try {
      const result = await sendAssistantMessage(db, ai, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/assistant/history', (_req, res) => {
    const history = getChatHistory(db);
    res.json(history);
  });

  // Dashboard
  router.get('/dashboard', (_req, res) => {
    const dashboard = getDashboardData(db);
    res.json(dashboard);
  });

  return router;
}
