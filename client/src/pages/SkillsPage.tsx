import type { SkillGapRecord } from '@shared/schemas/index';
import { PROFICIENCY_LEVELS, type ProficiencyLevel } from '@shared/types/index';
import { BarChart3 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorBanner,
  GapBadge,
  LoadingSkeleton,
  PriorityBadge,
  ProficiencyBadge,
  SourceBadge,
  StaleBanner,
} from '../components/StatusComponents';
import { apiClient } from '../services/apiClient';

export function SkillsPage() {
  const { profile, staleStatus, loading: workspaceLoading, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();

  const [gaps, setGaps] = useState<SkillGapRecord[]>([]);
  const [targetRole, setTargetRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadGaps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getSkillGaps();
      setGaps(res.gaps);
      setTargetRole(res.targetRole);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load skill gaps.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGaps();
  }, [loadGaps]);

  async function handleProficiencyChange(gapId: string, nextLevel: ProficiencyLevel) {
    setSavingId(gapId);
    setError(null);
    try {
      const res = await apiClient.updateSkillProficiency(gapId, nextLevel);
      setGaps((prev) => prev.map((g) => (g.id === gapId ? res.skillGap : g)));
      await refreshWorkspace();
      notify(
        `Updated "${res.skillGap.skillName}" to ${nextLevel} and synced to your profile.`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update skill level.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSavingId(null);
    }
  }

  if (workspaceLoading || loading) return <LoadingSkeleton rows={3} />;

  if (!profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 5 · Skill Gap Analysis"
          title="Intelligent Skill Gap Analysis"
          subtitle="Benchmark your current capabilities against a role-specific competency framework."
        />
        <EmptyState
          title="Profile required"
          description="Create your profile and run an AI Career Assessment to generate your personalized skill gap matrix."
          action={
            <Link to="/onboarding" className="btn btn-primary">
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const onTargetCount = gaps.filter((g) => g.gapLevel === 'None').length;
  const selfReportedCount = gaps.filter((g) => g.source === 'self_reported').length;
  const inferredCount = gaps.filter((g) => g.source === 'gemini_inferred').length;

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 5 · Competency Framework"
        title={`Skill Gap Analysis${targetRole ? ` · ${targetRole}` : ''}`}
        subtitle="Compare your current proficiency against role expectations. Update any proficiency level below—changes sync directly to your profile and flag downstream plans."
        actions={
          <Link to="/roadmap" className="btn btn-primary">
            Build / Update Roadmap
          </Link>
        }
      />

      <StaleBanner
        show={staleStatus.skillGapsStale || staleStatus.roadmapStale}
        title="Profile or skill updates detected"
        message="Updating your skill levels or target role changes which competencies need priority. Regenerate your assessment or roadmap to keep everything aligned."
        actionLabel="Review Assessment"
        actionTo="/assessment"
      />

      <ErrorBanner message={error} onRetry={loadGaps} />

      {gaps.length === 0 ? (
        <EmptyState
          icon={<BarChart3 size={24} />}
          title="No skill gap analysis yet"
          description="Generate your AI Career Assessment first so CareerPilot can benchmark your skills against your target role framework."
          action={
            <Link to="/assessment" className="btn btn-primary">
              Go to Career Assessment
            </Link>
          }
        />
      ) : (
        <div className="stack-md">
          <div className="grid-4">
            <div className="card">
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Total Competencies</div>
              <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
                {gaps.length}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>On Target</div>
              <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-pine)' }}>
                {onTargetCount}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Self-Reported</div>
              <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
                {selfReportedCount}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Gemini-Inferred</div>
              <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-info)' }}>
                {inferredCount}
              </div>
            </div>
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <caption className="visually-hidden">
                Role competency comparison showing current proficiency, expected proficiency, gap level, source, and recommended improvement activity
              </caption>
              <thead>
                <tr>
                  <th scope="col">Skill & Source</th>
                  <th scope="col">Current Level (Editable)</th>
                  <th scope="col">Expected</th>
                  <th scope="col">Gap & Importance</th>
                  <th scope="col">Why It Matters & Activity</th>
                </tr>
              </thead>
              <tbody>
                {gaps.map((gap) => (
                  <tr key={gap.id}>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{gap.skillName}</div>
                      <div className="row-wrap" style={{ marginTop: '0.35rem' }}>
                        <SourceBadge source={gap.source} />
                        <span className="badge badge--neutral">{gap.category}</span>
                      </div>
                    </td>
                    <td>
                      <label htmlFor={`gap-prof-${gap.id}`} className="visually-hidden">
                        Current proficiency for {gap.skillName}
                      </label>
                      <select
                        id={`gap-prof-${gap.id}`}
                        className="select"
                        style={{ minBlockSize: '38px', padding: '0.35rem 0.65rem', minInlineSize: '145px' }}
                        value={gap.currentProficiency}
                        disabled={savingId === gap.id}
                        onChange={(e) =>
                          handleProficiencyChange(gap.id, e.target.value as ProficiencyLevel)
                        }
                      >
                        {PROFICIENCY_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <ProficiencyBadge level={gap.expectedProficiency} />
                    </td>
                    <td>
                      <div className="stack-sm" style={{ gap: '0.35rem', alignItems: 'flex-start' }}>
                        <GapBadge gapLevel={gap.gapLevel} />
                        <PriorityBadge priority={gap.importance} />
                      </div>
                    </td>
                    <td style={{ maxInlineSize: '36ch' }}>
                      <p style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                        {gap.whyItMatters}
                      </p>
                      <p style={{ fontSize: '0.85rem', marginTop: '0.4rem' }}>
                        <strong>Next activity:</strong> {gap.recommendedActivity}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
