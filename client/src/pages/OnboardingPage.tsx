import type { StudentProfileInput } from '@shared/schemas/index';
import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { ErrorBanner } from '../components/StatusComponents';
import { PageHeader } from '../components/PageHeader';
import { EMPTY_PROFILE_INPUT, ProfileForm } from '../features/profile/ProfileForm';
import { apiClient } from '../services/apiClient';

export function OnboardingPage() {
  const { profile, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialValue: StudentProfileInput = profile
    ? {
        name: profile.name,
        currentEducation: profile.currentEducation,
        degree: profile.degree,
        specialization: profile.specialization,
        university: profile.university,
        currentAcademicYear: profile.currentAcademicYear,
        graduationYear: profile.graduationYear,
        primaryTargetRole: profile.primaryTargetRole,
        secondaryCareerInterests: profile.secondaryCareerInterests,
        preferredIndustries: profile.preferredIndustries,
        preferredWorkType: profile.preferredWorkType,
        longTermAmbitions: profile.longTermAmbitions,
        skills: profile.skills,
        leadershipExperience: profile.leadershipExperience,
        toolsAndPlatforms: profile.toolsAndPlatforms,
        experiences: profile.experiences,
        weeklyLearningHours: profile.weeklyLearningHours,
        preferredLearningStyle: profile.preferredLearningStyle,
        currentLearningPriorities: profile.currentLearningPriorities,
      }
    : EMPTY_PROFILE_INPUT;

  async function handleSave(value: StudentProfileInput) {
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.saveProfile(value);
      await refreshWorkspace();
      notify('Career profile saved! Next, run your AI Career Assessment.', 'success');
      navigate('/assessment');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save profile.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLoadSample() {
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.loadSampleProfile();
      await refreshWorkspace();
      notify('Sample CS Student → Product Manager profile loaded.', 'success');
      navigate('/assessment');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample profile.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 1–2 · Onboarding"
        title="Build Your Career Profile"
        subtitle="Share your academic background, target career, existing capabilities, and weekly study hours. CareerPilot uses this single source of truth across every AI module."
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            disabled={submitting}
            onClick={handleLoadSample}
          >
            <Sparkles size={16} aria-hidden="true" />
            Use Sample CS → PM Profile
          </button>
        }
      />

      <ErrorBanner message={error} />

      <ProfileForm
        key={profile?.updatedAt ?? 'empty'}
        initialValue={initialValue}
        mode="wizard"
        submitting={submitting}
        submitLabel="Save Profile & Continue to Assessment"
        onSubmit={handleSave}
      />
    </div>
  );
}
