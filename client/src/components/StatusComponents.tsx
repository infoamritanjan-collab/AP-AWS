import type { GapLevel, PriorityLevel, ProficiencyLevel } from '@shared/types/index';
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  CircleDashed,
  Clock,
  Compass,
  MinusCircle,
  RefreshCw,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function ProficiencyBadge({ level }: { level: ProficiencyLevel }) {
  const tone =
    level === 'Advanced' || level === 'Proficient'
      ? 'badge--pine'
      : level === 'Developing'
        ? 'badge--amber'
        : level === 'Beginner'
          ? 'badge--info'
          : 'badge--neutral';

  return (
    <span className={`badge ${tone}`}>
      {level === 'Advanced' || level === 'Proficient' ? (
        <CheckCircle2 size={13} aria-hidden="true" />
      ) : level === 'Not started' ? (
        <CircleDashed size={13} aria-hidden="true" />
      ) : (
        <Clock size={13} aria-hidden="true" />
      )}
      {level}
    </span>
  );
}

export function GapBadge({ gapLevel }: { gapLevel: GapLevel }) {
  const tone =
    gapLevel === 'None'
      ? 'badge--pine'
      : gapLevel === 'Small'
        ? 'badge--info'
        : gapLevel === 'Moderate'
          ? 'badge--amber'
          : 'badge--rust';

  return (
    <span className={`badge ${tone}`}>
      {gapLevel === 'None' ? (
        <CheckCircle2 size={13} aria-hidden="true" />
      ) : gapLevel === 'Critical' || gapLevel === 'Significant' ? (
        <AlertTriangle size={13} aria-hidden="true" />
      ) : (
        <MinusCircle size={13} aria-hidden="true" />
      )}
      {gapLevel === 'None' ? 'On Target' : `${gapLevel} Gap`}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const tone =
    priority === 'High'
      ? 'badge--rust'
      : priority === 'Medium'
        ? 'badge--amber'
        : 'badge--neutral';
  return (
    <span className={`badge ${tone}`}>
      <ArrowUpCircle size={13} aria-hidden="true" />
      {priority} Priority
    </span>
  );
}

export function SourceBadge({
  source,
}: {
  source: 'self_reported' | 'gemini_inferred' | 'resume_imported';
}) {
  if (source === 'gemini_inferred') {
    return (
      <span className="badge badge--info" title="Inferred from role competency framework and assessment">
        <Sparkles size={12} aria-hidden="true" />
        Gemini-inferred
      </span>
    );
  }
  return (
    <span className="badge badge--neutral" title="Reported or verified by you">
      <UserCheck size={12} aria-hidden="true" />
      {source === 'resume_imported' ? 'Resume-imported' : 'Self-reported'}
    </span>
  );
}

export function ProgressBar({
  label,
  value,
  max = 100,
  detail,
}: {
  label: string;
  value: number;
  max?: number;
  detail?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress-wrap">
      <div className="progress-header">
        <span>{label}</span>
        <span className="tabular-nums" style={{ fontWeight: 600 }}>
          {detail ?? `${pct}%`}
        </span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function StaleBanner({
  show,
  title,
  message,
  actionLabel,
  actionTo,
  onAction,
  busy = false,
}: {
  show: boolean;
  title: string;
  message: string;
  actionLabel: string;
  actionTo?: string;
  onAction?: () => void;
  busy?: boolean;
}) {
  if (!show) return null;
  return (
    <div className="banner banner--warning" role="status">
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flex: 1 }}>
        <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
        <div>
          <strong style={{ display: 'block', fontSize: '0.95rem' }}>{title}</strong>
          <p style={{ fontSize: '0.875rem', marginTop: '0.2rem' }}>{message}</p>
        </div>
      </div>
      {actionTo ? (
        <Link to={actionTo} className="btn btn-secondary btn-sm">
          <RefreshCw size={14} aria-hidden="true" />
          {actionLabel}
        </Link>
      ) : onAction ? (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={busy}
          onClick={onAction}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {busy ? 'Updating...' : actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="banner banner--error" role="alert">
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flex: 1 }}>
        <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
        <div>
          <strong style={{ display: 'block', fontSize: '0.95rem' }}>Action could not complete</strong>
          <p style={{ fontSize: '0.875rem', marginTop: '0.2rem' }}>{message}</p>
        </div>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div
      className="card"
      style={{
        textAlign: 'center',
        padding: '3rem 1.5rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.75rem',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: '48px',
          height: '48px',
          borderRadius: '14px',
          background: 'var(--accent-beacon-tint)',
          color: 'var(--accent-beacon)',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {icon ?? <Compass size={24} />}
      </div>
      <h2>{title}</h2>
      <p style={{ color: 'var(--ink-secondary)', maxWidth: '52ch' }}>{description}</p>
      {action && <div style={{ marginTop: '0.5rem' }}>{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="stack-md" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card stack-sm">
          <div className="skeleton" style={{ height: '20px', width: '42%' }} />
          <div className="skeleton" style={{ height: '14px', width: '90%' }} />
          <div className="skeleton" style={{ height: '14px', width: '74%' }} />
        </div>
      ))}
    </div>
  );
}
