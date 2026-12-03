import type { DashboardResponse } from '@shared/schemas/index';
import {
  ArrowRight,
  Compass,
  FolderKanban,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorBanner,
  GapBadge,
  LoadingSkeleton,
  ProgressBar,
  StaleBanner,
} from '../components/StatusComponents';
import { apiClient } from '../services/apiClient';

export function DashboardPage() {
  const { refreshWorkspace } = useWorkspace();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingSample, setLoadingSample] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleLoadSample() {
    setLoadingSample(true);
    try {
      await apiClient.loadSampleProfile();
      await refreshWorkspace();
      await loadDashboard();
      notify('Sample CS Student → Product Manager profile loaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load sample.', 'error');
    } finally {
      setLoadingSample(false);
    }
  }

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error || !data) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 9 · Unified Dashboard"
          title="Career Progress Dashboard"
          subtitle="Live overview calculated from your persisted SQLite workspace records."
        />
        <ErrorBanner
          message={error || 'Unable to load dashboard.'}
          onRetry={loadDashboard}
        />
      </div>
    );
  }

  if (!data.hasProfile || !data.profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 9 · Unified Dashboard"
          title="Welcome to CareerPilot"
          subtitle="Turn career confusion into a measurable, AI-guided 90-day action plan."
        />
        <EmptyState
          icon={<Compass size={24} />}
          title="No student profile in the workspace yet"
          description="Complete the guided onboarding flow to create your career profile, or explore immediately with the optional CS Student → Product Manager sample profile."
          action={
            <div className="row-wrap">
              <Link to="/onboarding" className="btn btn-primary">
                Start Onboarding
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loadingSample}
                onClick={handleLoadSample}
              >
                <Sparkles size={16} aria-hidden="true" />
                {loadingSample ? 'Loading...' : 'Load Sample Profile'}
              </button>
            </div>
          }
        />
      </div>
    );
  }

  const { profile, roadmapSummary, staleStatus, recommendedNextAction } = data;

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 9 · Unified Progress Dashboard"
        title={`${profile.name}'s Career Command Center`}
        subtitle={`All metrics below are computed directly from your saved SQLite records for ${data.selectedCareer}.`}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(recommendedNextAction.route)}
          >
            {recommendedNextAction.actionLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        }
      />

      <StaleBanner
        show={staleStatus.reasons.length > 0}
        title="Some generated plans are out of date"
        message={staleStatus.reasons.join(' ')}
        actionLabel="Review Assessment"
        actionTo="/assessment"
      />

      {/* Recommended Next Action */}
      <section className="card card--accent stack-sm" aria-labelledby="next-action-heading">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div>
            <div className="page-eyebrow">Recommended Next Action</div>
            <h2 id="next-action-heading">{recommendedNextAction.title}</h2>
            <p style={{ color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
              {recommendedNextAction.description}
            </p>
          </div>
          <Link to={recommendedNextAction.route} className="btn btn-pine">
            {recommendedNextAction.actionLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Top KPI Cards (real DB stats) */}
      <section className="grid-4" aria-label="Workspace metrics">
        <div className="card stack-sm">
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Selected Career</div>
          <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{data.selectedCareer}</div>
          <span className="badge badge--info" style={{ alignSelf: 'flex-start' }}>
            {profile.weeklyLearningHours} hrs / week
          </span>
        </div>
        <div className="card stack-sm">
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Development Phase</div>
          <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
            {data.currentDevelopmentPhase}
          </div>
          <span className="badge badge--neutral" style={{ alignSelf: 'flex-start' }}>
            Profile {profile.completionPercentage}% complete
          </span>
        </div>
        <div className="card stack-sm">
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Roadmap Completion</div>
          <div className="tabular-nums" style={{ fontWeight: 700, fontSize: '1.5rem', color: 'var(--accent-pine)' }}>
            {roadmapSummary.completionPercent}%
          </div>
          <div className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
            {roadmapSummary.completedTasks} completed · {roadmapSummary.pendingTasks} pending
          </div>
        </div>
        <div className="card stack-sm">
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Saved Portfolio Projects</div>
          <div className="tabular-nums" style={{ fontWeight: 700, fontSize: '1.5rem' }}>
            {data.savedProjects.length}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
            {data.savedProjects.filter((p) => p.status === 'completed').length} completed
          </div>
        </div>
      </section>

      {/* Roadmap Phase Breakdown + Profile Summary */}
      <div className="grid-2">
        <section className="card stack-md" aria-labelledby="dash-roadmap-heading">
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <h2 id="dash-roadmap-heading">90-Day Roadmap Progress</h2>
            <Link to="/roadmap" className="btn btn-ghost btn-sm">
              Open Roadmap
            </Link>
          </div>
          {roadmapSummary.hasRoadmap ? (
            <div className="stack-md">
              {roadmapSummary.phaseProgress.map((ph) => (
                <ProgressBar
                  key={ph.phase}
                  label={ph.label}
                  value={ph.completed}
                  max={ph.total}
                  detail={`${ph.completed}/${ph.total} tasks (${ph.percent}%)`}
                />
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              No roadmap generated yet. Run your career assessment and generate your 90-day roadmap to track phase-by-phase progress here.
            </p>
          )}
        </section>

        <section className="card stack-md" aria-labelledby="dash-profile-heading">
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <h2 id="dash-profile-heading">Student Profile Summary</h2>
            <Link to="/profile" className="btn btn-ghost btn-sm">
              Edit Profile
            </Link>
          </div>
          <div className="stack-sm" style={{ fontSize: '0.9rem' }}>
            <div>
              <strong>Education:</strong>{' '}
              {[profile.degree, profile.specialization, profile.university]
                .filter(Boolean)
                .join(' · ') || profile.currentEducation || 'Not specified'}
            </div>
            <div>
              <strong>Skills logged:</strong> {profile.skills.length} skills,{' '}
              {profile.toolsAndPlatforms.length} tools
            </div>
            <div>
              <strong>Experiences logged:</strong> {profile.experiences.length} entries
            </div>
          </div>
          {data.topStrengths.length > 0 && (
            <div>
              <h3 style={{ fontSize: '0.88rem', marginBottom: '0.4rem' }}>
                <UserCheck
                  size={14}
                  style={{ display: 'inline', verticalAlign: '-2px', marginRight: '5px', color: 'var(--accent-pine)' }}
                  aria-hidden="true"
                />
                Top Strengths (from Latest Assessment)
              </h3>
              <ul style={{ margin: 0, paddingInlineStart: '1.15rem', fontSize: '0.875rem' }}>
                {data.topStrengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Top Priority Skill Gaps & Saved Projects */}
      <div className="grid-2">
        <section className="card stack-md" aria-labelledby="dash-gaps-heading">
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <h2 id="dash-gaps-heading">Highest-Priority Skill Gaps</h2>
            <Link to="/skills" className="btn btn-ghost btn-sm">
              View All Skills
            </Link>
          </div>
          {data.topSkillGaps.length > 0 ? (
            <div className="stack-sm">
              {data.topSkillGaps.map((gap) => (
                <div
                  key={gap.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.92rem' }}>{gap.skillName}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                      {gap.currentProficiency} → {gap.expectedProficiency}
                    </div>
                  </div>
                  <GapBadge gapLevel={gap.gapLevel} />
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              Generate a Career Assessment to inspect quantified skill gaps.
            </p>
          )}
        </section>

        <section className="card stack-md" aria-labelledby="dash-projects-heading">
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <h2 id="dash-projects-heading">Saved Portfolio Projects</h2>
            <Link to="/projects" className="btn btn-ghost btn-sm">
              Explore Projects
            </Link>
          </div>
          {data.savedProjects.length > 0 ? (
            <div className="stack-sm">
              {data.savedProjects.map((proj) => (
                <div
                  key={proj.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.92rem' }}>{proj.projectName}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                      {proj.estimatedTime} · {proj.difficulty}
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      proj.status === 'completed'
                        ? 'badge--pine'
                        : proj.status === 'in_progress'
                          ? 'badge--beacon'
                          : 'badge--info'
                    }`}
                  >
                    {proj.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              <FolderKanban
                size={18}
                style={{ display: 'inline', verticalAlign: '-3px', marginRight: '6px' }}
                aria-hidden="true"
              />
              Save or start a recommended project to track your portfolio deliverables here.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
