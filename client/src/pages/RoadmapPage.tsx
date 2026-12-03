import type { RoadmapRecord, RoadmapTaskRecord } from '@shared/schemas/index';
import type { RoadmapPhaseKey } from '@shared/types/index';
import {
  CheckCircle2,
  Circle,
  Clock,
  Map as MapIcon,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PriorityBadge,
  ProgressBar,
  StaleBanner,
} from '../components/StatusComponents';
import { apiClient } from '../services/apiClient';

const PHASE_FILTER_OPTIONS: Array<{ value: 'all' | RoadmapPhaseKey; label: string }> = [
  { value: 'all', label: 'All Phases' },
  { value: 'phase_1', label: 'Phase 1 (Days 1–30)' },
  { value: 'phase_2', label: 'Phase 2 (Days 31–60)' },
  { value: 'phase_3', label: 'Phase 3 (Days 61–90)' },
];

export function RoadmapPage() {
  const { profile, staleStatus, loading: workspaceLoading, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();

  const [roadmap, setRoadmap] = useState<RoadmapRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [phaseFilter, setPhaseFilter] = useState<'all' | RoadmapPhaseKey>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [confirmRegenOpen, setConfirmRegenOpen] = useState(false);

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getCurrentRoadmap();
      setRoadmap(res.roadmap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load roadmap.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoadmap();
  }, [loadRoadmap]);

  async function handleGenerate(preserveCompleted: boolean) {
    setGenerating(true);
    setError(null);
    try {
      const res = await apiClient.generateRoadmap(preserveCompleted);
      setRoadmap(res.roadmap);
      setConfirmRegenOpen(false);
      await refreshWorkspace();
      notify('90-Day Career Roadmap generated and saved.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate roadmap.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setGenerating(false);
    }
  }

  async function handleToggleTask(task: RoadmapTaskRecord) {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTogglingTaskId(task.id);
    setError(null);
    try {
      const res = await apiClient.updateTaskStatus(task.id, nextStatus);
      setRoadmap((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === task.id ? res.task : t)),
            }
          : prev
      );
      notify(
        nextStatus === 'completed'
          ? `Completed ${task.taskCode}: ${task.title}`
          : `Reopened ${task.taskCode}: ${task.title}`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update task.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setTogglingTaskId(null);
    }
  }

  if (workspaceLoading || loading) return <LoadingSkeleton rows={3} />;

  if (!profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 6 · 90-Day Career Roadmap"
          title="Personalized 90-Day Roadmap"
          subtitle="Structured 3-phase action plan built from your profile, assessment, and skill gaps."
        />
        <EmptyState
          title="Create your profile first"
          description="Complete onboarding and generate an assessment before creating your 90-day roadmap."
          action={
            <Link to="/onboarding" className="btn btn-primary">
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const totalTasks = roadmap?.tasks.length ?? 0;
  const completedTasks = roadmap?.tasks.filter((t) => t.status === 'completed').length ?? 0;
  const pendingTasks = totalTasks - completedTasks;

  const filteredTasks = (roadmap?.tasks ?? []).filter((t) => {
    if (phaseFilter !== 'all' && t.phase !== phaseFilter) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 6 · 90-Day Action Plan"
        title={`90-Day Roadmap${roadmap ? ` · ${roadmap.targetRole}` : ''}`}
        subtitle={`Calibrated to your ${profile.weeklyLearningHours} hrs/week availability across three connected 30-day phases.`}
        actions={
          roadmap ? (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={generating}
              onClick={() => setConfirmRegenOpen(true)}
            >
              <RefreshCw size={16} aria-hidden="true" />
              {generating ? 'Regenerating...' : 'Regenerate Roadmap'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={generating}
              onClick={() => handleGenerate(true)}
            >
              <Sparkles size={16} aria-hidden="true" />
              {generating ? 'Generating Roadmap...' : 'Generate 90-Day Roadmap'}
            </button>
          )
        }
      />

      <StaleBanner
        show={Boolean(roadmap && (roadmap.isOutdated || staleStatus.roadmapStale))}
        title="Your profile or assessment was updated"
        message="Regenerate your roadmap to incorporate recent skill updates or career goal changes. Completed tasks can be preserved."
        actionLabel="Regenerate (Keep Completed)"
        onAction={() => setConfirmRegenOpen(true)}
      />

      <ErrorBanner message={error} onRetry={() => handleGenerate(true)} />

      {!roadmap ? (
        <EmptyState
          icon={<MapIcon size={24} />}
          title="No 90-day roadmap generated yet"
          description="Make sure you have generated your Career Assessment first, then build your personalized 3-phase roadmap."
          action={
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary"
                disabled={generating}
                onClick={() => handleGenerate(true)}
              >
                <Sparkles size={16} aria-hidden="true" />
                {generating ? 'Building Roadmap...' : 'Generate 90-Day Roadmap'}
              </button>
              <Link to="/assessment" className="btn btn-secondary">
                Check Assessment
              </Link>
            </div>
          }
        />
      ) : (
        <div className="stack-lg">
          {/* Progress Overview */}
          <section className="card stack-md" aria-labelledby="rm-summary-heading">
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <div>
                <h2 id="rm-summary-heading">Roadmap Overview</h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.925rem', marginTop: '0.25rem' }}>
                  {roadmap.summary}
                </p>
              </div>
              <div className="row-wrap">
                <span className="badge badge--pine tabular-nums">
                  {completedTasks} Completed
                </span>
                <span className="badge badge--amber tabular-nums">
                  {pendingTasks} Upcoming
                </span>
              </div>
            </div>
            <ProgressBar
              label="Overall 90-Day Task Completion"
              value={completedTasks}
              max={totalTasks}
              detail={`${completedTasks} of ${totalTasks} tasks (${totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%)`}
            />
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              <strong>Weekly commitment note:</strong> {roadmap.weeklyCommitmentNote}
            </p>
          </section>

          {/* Phase Cards */}
          <section className="grid-3" aria-label="Roadmap phases">
            {roadmap.phases.map((phase) => {
              const pTasks = roadmap.tasks.filter((t) => t.phase === phase.phase);
              const pDone = pTasks.filter((t) => t.status === 'completed').length;
              return (
                <article key={phase.phase} className="card stack-sm">
                  <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                    <span className="badge badge--beacon">{phase.daysRange}</span>
                    <span className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      {pDone}/{pTasks.length}
                    </span>
                  </div>
                  <h3>{phase.title}</h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                    {phase.focusSummary}
                  </p>
                  <div style={{ fontSize: '0.82rem' }}>
                    <strong>Objectives:</strong>
                    <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.1rem' }}>
                      {phase.learningObjectives.map((obj) => (
                        <li key={obj}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                  <div style={{ fontSize: '0.82rem' }}>
                    <strong>Weekly Goals:</strong>
                    <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.1rem' }}>
                      {phase.weeklyGoals.map((wg) => (
                        <li key={wg}>{wg}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Filters */}
          <div
            className="card card--subtle row-wrap"
            style={{ justifyContent: 'space-between', padding: '1rem' }}
          >
            <div className="row-wrap" role="group" aria-label="Filter by phase">
              {PHASE_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`btn btn-sm ${
                    phaseFilter === opt.value ? 'btn-pine' : 'btn-secondary'
                  }`}
                  onClick={() => setPhaseFilter(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="row-wrap" role="group" aria-label="Filter by status">
              {(['all', 'pending', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`btn btn-sm ${
                    statusFilter === st ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === 'all' ? 'All Tasks' : st === 'pending' ? 'Upcoming' : 'Completed'}
                </button>
              ))}
            </div>
          </div>

          {/* Task List */}
          <section className="stack-sm" aria-label="Roadmap tasks">
            {filteredTasks.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', color: 'var(--ink-secondary)' }}>
                No tasks match the current phase/status filter.
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isDone = task.status === 'completed';
                const expanded = expandedTaskId === task.id;
                return (
                  <article
                    key={task.id}
                    className="card"
                    style={{
                      opacity: isDone ? 0.9 : 1,
                      borderInlineStart: isDone
                        ? '4px solid var(--accent-pine)'
                        : '4px solid var(--accent-beacon)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '1rem',
                      }}
                    >
                      <div style={{ flex: '1 1 320px' }}>
                        <div className="row-wrap" style={{ marginBottom: '0.4rem' }}>
                          <span
                            className="tabular-nums badge badge--neutral"
                            style={{ fontWeight: 700 }}
                          >
                            {task.taskCode}
                          </span>
                          <span className="badge badge--info">{task.weekRange}</span>
                          <PriorityBadge priority={task.priority} />
                          <span className="badge badge--neutral">
                            <Clock size={12} aria-hidden="true" />
                            {task.estimatedEffort}
                          </span>
                        </div>
                        <h3
                          style={{
                            textDecoration: isDone ? 'line-through' : 'none',
                            color: isDone ? 'var(--ink-secondary)' : 'var(--ink-primary)',
                          }}
                        >
                          {task.title}
                        </h3>
                        <p style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)', marginTop: '0.3rem' }}>
                          Related skill: <strong>{task.relatedSkill}</strong>
                          {task.skillGapId && ' (linked to Skill Gap)'}
                        </p>
                        {expanded && (
                          <div
                            style={{
                              marginTop: '0.75rem',
                              padding: '0.75rem 1rem',
                              background: 'var(--bg-subtle)',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '0.9rem',
                            }}
                          >
                            {task.description}
                            {task.completedAt && (
                              <div
                                className="tabular-nums"
                                style={{ fontSize: '0.78rem', color: 'var(--accent-pine-ink)', marginTop: '0.4rem' }}
                              >
                                Completed on {new Date(task.completedAt).toLocaleString()}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="row-wrap">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-expanded={expanded}
                          onClick={() =>
                            setExpandedTaskId(expanded ? null : task.id)
                          }
                        >
                          {expanded ? 'Hide Details' : 'View Details'}
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${isDone ? 'btn-secondary' : 'btn-pine'}`}
                          disabled={togglingTaskId === task.id}
                          onClick={() => handleToggleTask(task)}
                        >
                          {isDone ? (
                            <>
                              <Circle size={15} aria-hidden="true" />
                              Undo Complete
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={15} aria-hidden="true" />
                              Mark Complete
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmRegenOpen}
        title="Regenerate 90-day roadmap?"
        description={`You currently have ${pendingTasks} unfinished task${pendingTasks === 1 ? '' : 's'} and ${completedTasks} completed task${completedTasks === 1 ? '' : 's'}. Regenerating replaces unfinished tasks with a fresh plan from your latest assessment while preserving completed work.`}
        confirmLabel="Regenerate (Preserve Completed)"
        busy={generating}
        onConfirm={() => handleGenerate(true)}
        onCancel={() => setConfirmRegenOpen(false)}
      />
    </div>
  );
}
