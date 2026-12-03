import type { StudentProfileInput } from '@shared/schemas/index';
import { FileText } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  ProgressBar,
  StaleBanner,
} from '../components/StatusComponents';
import { ProfileForm } from '../features/profile/ProfileForm';
import { apiClient } from '../services/apiClient';

export function ProfilePage() {
  const { profile, staleStatus, loading, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) return <LoadingSkeleton rows={3} />;

  if (!profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 2 · Career Profile"
          title="Student Career Profile"
          subtitle="Your profile is the foundation for AI assessments, skill gap analysis, and roadmapping."
        />
        <EmptyState
          title="No profile saved yet"
          description="Complete the guided onboarding flow or import details from your PDF resume to get started."
          action={
            <Link to="/onboarding" className="btn btn-primary">
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  async function handleSave(value: StudentProfileInput) {
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.saveProfile(value);
      await refreshWorkspace();
      notify('Profile updated and persisted.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 2 · Source of Truth"
        title="Student Career Profile"
        subtitle="Edit your education, target role, skills, experiences, and weekly study hours anytime. Downstream assessments and roadmaps will flag when they need refreshing."
        actions={
          <Link to="/resume" className="btn btn-secondary">
            <FileText size={16} aria-hidden="true" />
            Import from Resume PDF
          </Link>
        }
      />

      <StaleBanner
        show={staleStatus.assessmentStale || staleStatus.roadmapStale}
        title="Downstream insights need a refresh"
        message={staleStatus.reasons[0] || 'Your profile was updated after earlier AI outputs were generated.'}
        actionLabel="Update Career Assessment"
        actionTo="/assessment"
      />

      <div className="card">
        <ProgressBar
          label="Profile Completion (calculated from saved fields)"
          value={profile.completionPercentage}
          detail={`${profile.completionPercentage}% complete`}
        />
      </div>

      <ErrorBanner message={error} />

      <ProfileForm
        key={profile.updatedAt}
        initialValue={profile}
        mode="editor"
        submitting={submitting}
        submitLabel="Save Profile Changes"
        onSubmit={handleSave}
      />
    </div>
  );
}
