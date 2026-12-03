import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../client/src/app/App';
import { ToastProvider } from '../../client/src/app/ToastContext';
import { WorkspaceProvider } from '../../client/src/app/WorkspaceContext';

function renderAt(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <WorkspaceProvider>
          <AppRoutes />
        </WorkspaceProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('CareerPilot Frontend Flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Landing Page with Get Started CTA and Career Categories', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/profile')) {
        return new Response(
          JSON.stringify({
            profile: null,
            staleStatus: {
              assessmentStale: false,
              skillGapsStale: false,
              roadmapStale: false,
              projectsStale: false,
              reasons: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ status: 'ok', database: 'connected', aiConfigured: true, aiModel: 'gemini-3.8-flash' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    renderAt('/');

    expect(
      await screen.findByRole('heading', { name: /turn career confusion into a measurable 90-day action plan/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /get started — build your profile/i })).toHaveAttribute(
      'href',
      '/onboarding'
    );
    expect(screen.getByText(/Product & Strategy/i)).toBeInTheDocument();
  });

  it('validates onboarding form and submits profile across wizard steps', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/api/profile') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        return new Response(
          JSON.stringify({
            profile: {
              ...body,
              id: 'prof-1',
              completionPercentage: 65,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            staleStatus: {
              assessmentStale: false,
              skillGapsStale: false,
              roadmapStale: false,
              projectsStale: false,
              reasons: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/assessment/history')) {
        return new Response(JSON.stringify({ assessments: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/profile')) {
        return new Response(
          JSON.stringify({
            profile: null,
            staleStatus: {
              assessmentStale: false,
              skillGapsStale: false,
              roadmapStale: false,
              projectsStale: false,
              reasons: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ status: 'ok', database: 'connected', aiConfigured: true, aiModel: 'gemini-3.8-flash' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    renderAt('/onboarding');

    // Attempt next without filling required Full Name -> shows inline validation error
    const nextBtn = await screen.findByRole('button', { name: /next: career preferences/i });
    await user.click(nextBtn);
    expect(await screen.findByText(/please enter your full name/i)).toBeInTheDocument();

    // Fill name and advance through steps
    await user.type(screen.getByLabelText(/full name/i), 'Jordan Patel');
    await user.click(nextBtn);

    // Step 2: Select preset Product Manager
    await user.click(await screen.findByRole('button', { name: 'Product Manager' }));
    await user.click(screen.getByRole('button', { name: /next: skills & tools/i }));

    // Step 3 -> Step 4 -> Step 5 -> Save
    await user.click(await screen.findByRole('button', { name: /next: experiences/i }));
    await user.click(await screen.findByRole('button', { name: /next: learning preferences/i }));

    const saveBtn = await screen.findByRole('button', { name: /save profile & continue/i });
    await user.click(saveBtn);

    await waitFor(() => {
      const putCall = fetchMock.mock.calls.find(
        ([u, i]) => String(u).endsWith('/api/profile') && i?.method === 'PUT'
      );
      expect(putCall).toBeTruthy();
    });
  });

  it('toggles roadmap task completion and persists via PATCH /api/tasks/:id', async () => {
    const user = userEvent.setup();
    let taskStatus: 'pending' | 'completed' = 'pending';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/api/tasks/t-1') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body));
        taskStatus = body.status;
        return new Response(
          JSON.stringify({
            task: {
              id: 't-1',
              roadmapId: 'rm-1',
              taskCode: 'RM-P1-01',
              title: 'Write a 2-page Product Teardown',
              description: 'Analyze user loop and metrics.',
              relatedSkill: 'Product Strategy',
              skillGapId: null,
              phase: 'phase_1',
              weekRange: 'Weeks 1–2',
              priority: 'High',
              estimatedEffort: '4 hours',
              status: taskStatus,
              completedAt: taskStatus === 'completed' ? new Date().toISOString() : null,
              sortOrder: 0,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/roadmap/current')) {
        return new Response(
          JSON.stringify({
            roadmap: {
              id: 'rm-1',
              profileId: 'prof-1',
              assessmentId: 'asmt-1',
              targetRole: 'Product Manager',
              summary: '90-day PM roadmap',
              weeklyCommitmentNote: '10 hrs/wk',
              phases: [
                {
                  phase: 'phase_1',
                  title: 'DAYS 1–30: BUILD THE FOUNDATION',
                  daysRange: 'Days 1–30',
                  focusSummary: 'Foundation',
                  learningObjectives: ['Learn core concepts'],
                  weeklyGoals: ['Complete teardown'],
                },
                {
                  phase: 'phase_2',
                  title: 'DAYS 31–60: DEVELOP PRACTICAL SKILLS',
                  daysRange: 'Days 31–60',
                  focusSummary: 'Practice',
                  learningObjectives: ['Build PRD'],
                  weeklyGoals: ['Ship case'],
                },
                {
                  phase: 'phase_3',
                  title: 'DAYS 61–90: DEMONSTRATE READINESS',
                  daysRange: 'Days 61–90',
                  focusSummary: 'Readiness',
                  learningObjectives: ['Mock interviews'],
                  weeklyGoals: ['Apply'],
                },
              ],
              tasks: [
                {
                  id: 't-1',
                  roadmapId: 'rm-1',
                  taskCode: 'RM-P1-01',
                  title: 'Write a 2-page Product Teardown',
                  description: 'Analyze user loop and metrics.',
                  relatedSkill: 'Product Strategy',
                  skillGapId: null,
                  phase: 'phase_1',
                  weekRange: 'Weeks 1–2',
                  priority: 'High',
                  estimatedEffort: '4 hours',
                  status: taskStatus,
                  completedAt: null,
                  sortOrder: 0,
                },
              ],
              profileUpdatedAtSnapshot: '2026-12-03T10:00:00Z',
              isOutdated: false,
              createdAt: '2026-12-03T10:00:00Z',
            },
            staleStatus: {
              assessmentStale: false,
              skillGapsStale: false,
              roadmapStale: false,
              projectsStale: false,
              reasons: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/profile')) {
        return new Response(
          JSON.stringify({
            profile: {
              id: 'prof-1',
              name: 'Aarav Mehta',
              currentEducation: 'Undergraduate',
              degree: 'B.Tech',
              specialization: 'CS',
              university: 'Tech Univ',
              currentAcademicYear: '3rd Year',
              graduationYear: '2027',
              primaryTargetRole: 'Product Manager',
              secondaryCareerInterests: [],
              preferredIndustries: [],
              preferredWorkType: 'Internship',
              longTermAmbitions: '',
              skills: [],
              leadershipExperience: '',
              toolsAndPlatforms: [],
              experiences: [],
              weeklyLearningHours: 10,
              preferredLearningStyle: 'hands_on_projects',
              currentLearningPriorities: [],
              completionPercentage: 80,
              createdAt: '2026-12-03T10:00:00Z',
              updatedAt: '2026-12-03T10:00:00Z',
            },
            staleStatus: {
              assessmentStale: false,
              skillGapsStale: false,
              roadmapStale: false,
              projectsStale: false,
              reasons: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ status: 'ok', database: 'connected', aiConfigured: true, aiModel: 'gemini-3.8-flash' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    renderAt('/roadmap');

    expect(await screen.findByText('Write a 2-page Product Teardown')).toBeInTheDocument();
    const markBtn = screen.getByRole('button', { name: /mark complete/i });
    await user.click(markBtn);

    expect(await screen.findByRole('button', { name: /undo complete/i })).toBeInTheDocument();
  });
});
