import type { ProjectRecord } from '@shared/schemas/index';
import type { ProjectStatus } from '@shared/types/index';
import { Award, Clock, FolderKanban, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  StaleBanner,
} from '../components/StatusComponents';
import { apiClient } from '../services/apiClient';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  recommended: 'Recommended',
  interested: 'Interested',
  in_progress: 'In Progress',
  completed: 'Completed (Portfolio)',
};

export function ProjectsPage() {
  const { profile, staleStatus, loading: workspaceLoading, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getProjects();
      setProjects(res.projects);
      const draftMap: Record<string, string> = {};
      for (const p of res.projects) {
        draftMap[p.id] = p.portfolioNotes;
      }
      setNotesDraft(draftMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await apiClient.recommendProjects();
      setProjects(res.projects);
      const draftMap: Record<string, string> = {};
      for (const p of res.projects) {
        draftMap[p.id] = p.portfolioNotes;
      }
      setNotesDraft(draftMap);
      await refreshWorkspace();
      notify('Portfolio project recommendations generated.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to recommend projects.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setGenerating(false);
    }
  }

  async function handleStatusChange(projectId: string, status: ProjectStatus) {
    setSavingId(projectId);
    setError(null);
    try {
      const res = await apiClient.updateProject(projectId, { status });
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
      notify(`Project marked as "${STATUS_LABELS[status]}".`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update project.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSavingId(null);
    }
  }

  async function handleSaveNotes(projectId: string) {
    setSavingId(projectId);
    try {
      const res = await apiClient.updateProject(projectId, {
        portfolioNotes: notesDraft[projectId] ?? '',
      });
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
      notify('Portfolio deliverable notes saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save notes.', 'error');
    } finally {
      setSavingId(null);
    }
  }

  if (workspaceLoading || loading) return <LoadingSkeleton rows={3} />;

  if (!profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 7 · Portfolio Projects"
          title="AI Project Recommendations"
          subtitle="Build realistic portfolio artifacts that close your highest-priority skill gaps."
        />
        <EmptyState
          title="Profile required"
          description="Create or load a student profile so CareerPilot can tailor portfolio projects to your career and weekly hours."
          action={
            <Link to="/onboarding" className="btn btn-primary">
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const completedPortfolio = projects.filter((p) => p.status === 'completed');

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 7 · Projects & Portfolio"
        title={`Portfolio Projects · ${profile.primaryTargetRole}`}
        subtitle={`Practical projects tailored to your skill gaps, ${profile.currentEducation || 'academic level'}, and ${profile.weeklyLearningHours} hrs/week availability.`}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            disabled={generating}
            onClick={handleGenerate}
          >
            <Sparkles size={16} aria-hidden="true" />
            {generating
              ? 'Generating Projects...'
              : projects.length > 0
                ? 'Generate Fresh Recommendations'
                : 'Recommend Portfolio Projects'}
          </button>
        }
      />

      <StaleBanner
        show={staleStatus.projectsStale}
        title="Profile or target career changed"
        message="Generate fresh project recommendations to match your updated target career and skills. Saved & completed portfolio items are preserved."
        actionLabel="Refresh Recommendations"
        onAction={handleGenerate}
        busy={generating}
      />

      <ErrorBanner message={error} onRetry={handleGenerate} />

      {/* Completed Portfolio Section */}
      {completedPortfolio.length > 0 && (
        <section className="card card--accent stack-md" aria-labelledby="portfolio-showcase-heading">
          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <div className="row-wrap">
              <Award size={20} color="var(--accent-pine)" aria-hidden="true" />
              <h2 id="portfolio-showcase-heading">Student Portfolio ({completedPortfolio.length})</h2>
            </div>
            <span className="badge badge--pine">Verified Completed Deliverables</span>
          </div>
          <div className="grid-2">
            {completedPortfolio.map((proj) => (
              <article
                key={proj.id}
                className="card card--subtle stack-sm"
                style={{ boxShadow: 'none' }}
              >
                <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                  <h3>{proj.projectName}</h3>
                  <span className="badge badge--pine">Completed</span>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                  <strong>Deliverable:</strong> {proj.expectedDeliverable}
                </p>
                {proj.portfolioNotes && (
                  <p style={{ fontSize: '0.85rem' }}>
                    <strong>Notes / Link:</strong> {proj.portfolioNotes}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={24} />}
          title="No recommended projects yet"
          description={`Generate realistic portfolio projects tailored to ${profile.primaryTargetRole} and your identified skill gaps.`}
          action={
            <button
              type="button"
              className="btn btn-primary"
              disabled={generating}
              onClick={handleGenerate}
            >
              <Sparkles size={16} aria-hidden="true" />
              {generating ? 'Generating...' : 'Recommend Projects'}
            </button>
          }
        />
      ) : (
        <div className="stack-md">
          {projects.map((proj) => (
            <article key={proj.id} className="card stack-md">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ flex: '1 1 340px' }}>
                  <div className="row-wrap" style={{ marginBottom: '0.45rem' }}>
                    <span
                      className={`badge ${
                        proj.difficulty === 'Starter'
                          ? 'badge--pine'
                          : proj.difficulty === 'Intermediate'
                            ? 'badge--amber'
                            : 'badge--beacon'
                      }`}
                    >
                      {proj.difficulty}
                    </span>
                    <span className="badge badge--neutral">
                      <Clock size={12} aria-hidden="true" />
                      {proj.estimatedTime}
                    </span>
                    <span className="badge badge--info">{proj.targetRole}</span>
                  </div>
                  <h2>{proj.projectName}</h2>
                </div>

                <div className="field" style={{ minInlineSize: '195px' }}>
                  <label htmlFor={`proj-status-${proj.id}`} className="field-label">
                    Project Status
                  </label>
                  <select
                    id={`proj-status-${proj.id}`}
                    className="select"
                    style={{ minBlockSize: '40px', padding: '0.35rem 0.75rem' }}
                    value={proj.status}
                    disabled={savingId === proj.id}
                    onChange={(e) =>
                      handleStatusChange(proj.id, e.target.value as ProjectStatus)
                    }
                  >
                    {(Object.keys(STATUS_LABELS) as ProjectStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div className="stack-sm">
                  <div>
                    <h3>Problem Statement</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      {proj.problemStatement}
                    </p>
                  </div>
                  <div>
                    <h3>Why This Fits You</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      {proj.explanation}
                    </p>
                  </div>
                  <div>
                    <h3>Skills Demonstrated</h3>
                    <div className="chip-list" style={{ marginTop: '0.35rem' }}>
                      {proj.skillsDemonstrated.map((sk) => (
                        <span key={sk} className="chip">{sk}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="stack-sm">
                  <div>
                    <h3>Implementation Steps</h3>
                    <ol style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.2rem', fontSize: '0.9rem' }}>
                      {proj.implementationSteps.map((step) => (
                        <li key={step} style={{ marginBlock: '0.25rem' }}>{step}</li>
                      ))}
                    </ol>
                  </div>
                  <div
                    className="card card--subtle"
                    style={{ padding: '0.75rem 1rem', boxShadow: 'none' }}
                  >
                    <strong style={{ fontSize: '0.85rem' }}>Expected Deliverable:</strong>
                    <p style={{ fontSize: '0.875rem', marginTop: '0.2rem' }}>
                      {proj.expectedDeliverable}
                    </p>
                  </div>
                </div>
              </div>

              {proj.status !== 'recommended' && (
                <div
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '0.875rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    alignItems: 'flex-end',
                  }}
                >
                  <div className="field" style={{ flex: '1 1 280px' }}>
                    <label htmlFor={`proj-notes-${proj.id}`} className="field-label">
                      Portfolio Notes / Deliverable Link
                    </label>
                    <input
                      id={`proj-notes-${proj.id}`}
                      type="text"
                      className="input"
                      value={notesDraft[proj.id] ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({
                          ...prev,
                          [proj.id]: e.target.value,
                        }))
                      }
                      placeholder="e.g., GitHub repo, Notion case study link, or key metrics learned"
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={savingId === proj.id}
                    onClick={() => handleSaveNotes(proj.id)}
                  >
                    Save Notes
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
