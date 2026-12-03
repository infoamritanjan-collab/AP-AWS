import type {
  ExperienceItem,
  ResumeAnalysisRecord,
  SkillItem,
  StudentProfileInput,
} from '@shared/schemas/index';
import { PROFICIENCY_LEVELS, type ProficiencyLevel } from '@shared/types/index';
import { AlertTriangle, CheckCircle2, FileUp, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from '../components/StatusComponents';
import { apiClient } from '../services/apiClient';

interface ReviewSkill {
  selected: boolean;
  name: string;
  category: SkillItem['category'];
  proficiency: ProficiencyLevel;
  evidence: string;
}

interface ReviewExperience {
  selected: boolean;
  type: ExperienceItem['type'];
  title: string;
  organization: string;
  period: string;
  description: string;
}

export function ResumePage() {
  const { profile, loading: workspaceLoading, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();

  const [record, setRecord] = useState<ResumeAnalysisRecord | null>(null);
  const [loadingLatest, setLoadingLatest] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable review state (never silently overwrites existing profile)
  const [importEducation, setImportEducation] = useState(true);
  const [eduDegree, setEduDegree] = useState('');
  const [eduSpec, setEduSpec] = useState('');
  const [eduUni, setEduUni] = useState('');
  const [eduGrad, setEduGrad] = useState('');
  const [reviewSkills, setReviewSkills] = useState<ReviewSkill[]>([]);
  const [reviewExps, setReviewExps] = useState<ReviewExperience[]>([]);
  const [reviewTools, setReviewTools] = useState<Array<{ selected: boolean; name: string }>>([]);

  function populateReviewState(res: ResumeAnalysisRecord | null) {
    if (!res?.analysis) return;
    const a = res.analysis;
    setImportEducation(Boolean(a.detectedEducation.degree || a.detectedEducation.university));
    setEduDegree(a.detectedEducation.degree || '');
    setEduSpec(a.detectedEducation.specialization || '');
    setEduUni(a.detectedEducation.university || '');
    setEduGrad(a.detectedEducation.graduationYear || '');
    setReviewSkills(
      a.detectedSkills.map((s) => ({
        selected: true,
        name: s.name,
        category: s.category,
        proficiency: s.suggestedProficiency,
        evidence: s.evidence,
      }))
    );
    setReviewExps(
      a.detectedExperiences.map((e) => ({
        selected: true,
        type: e.type,
        title: e.title,
        organization: e.organization,
        period: e.period,
        description: e.description,
      }))
    );
    setReviewTools(a.detectedTools.map((t) => ({ selected: true, name: t })));
  }

  useEffect(() => {
    async function load() {
      try {
        const res = await apiClient.getLatestResume();
        setRecord(res.resumeAnalysis);
        populateReviewState(res.resumeAnalysis);
      } catch {
        // Ignore initial fetch errors cleanly
      } finally {
        setLoadingLatest(false);
      }
    }
    void load();
  }, []);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file (.pdf).');
      setSelectedFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('PDF file exceeds the 5 MB limit.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Choose a PDF resume file first.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const res = await apiClient.analyzeResume(selectedFile);
      setRecord(res.resumeAnalysis);
      populateReviewState(res.resumeAnalysis);
      if (res.resumeAnalysis.extractionStatus === 'scanned_or_empty') {
        notify('PDF contained insufficient readable text. See guidance below.', 'info');
      } else {
        notify('Resume analyzed! Review extracted details before importing.', 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Resume analysis failed.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setUploading(false);
    }
  }

  async function handleImportConfirmed() {
    if (!profile) return;
    setImporting(true);
    setError(null);
    try {
      const mergedSkills = [...profile.skills];
      for (const rs of reviewSkills.filter((s) => s.selected && s.name.trim())) {
        const idx = mergedSkills.findIndex(
          (existing) => existing.name.toLowerCase() === rs.name.trim().toLowerCase()
        );
        if (idx >= 0) {
          mergedSkills[idx] = {
            ...mergedSkills[idx],
            proficiency: rs.proficiency,
            source: 'resume_imported',
          };
        } else {
          mergedSkills.push({
            id: `sk-res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: rs.name.trim(),
            category: rs.category,
            proficiency: rs.proficiency,
            source: 'resume_imported',
          });
        }
      }

      const mergedExps = [...profile.experiences];
      for (const re of reviewExps.filter((e) => e.selected && e.title.trim())) {
        const duplicate = mergedExps.some(
          (existing) =>
            existing.title.toLowerCase() === re.title.trim().toLowerCase() &&
            existing.organization.toLowerCase() === re.organization.trim().toLowerCase()
        );
        if (!duplicate) {
          mergedExps.push({
            id: `exp-res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: re.type,
            title: re.title.trim(),
            organization: re.organization.trim(),
            period: re.period.trim(),
            description: re.description.trim(),
          });
        }
      }

      const mergedTools = [...profile.toolsAndPlatforms];
      for (const rt of reviewTools.filter((t) => t.selected && t.name.trim())) {
        if (!mergedTools.some((t) => t.toLowerCase() === rt.name.trim().toLowerCase())) {
          mergedTools.push(rt.name.trim());
        }
      }

      const updatedProfile: StudentProfileInput = {
        ...profile,
        degree: importEducation && eduDegree.trim() ? eduDegree.trim() : profile.degree,
        specialization:
          importEducation && eduSpec.trim() ? eduSpec.trim() : profile.specialization,
        university: importEducation && eduUni.trim() ? eduUni.trim() : profile.university,
        graduationYear:
          importEducation && eduGrad.trim() ? eduGrad.trim() : profile.graduationYear,
        skills: mergedSkills,
        experiences: mergedExps,
        toolsAndPlatforms: mergedTools,
      };

      await apiClient.saveProfile(updatedProfile);
      await refreshWorkspace();
      notify(
        'Selected resume information imported into your profile without overwriting unrelated fields.',
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to import into profile.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setImporting(false);
    }
  }

  if (workspaceLoading || loadingLatest) return <LoadingSkeleton rows={3} />;

  if (!profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 3 · Resume Analysis"
          title="AI Resume Analysis"
          subtitle="Upload a PDF resume to extract skills, experiences, and target-role feedback."
        />
        <EmptyState
          title="Create a profile first"
          description="CareerPilot needs your target role and initial profile so it can evaluate resume relevance and merge approved extractions safely."
          action={
            <Link to="/onboarding" className="btn btn-primary">
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 3 · AI Resume Analysis"
        title="PDF Resume Upload & Review"
        subtitle={`Analyze your resume against "${profile.primaryTargetRole}", edit extracted findings, and choose exactly what to import into your profile.`}
      />

      <div className="banner banner--info">
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <div>
            <strong>How resume files are handled</strong>
            <p style={{ fontSize: '0.875rem', marginTop: '0.2rem' }}>
              Your PDF is parsed strictly in server memory to extract text and is discarded
              immediately—CareerPilot does not store your original PDF file on disk.
            </p>
          </div>
        </div>
      </div>

      <ErrorBanner message={error} />

      <form onSubmit={handleUpload} className="card stack-md">
        <h2>Upload PDF Resume</h2>
        <div className="field">
          <label htmlFor="resume-file" className="field-label">
            Select Resume PDF (max 5 MB, text-based PDF)
          </label>
          <input
            id="resume-file"
            name="resume"
            type="file"
            accept="application/pdf,.pdf"
            className="input"
            style={{ padding: '0.5rem' }}
            onChange={handleFileChange}
          />
          {selectedFile && (
            <span className="field-hint">
              Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
            </span>
          )}
        </div>
        <div>
          <button type="submit" className="btn btn-primary" disabled={uploading || !selectedFile}>
            <FileUp size={16} aria-hidden="true" />
            {uploading ? 'Extracting & Analyzing with Gemini...' : 'Analyze Resume PDF'}
          </button>
        </div>
      </form>

      {record && record.extractionStatus === 'scanned_or_empty' && (
        <div className="banner banner--warning" role="status">
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <div>
              <strong>Image-only or empty PDF detected ({record.fileName})</strong>
              <p style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
                {record.extractionNotice}
              </p>
              <div style={{ marginTop: '0.75rem' }}>
                <Link to="/profile" className="btn btn-secondary btn-sm">
                  Edit Profile Directly
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {record && record.analysis && (
        <div className="stack-lg">
          {/* Role Relevance & Strengths */}
          <section className="grid-2">
            <article className="card stack-sm">
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <h2>Target Role Relevance</h2>
                <span className="badge badge--info">{record.analysis.careerRelevance.targetRole}</span>
              </div>
              <p style={{ fontSize: '0.925rem', color: 'var(--ink-secondary)' }}>
                {record.analysis.careerRelevance.alignmentSummary}
              </p>
              <h3 style={{ marginTop: '0.5rem' }}>Strengths Found</h3>
              <ul style={{ margin: 0, paddingInlineStart: '1.2rem', fontSize: '0.9rem' }}>
                {record.analysis.strengths.map((s) => (
                  <li key={s} style={{ marginBlock: '0.2rem' }}>{s}</li>
                ))}
              </ul>
            </article>

            <article className="card stack-sm">
              <h2>Missing Info & Suggested Improvements</h2>
              {record.analysis.missingInformation.length > 0 && (
                <>
                  <h3>Missing Information</h3>
                  <ul style={{ margin: 0, paddingInlineStart: '1.2rem', fontSize: '0.9rem', color: 'var(--accent-amber-ink)' }}>
                    {record.analysis.missingInformation.map((m) => (
                      <li key={m} style={{ marginBlock: '0.2rem' }}>{m}</li>
                    ))}
                  </ul>
                </>
              )}
              <h3 style={{ marginTop: '0.5rem' }}>Actionable Resume Edits</h3>
              <ul style={{ margin: 0, paddingInlineStart: '1.2rem', fontSize: '0.9rem' }}>
                {record.analysis.suggestedImprovements.map((imp) => (
                  <li key={imp} style={{ marginBlock: '0.2rem' }}>{imp}</li>
                ))}
              </ul>
            </article>
          </section>

          {/* Editable Review & Selective Import */}
          <section className="card card--accent stack-md" aria-labelledby="review-import-heading">
            <div>
              <div className="page-eyebrow">
                <Sparkles size={13} aria-hidden="true" />
                Editable Review Before Import
              </div>
              <h2 id="review-import-heading">
                Review & Select What to Import into Your Profile
              </h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
                Nothing is overwritten automatically. Edit values below and uncheck anything you want to exclude.
              </p>
            </div>

            {/* Education Review */}
            <div className="card card--subtle stack-sm">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={importEducation}
                  onChange={(e) => setImportEducation(e.target.checked)}
                />
                Import Detected Education
              </label>
              {importEducation && (
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="rev-deg" className="field-label">Degree</label>
                    <input
                      id="rev-deg"
                      className="input"
                      value={eduDegree}
                      onChange={(e) => setEduDegree(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rev-spec" className="field-label">Specialization</label>
                    <input
                      id="rev-spec"
                      className="input"
                      value={eduSpec}
                      onChange={(e) => setEduSpec(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rev-uni" className="field-label">University</label>
                    <input
                      id="rev-uni"
                      className="input"
                      value={eduUni}
                      onChange={(e) => setEduUni(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rev-grad" className="field-label">Graduation Year</label>
                    <input
                      id="rev-grad"
                      className="input"
                      value={eduGrad}
                      onChange={(e) => setEduGrad(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Skills Review */}
            {reviewSkills.length > 0 && (
              <div className="stack-sm">
                <h3>Detected Skills ({reviewSkills.filter((s) => s.selected).length} selected)</h3>
                {reviewSkills.map((sk, idx) => (
                  <div
                    key={`${sk.name}-${idx}`}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.625rem 0.875rem',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Include skill ${sk.name}`}
                      checked={sk.selected}
                      onChange={(e) =>
                        setReviewSkills((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, selected: e.target.checked } : item
                          )
                        )
                      }
                    />
                    <input
                      type="text"
                      aria-label={`Edit skill name ${sk.name}`}
                      className="input"
                      style={{ flex: '1 1 180px', minBlockSize: '38px', padding: '0.35rem 0.65rem' }}
                      value={sk.name}
                      onChange={(e) =>
                        setReviewSkills((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                    />
                    <select
                      aria-label={`Proficiency for ${sk.name}`}
                      className="select"
                      style={{ width: 'auto', minBlockSize: '38px', padding: '0.35rem 0.65rem' }}
                      value={sk.proficiency}
                      onChange={(e) =>
                        setReviewSkills((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, proficiency: e.target.value as ProficiencyLevel }
                              : item
                          )
                        )
                      }
                    >
                      {PROFICIENCY_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', flex: '2 1 200px' }}>
                      Evidence: {sk.evidence}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Experiences Review */}
            {reviewExps.length > 0 && (
              <div className="stack-sm">
                <h3>Detected Experiences ({reviewExps.filter((e) => e.selected).length} selected)</h3>
                {reviewExps.map((exp, idx) => (
                  <div
                    key={`${exp.title}-${idx}`}
                    className="card"
                    style={{ padding: '0.875rem', boxShadow: 'none' }}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={exp.selected}
                        onChange={(e) =>
                          setReviewExps((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, selected: e.target.checked } : item
                            )
                          )
                        }
                      />
                      <span>{exp.title}</span>
                      <span className="badge badge--neutral">{exp.type}</span>
                    </label>
                    <p style={{ fontSize: '0.825rem', color: 'var(--ink-secondary)', marginTop: '0.3rem' }}>
                      {[exp.organization, exp.period].filter(Boolean).join(' • ')}
                    </p>
                    {exp.description && (
                      <p style={{ fontSize: '0.85rem', marginTop: '0.3rem' }}>{exp.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Tools Review */}
            {reviewTools.length > 0 && (
              <div className="stack-sm">
                <h3>Detected Tools & Platforms</h3>
                <div className="chip-list">
                  {reviewTools.map((tool, idx) => (
                    <label
                      key={tool.name}
                      className="chip"
                      style={{ cursor: 'pointer' }}
                    >
                      <input
                        type="checkbox"
                        checked={tool.selected}
                        onChange={(e) =>
                          setReviewTools((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, selected: e.target.checked } : item
                            )
                          )
                        }
                      />
                      {tool.name}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-pine"
                disabled={importing}
                onClick={handleImportConfirmed}
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                {importing ? 'Importing...' : 'Confirm & Import Selected to Profile'}
              </button>
              <Link to="/assessment" className="btn btn-secondary">
                Proceed to Career Assessment
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
