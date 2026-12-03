import type { CareerAssessmentRecord } from '@shared/schemas/index';
import { Compass, History, RefreshCw, Sparkles } from 'lucide-react';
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

export function AssessmentPage() {
  const { profile, staleStatus, loading: workspaceLoading, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();

  const [history, setHistory] = useState<CareerAssessmentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getAssessmentHistory();
      setHistory(res.assessments);
      if (res.assessments.length > 0) {
        setSelectedId((prev) =>
          prev && res.assessments.some((a) => a.id === prev)
            ? prev
            : res.assessments[0].id
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assessments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await apiClient.generateAssessment();
      await refreshWorkspace();
      await loadHistory();
      setSelectedId(res.assessment.id);
      notify(
        `Career assessment and ${res.skillGaps.length} skill gaps generated for ${res.assessment.targetRole}.`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate assessment.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setGenerating(false);
    }
  }

  if (workspaceLoading || loading) return <LoadingSkeleton rows={3} />;

  if (!profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 4 · AI Career Assessment"
          title="Career Assessment"
          subtitle="Evaluate your complete student profile against your target career."
        />
        <EmptyState
          title="Profile required before assessment"
          description="Complete your student career profile first so Gemini can evaluate your real education, skills, and experiences."
          action={
            <Link to="/onboarding" className="btn btn-primary">
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const active =
    history.find((a) => a.id === selectedId) ?? history[0] ?? null;

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 4 · AI Career Assessment"
        title={`Assessment for ${profile.primaryTargetRole}`}
        subtitle="Grounded evaluation of your current strengths, relevant experience, missing competencies, and immediate learning priorities."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            disabled={generating}
            onClick={handleGenerate}
          >
            <Sparkles size={16} aria-hidden="true" />
            {generating
              ? 'Evaluating Profile with Gemini...'
              : history.length > 0
                ? 'Regenerate Assessment'
                : 'Generate Career Assessment'}
          </button>
        }
      />

      <StaleBanner
        show={staleStatus.assessmentStale}
        title="Your profile changed since the latest assessment"
        message={
          staleStatus.reasons[0] ||
          'Regenerate your assessment so your updated skills or target career are evaluated.'
        }
        actionLabel="Regenerate Now"
        onAction={handleGenerate}
        busy={generating}
      />

      <ErrorBanner message={error} onRetry={handleGenerate} />

      {!active ? (
        <EmptyState
          icon={<Compass size={24} />}
          title="No career assessment generated yet"
          description={`Run your first Gemini assessment for ${profile.primaryTargetRole} to uncover strengths, missing competencies, and populate your skill gap framework.`}
          action={
            <button
              type="button"
              className="btn btn-primary"
              disabled={generating}
              onClick={handleGenerate}
            >
              <Sparkles size={16} aria-hidden="true" />
              {generating ? 'Evaluating...' : 'Generate Assessment'}
            </button>
          }
        />
      ) : (
        <div className="stack-lg">
          {/* History Selector */}
          {history.length > 1 && (
            <div className="card card--subtle row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row-wrap">
                <History size={16} aria-hidden="true" />
                <label htmlFor="asmt-history-select" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  Assessment History ({history.length} saved):
                </label>
              </div>
              <select
                id="asmt-history-select"
                className="select"
                style={{ width: 'auto', minBlockSize: '38px', padding: '0.35rem 0.75rem' }}
                value={active.id}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {history.map((item, idx) => (
                  <option key={item.id} value={item.id}>
                    {idx === 0 ? 'Latest — ' : ''}
                    {item.targetRole} ({new Date(item.createdAt).toLocaleString()})
                    {item.isOutdated ? ' [Outdated]' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Career Suitability Observations */}
          <section className="card card--accent stack-sm" aria-labelledby="obs-heading">
            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <h2 id="obs-heading">Career Suitability Observations</h2>
              <div className="row-wrap">
                <span className="badge badge--info">{active.targetRole}</span>
                {active.isOutdated && <span className="badge badge--amber">Outdated</span>}
                <span className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {new Date(active.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
            <p style={{ fontSize: '0.975rem', lineHeight: 1.6 }}>
              {active.careerSuitabilityObservations}
            </p>
            <div
              style={{
                marginTop: '0.5rem',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                fontSize: '0.84rem',
                color: 'var(--ink-secondary)',
              }}
            >
              <strong>Scope & Uncertainty Note:</strong> {active.uncertaintyNotes}
            </div>
          </section>

          {/* Strengths & Experience */}
          <div className="grid-2">
            <section className="card stack-sm">
              <h2>Existing Strengths</h2>
              <ul style={{ margin: 0, paddingInlineStart: '1.2rem' }}>
                {active.existingStrengths.map((item) => (
                  <li key={item} style={{ marginBlock: '0.3rem', fontSize: '0.925rem' }}>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
            <section className="card stack-sm">
              <h2>Relevant Experience</h2>
              {active.relevantExperience.length > 0 ? (
                <ul style={{ margin: 0, paddingInlineStart: '1.2rem' }}>
                  {active.relevantExperience.map((item) => (
                    <li key={item} style={{ marginBlock: '0.3rem', fontSize: '0.925rem' }}>
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
                  No direct role experience reported yet—your roadmap and project recommendations will help build this evidence.
                </p>
              )}
            </section>
          </div>

          {/* Competencies */}
          <div className="grid-2">
            <section className="card stack-sm">
              <h2>Existing Competencies</h2>
              <ul style={{ margin: 0, paddingInlineStart: '1.2rem' }}>
                {active.existingCompetencies.map((item) => (
                  <li key={item} style={{ marginBlock: '0.3rem', fontSize: '0.925rem' }}>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
            <section className="card stack-sm">
              <h2>Missing Competencies</h2>
              <ul style={{ margin: 0, paddingInlineStart: '1.2rem', color: 'var(--accent-rust-ink)' }}>
                {active.missingCompetencies.map((item) => (
                  <li key={item} style={{ marginBlock: '0.3rem', fontSize: '0.925rem' }}>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Skills to Develop, Priorities & First Actions */}
          <div className="grid-3">
            <section className="card stack-sm">
              <h3>Important Skills to Develop</h3>
              <ul style={{ margin: 0, paddingInlineStart: '1.1rem', fontSize: '0.9rem' }}>
                {active.importantSkillsToDevelop.map((s) => (
                  <li key={s} style={{ marginBlock: '0.25rem' }}>{s}</li>
                ))}
              </ul>
            </section>
            <section className="card stack-sm">
              <h3>Recommended Learning Priorities</h3>
              <ol style={{ margin: 0, paddingInlineStart: '1.2rem', fontSize: '0.9rem' }}>
                {active.recommendedLearningPriorities.map((p) => (
                  <li key={p} style={{ marginBlock: '0.25rem' }}>{p}</li>
                ))}
              </ol>
            </section>
            <section className="card stack-sm">
              <h3>Suggested First Actions</h3>
              <ol style={{ margin: 0, paddingInlineStart: '1.2rem', fontSize: '0.9rem' }}>
                {active.suggestedFirstActions.map((act) => (
                  <li key={act} style={{ marginBlock: '0.25rem' }}>{act}</li>
                ))}
              </ol>
            </section>
          </div>

          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <Link to="/skills" className="btn btn-pine">
              Inspect Skill Gap Matrix
            </Link>
            <Link to="/roadmap" className="btn btn-primary">
              <RefreshCw size={15} aria-hidden="true" />
              Build 90-Day Roadmap
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
