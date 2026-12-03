import type { DatabaseSync } from 'node:sqlite';
import type { DashboardResponse } from '../../../shared/schemas/index.js';
import { GAP_LEVELS, ROADMAP_PHASES } from '../../../shared/types/index.js';
import {
  getLatestAssessment,
  getSkillGapsForAssessment,
} from './assessmentService.js';
import { getActiveProfile } from './profileService.js';
import { getProjects } from './projectService.js';
import { getCurrentRoadmap } from './roadmapService.js';
import { computeStaleStatus } from './staleService.js';

const PHASE_LABELS: Record<(typeof ROADMAP_PHASES)[number], string> = {
  phase_1: 'Days 1–30: Foundation',
  phase_2: 'Days 31–60: Practical Skills',
  phase_3: 'Days 61–90: Readiness',
};

const GAP_RANK: Record<(typeof GAP_LEVELS)[number], number> = {
  Critical: 4,
  Significant: 3,
  Moderate: 2,
  Small: 1,
  None: 0,
};

export function getDashboardData(db: DatabaseSync): DashboardResponse {
  const profile = getActiveProfile(db);
  const staleStatus = computeStaleStatus(db, profile);

  if (!profile) {
    return {
      hasProfile: false,
      profile: null,
      selectedCareer: null,
      currentDevelopmentPhase: 'Profile Onboarding',
      latestAssessment: null,
      topStrengths: [],
      topSkillGaps: [],
      roadmapSummary: {
        hasRoadmap: false,
        roadmapId: null,
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        completionPercent: 0,
        phaseProgress: ROADMAP_PHASES.map((phase) => ({
          phase,
          label: PHASE_LABELS[phase],
          total: 0,
          completed: 0,
          percent: 0,
        })),
      },
      savedProjects: [],
      recommendedNextAction: {
        title: 'Complete your Student Career Profile',
        description:
          'Tell CareerPilot about your academic background, target role, skills, and weekly learning hours to unlock AI assessment and roadmapping.',
        route: '/onboarding',
        actionLabel: 'Start Onboarding',
        sourceType: 'onboarding',
      },
      staleStatus,
    };
  }

  const latestAssessment = getLatestAssessment(db);
  const allGaps = latestAssessment
    ? getSkillGapsForAssessment(db, latestAssessment.id)
    : [];

  const topSkillGaps = [...allGaps]
    .filter((g) => g.gapLevel !== 'None')
    .sort((a, b) => GAP_RANK[b.gapLevel] - GAP_RANK[a.gapLevel])
    .slice(0, 5);

  const roadmap = getCurrentRoadmap(db);
  const tasks = roadmap?.tasks ?? [];
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = tasks.length - completedTasks;
  const completionPercent =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const phaseProgress = ROADMAP_PHASES.map((phase) => {
    const phaseTasks = tasks.filter((t) => t.phase === phase);
    const done = phaseTasks.filter((t) => t.status === 'completed').length;
    return {
      phase,
      label: PHASE_LABELS[phase],
      total: phaseTasks.length,
      completed: done,
      percent:
        phaseTasks.length > 0 ? Math.round((done / phaseTasks.length) * 100) : 0,
    };
  });

  // Determine current development phase from real roadmap progress
  let currentDevelopmentPhase = 'Career Discovery & Assessment';
  if (roadmap && tasks.length > 0) {
    const firstIncompletePhase = phaseProgress.find(
      (p) => p.total > 0 && p.completed < p.total
    );
    currentDevelopmentPhase = firstIncompletePhase
      ? firstIncompletePhase.label
      : '90-Day Roadmap Completed';
  } else if (latestAssessment) {
    currentDevelopmentPhase = 'Skill Gap & Roadmap Planning';
  }

  const allProjects = getProjects(db);
  const savedProjects = allProjects.filter((p) => p.status !== 'recommended');

  // Derive recommended next action strictly from database state
  let recommendedNextAction: DashboardResponse['recommendedNextAction'];

  const nextPendingTask =
    tasks.find((t) => t.status === 'pending' && t.priority === 'High') ??
    tasks.find((t) => t.status === 'pending');

  if (!latestAssessment) {
    recommendedNextAction = {
      title: `Run AI Career Assessment for ${profile.primaryTargetRole}`,
      description:
        'Generate your grounded suitability observations, competencies, and quantified skill gap map.',
      route: '/assessment',
      actionLabel: 'Generate Assessment',
      sourceType: 'assessment',
    };
  } else if (!roadmap) {
    recommendedNextAction = {
      title: 'Build your personalized 90-Day Career Roadmap',
      description: `Turn your ${allGaps.length} analyzed competencies into a 3-phase action plan tailored to ${profile.weeklyLearningHours} hrs/week.`,
      route: '/roadmap',
      actionLabel: 'Generate 90-Day Roadmap',
      sourceType: 'roadmap',
    };
  } else if (nextPendingTask) {
    recommendedNextAction = {
      title: `${nextPendingTask.taskCode}: ${nextPendingTask.title}`,
      description: `${nextPendingTask.priority} priority task for ${nextPendingTask.relatedSkill} (${nextPendingTask.estimatedEffort}).`,
      route: '/roadmap',
      actionLabel: 'Open Roadmap Task',
      sourceType: 'roadmap_task',
    };
  } else if (allProjects.length === 0) {
    recommendedNextAction = {
      title: 'Generate Tailored Portfolio Projects',
      description:
        'Apply your roadmap skills with practical projects aligned to your skill gaps.',
      route: '/projects',
      actionLabel: 'Recommend Projects',
      sourceType: 'projects',
    };
  } else {
    recommendedNextAction = {
      title: 'Review Portfolio & Interview Readiness',
      description:
        'All current roadmap tasks are complete! Polish your portfolio projects or practice with the Career Assistant.',
      route: '/projects',
      actionLabel: 'View Projects',
      sourceType: 'projects',
    };
  }

  return {
    hasProfile: true,
    profile,
    selectedCareer: profile.primaryTargetRole,
    currentDevelopmentPhase,
    latestAssessment,
    topStrengths: latestAssessment?.existingStrengths.slice(0, 4) ?? [],
    topSkillGaps,
    roadmapSummary: {
      hasRoadmap: Boolean(roadmap),
      roadmapId: roadmap?.id ?? null,
      totalTasks: tasks.length,
      completedTasks,
      pendingTasks,
      completionPercent,
      phaseProgress,
    },
    savedProjects,
    recommendedNextAction,
    staleStatus,
  };
}
