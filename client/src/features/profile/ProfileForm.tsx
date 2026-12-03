import type {
  ExperienceItem,
  SkillItem,
  StudentProfileInput,
} from '@shared/schemas/index';
import {
  CAREER_CATEGORIES,
  EXPERIENCE_TYPES,
  LEARNING_STYLES,
  PROFICIENCY_LEVELS,
  SKILL_CATEGORIES,
  type ExperienceType,
  type LearningStyle,
  type ProficiencyLevel,
  type SkillCategory,
} from '@shared/types/index';
import { Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';

const LEARNING_STYLE_LABELS: Record<LearningStyle, string> = {
  hands_on_projects: 'Hands-on projects & building',
  structured_courses: 'Structured courses & tutorials',
  reading_case_studies: 'Reading docs & case studies',
  mentorship_and_peer: 'Mentorship & peer collaboration',
  blended: 'Blended mix of projects, reading, and practice',
};

const EXPERIENCE_TYPE_LABELS: Record<ExperienceType, string> = {
  internship: 'Internship',
  club: 'Student Club',
  leadership: 'Leadership Position',
  volunteering: 'Volunteering',
  hackathon: 'Hackathon',
  project: 'Project',
  entrepreneurship: 'Entrepreneurship',
  achievement: 'Achievement / Award',
};

const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
  technical: 'Technical',
  business: 'Business',
  communication: 'Communication',
  leadership: 'Leadership',
  tools: 'Tools & Platforms',
};

export const EMPTY_PROFILE_INPUT: StudentProfileInput = {
  name: '',
  currentEducation: '',
  degree: '',
  specialization: '',
  university: '',
  currentAcademicYear: '',
  graduationYear: '',
  primaryTargetRole: '',
  secondaryCareerInterests: [],
  preferredIndustries: [],
  preferredWorkType: '',
  longTermAmbitions: '',
  skills: [],
  leadershipExperience: '',
  toolsAndPlatforms: [],
  experiences: [],
  weeklyLearningHours: 10,
  preferredLearningStyle: 'blended',
  currentLearningPriorities: [],
};

interface ProfileFormProps {
  initialValue: StudentProfileInput;
  mode: 'wizard' | 'editor';
  submitting: boolean;
  submitLabel: string;
  onSubmit: (value: StudentProfileInput) => Promise<void>;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function ProfileForm({
  initialValue,
  mode,
  submitting,
  submitLabel,
  onSubmit,
}: ProfileFormProps) {
  const [form, setForm] = useState<StudentProfileInput>(initialValue);
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Temporary input fields for adding tags/items
  const [interestDraft, setInterestDraft] = useState('');
  const [industryDraft, setIndustryDraft] = useState('');
  const [toolDraft, setToolDraft] = useState('');
  const [priorityDraft, setPriorityDraft] = useState('');

  const [skillNameDraft, setSkillNameDraft] = useState('');
  const [skillCategoryDraft, setSkillCategoryDraft] = useState<SkillCategory>('technical');
  const [skillProfDraft, setSkillProfDraft] = useState<ProficiencyLevel>('Developing');

  const [expTypeDraft, setExpTypeDraft] = useState<ExperienceType>('project');
  const [expTitleDraft, setExpTitleDraft] = useState('');
  const [expOrgDraft, setExpOrgDraft] = useState('');
  const [expPeriodDraft, setExpPeriodDraft] = useState('');
  const [expDescDraft, setExpDescDraft] = useState('');

  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const roleInputRef = useRef<HTMLInputElement>(null);

  const STEPS = [
    'Personal & Academic',
    'Career Preferences',
    'Skills & Tools',
    'Experiences',
    'Learning Preferences',
  ];

  function validateField(field: string, value: StudentProfileInput): string | undefined {
    if (field === 'name' && !value.name.trim()) {
      return 'Please enter your full name.';
    }
    if (field === 'primaryTargetRole' && !value.primaryTargetRole.trim()) {
      return 'Please select or enter a primary target career role.';
    }
    if (
      field === 'weeklyLearningHours' &&
      (Number.isNaN(value.weeklyLearningHours) ||
        value.weeklyLearningHours < 1 ||
        value.weeklyLearningHours > 60)
    ) {
      return 'Weekly learning hours must be between 1 and 60.';
    }
    return undefined;
  }

  function handleBlur(field: string) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateField(field, form);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  }

  function clearError(field: string) {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function addStringTag(
    field:
      | 'secondaryCareerInterests'
      | 'preferredIndustries'
      | 'toolsAndPlatforms'
      | 'currentLearningPriorities',
    draft: string,
    clear: () => void
  ) {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!form[field].some((v) => v.toLowerCase() === trimmed.toLowerCase())) {
      setForm((prev) => ({ ...prev, [field]: [...prev[field], trimmed] }));
    }
    clear();
  }

  function removeStringTag(
    field:
      | 'secondaryCareerInterests'
      | 'preferredIndustries'
      | 'toolsAndPlatforms'
      | 'currentLearningPriorities',
    index: number
  ) {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  }

  function addSkill() {
    const trimmed = skillNameDraft.trim();
    if (!trimmed) return;
    const item: SkillItem = {
      id: makeId('sk'),
      name: trimmed,
      category: skillCategoryDraft,
      proficiency: skillProfDraft,
      source: 'self_reported',
    };
    setForm((prev) => ({
      ...prev,
      skills: [...prev.skills, item],
    }));
    setSkillNameDraft('');
  }

  function updateSkillProficiency(id: string, proficiency: ProficiencyLevel) {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === id ? { ...s, proficiency } : s)),
    }));
  }

  function removeSkill(id: string) {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id),
    }));
  }

  function addExperience() {
    const title = expTitleDraft.trim();
    if (!title) return;
    const item: ExperienceItem = {
      id: makeId('exp'),
      type: expTypeDraft,
      title,
      organization: expOrgDraft.trim(),
      period: expPeriodDraft.trim(),
      description: expDescDraft.trim(),
    };
    setForm((prev) => ({
      ...prev,
      experiences: [...prev.experiences, item],
    }));
    setExpTitleDraft('');
    setExpOrgDraft('');
    setExpPeriodDraft('');
    setExpDescDraft('');
  }

  function removeExperience(id: string) {
    setForm((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((e) => e.id !== id),
    }));
  }

  function validateStep(stepIndex: number): boolean {
    const stepErrors: Record<string, string> = {};
    if (stepIndex === 0 || mode === 'editor') {
      const nameErr = validateField('name', form);
      if (nameErr) stepErrors.name = nameErr;
    }
    if (stepIndex === 1 || mode === 'editor') {
      const roleErr = validateField('primaryTargetRole', form);
      if (roleErr) stepErrors.primaryTargetRole = roleErr;
    }
    if (stepIndex === 4 || mode === 'editor') {
      const hrsErr = validateField('weeklyLearningHours', form);
      if (hrsErr) stepErrors.weeklyLearningHours = hrsErr;
    }

    if (Object.keys(stepErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      setTouched((prev) => ({
        ...prev,
        name: true,
        primaryTargetRole: true,
        weeklyLearningHours: true,
      }));
      if (stepErrors.name) nameInputRef.current?.focus();
      else if (stepErrors.primaryTargetRole) roleInputRef.current?.focus();
      return false;
    }
    return true;
  }

  function goToStep(nextStep: number) {
    if (nextStep > step && !validateStep(step)) {
      return;
    }
    setStep(nextStep);
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validateStep(step)) return;
    // Also flush any unsaved skill or experience drafts if typed
    const finalForm = { ...form };
    if (skillNameDraft.trim()) {
      finalForm.skills = [
        ...finalForm.skills,
        {
          id: makeId('sk'),
          name: skillNameDraft.trim(),
          category: skillCategoryDraft,
          proficiency: skillProfDraft,
          source: 'self_reported',
        },
      ];
      setSkillNameDraft('');
    }
    if (expTitleDraft.trim()) {
      finalForm.experiences = [
        ...finalForm.experiences,
        {
          id: makeId('exp'),
          type: expTypeDraft,
          title: expTitleDraft.trim(),
          organization: expOrgDraft.trim(),
          period: expPeriodDraft.trim(),
          description: expDescDraft.trim(),
        },
      ];
      setExpTitleDraft('');
      setExpOrgDraft('');
      setExpPeriodDraft('');
      setExpDescDraft('');
    }
    await onSubmit(finalForm);
  }

  const showSection = (idx: number) => mode === 'editor' || step === idx;

  const allPresetRoles = CAREER_CATEGORIES.flatMap((c) => [...c.roles]);

  return (
    <form onSubmit={handleSubmit} noValidate className="stack-lg">
      {mode === 'wizard' && (
        <nav aria-label="Onboarding progress" className="card card--subtle" style={{ padding: '1rem' }}>
          <ol
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
              gap: '0.5rem',
            }}
          >
            {STEPS.map((label, i) => {
              const active = i === step;
              const done = i < step;
              return (
                <li key={label} aria-current={active ? 'step' : undefined}>
                  <button
                    type="button"
                    onClick={() => {
                      if (i <= step || validateStep(step)) setStep(i);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.625rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      border: active
                        ? '1.5px solid var(--accent-beacon)'
                        : '1px solid var(--border-subtle)',
                      background: active
                        ? 'var(--bg-surface)'
                        : done
                          ? 'var(--accent-pine-tint)'
                          : 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      className="tabular-nums"
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        color: active
                          ? 'var(--accent-beacon-ink)'
                          : done
                            ? 'var(--accent-pine-ink)'
                            : 'var(--ink-muted)',
                      }}
                    >
                      Step {i + 1} of {STEPS.length}
                    </div>
                    <div style={{ fontSize: '0.825rem', fontWeight: 600 }}>{label}</div>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* SECTION 1: Personal & Academic */}
      {showSection(0) && (
        <section className="card stack-md" aria-labelledby="sec-personal">
          <div>
            <h2 id="sec-personal" ref={step === 0 ? stepHeadingRef : undefined} tabIndex={-1}>
              Personal & Academic Information
            </h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Your education and academic stage help CareerPilot calibrate realistic internships and skill expectations.
            </p>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="pf-name" className="field-label">
                Full Name <span aria-hidden="true">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="pf-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                className="input"
                value={form.name}
                aria-invalid={Boolean(touched.name && errors.name)}
                aria-describedby={errors.name ? 'pf-name-err' : undefined}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  clearError('name');
                }}
                onBlur={() => handleBlur('name')}
                placeholder="e.g., Maya Lin"
              />
              {touched.name && errors.name && (
                <span id="pf-name-err" className="field-error" role="alert">
                  {errors.name}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor="pf-edu" className="field-label">
                Current Education Level
              </label>
              <select
                id="pf-edu"
                name="currentEducation"
                className="select"
                value={form.currentEducation}
                onChange={(e) => setForm((p) => ({ ...p, currentEducation: e.target.value }))}
              >
                <option value="">Select education level...</option>
                <option value="Undergraduate (B.Tech / B.S. / B.A.)">
                  Undergraduate (B.Tech / B.S. / B.A.)
                </option>
                <option value="Graduate (M.S. / MBA / M.Tech)">
                  Graduate (M.S. / MBA / M.Tech)
                </option>
                <option value="Associate / Diploma">Associate / Diploma</option>
                <option value="Recent Graduate">Recent Graduate</option>
                <option value="Bootcamp / Self-Taught">Bootcamp / Self-Taught</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="pf-degree" className="field-label">
                Degree
              </label>
              <input
                id="pf-degree"
                name="degree"
                type="text"
                className="input"
                value={form.degree}
                onChange={(e) => setForm((p) => ({ ...p, degree: e.target.value }))}
                placeholder="e.g., Bachelor of Science"
              />
            </div>

            <div className="field">
              <label htmlFor="pf-spec" className="field-label">
                Specialization / Major
              </label>
              <input
                id="pf-spec"
                name="specialization"
                type="text"
                className="input"
                value={form.specialization}
                onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
                placeholder="e.g., Computer Science"
              />
            </div>

            <div className="field">
              <label htmlFor="pf-uni" className="field-label">
                University / Institution
              </label>
              <input
                id="pf-uni"
                name="university"
                type="text"
                className="input"
                value={form.university}
                onChange={(e) => setForm((p) => ({ ...p, university: e.target.value }))}
                placeholder="e.g., State University"
              />
            </div>

            <div className="field">
              <label htmlFor="pf-year" className="field-label">
                Current Academic Year
              </label>
              <input
                id="pf-year"
                name="currentAcademicYear"
                type="text"
                className="input"
                value={form.currentAcademicYear}
                onChange={(e) =>
                  setForm((p) => ({ ...p, currentAcademicYear: e.target.value }))
                }
                placeholder="e.g., 3rd Year (Junior)"
              />
            </div>

            <div className="field">
              <label htmlFor="pf-grad" className="field-label">
                Expected Graduation Year
              </label>
              <input
                id="pf-grad"
                name="graduationYear"
                type="text"
                inputMode="numeric"
                className="input"
                value={form.graduationYear}
                onChange={(e) => setForm((p) => ({ ...p, graduationYear: e.target.value }))}
                placeholder="e.g., 2027"
              />
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: Career Preferences */}
      {showSection(1) && (
        <section className="card stack-md" aria-labelledby="sec-career">
          <div>
            <h2 id="sec-career" ref={step === 1 ? stepHeadingRef : undefined} tabIndex={-1}>
              Career Preferences & Target Direction
            </h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Select a target role to benchmark your competencies against. You can change this anytime and compare assessments.
            </p>
          </div>
          <div className="form-grid">
            <div className="field field--full">
              <label htmlFor="pf-role" className="field-label">
                Primary Target Role <span aria-hidden="true">*</span>
              </label>
              <span id="pf-role-hint" className="field-hint">
                Pick a common role below or type any specific target career.
              </span>
              <input
                ref={roleInputRef}
                id="pf-role"
                name="primaryTargetRole"
                list="career-role-presets"
                required
                className="input"
                value={form.primaryTargetRole}
                aria-invalid={Boolean(touched.primaryTargetRole && errors.primaryTargetRole)}
                aria-describedby={
                  errors.primaryTargetRole ? 'pf-role-hint pf-role-err' : 'pf-role-hint'
                }
                onChange={(e) => {
                  setForm((p) => ({ ...p, primaryTargetRole: e.target.value }));
                  clearError('primaryTargetRole');
                }}
                onBlur={() => handleBlur('primaryTargetRole')}
                placeholder="e.g., Product Manager"
              />
              <datalist id="career-role-presets">
                {allPresetRoles.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
              <div className="chip-list" style={{ marginTop: '0.35rem' }}>
                {['Product Manager', 'Software Engineer', 'Data Analyst', 'UX Designer'].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`btn btn-sm ${
                        form.primaryTargetRole === preset ? 'btn-pine' : 'btn-secondary'
                      }`}
                      onClick={() => {
                        setForm((p) => ({ ...p, primaryTargetRole: preset }));
                        clearError('primaryTargetRole');
                      }}
                    >
                      {preset}
                    </button>
                  )
                )}
              </div>
              {touched.primaryTargetRole && errors.primaryTargetRole && (
                <span id="pf-role-err" className="field-error" role="alert">
                  {errors.primaryTargetRole}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor="pf-worktype" className="field-label">
                Preferred Type of Work
              </label>
              <input
                id="pf-worktype"
                name="preferredWorkType"
                type="text"
                className="input"
                value={form.preferredWorkType}
                onChange={(e) => setForm((p) => ({ ...p, preferredWorkType: e.target.value }))}
                placeholder="e.g., Summer Internship / Full-time Hybrid"
              />
            </div>

            <div className="field">
              <label htmlFor="pf-secondary" className="field-label">
                Secondary Career Interests
              </label>
              <div className="row-wrap">
                <input
                  id="pf-secondary"
                  type="text"
                  className="input"
                  style={{ flex: 1 }}
                  value={interestDraft}
                  onChange={(e) => setInterestDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addStringTag('secondaryCareerInterests', interestDraft, () =>
                        setInterestDraft('')
                      );
                    }
                  }}
                  placeholder="e.g., Product Strategy"
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    addStringTag('secondaryCareerInterests', interestDraft, () =>
                      setInterestDraft('')
                    )
                  }
                >
                  <Plus size={16} aria-hidden="true" />
                  Add
                </button>
              </div>
              {form.secondaryCareerInterests.length > 0 && (
                <div className="chip-list">
                  {form.secondaryCareerInterests.map((item, idx) => (
                    <span key={item} className="chip">
                      {item}
                      <button
                        type="button"
                        className="chip-remove"
                        aria-label={`Remove ${item}`}
                        onClick={() => removeStringTag('secondaryCareerInterests', idx)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="field field--full">
              <label htmlFor="pf-industries" className="field-label">
                Preferred Industries
              </label>
              <div className="row-wrap">
                <input
                  id="pf-industries"
                  type="text"
                  className="input"
                  style={{ flex: 1 }}
                  value={industryDraft}
                  onChange={(e) => setIndustryDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addStringTag('preferredIndustries', industryDraft, () =>
                        setIndustryDraft('')
                      );
                    }
                  }}
                  placeholder="e.g., Technology, Startups, FinTech"
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    addStringTag('preferredIndustries', industryDraft, () =>
                      setIndustryDraft('')
                    )
                  }
                >
                  <Plus size={16} aria-hidden="true" />
                  Add
                </button>
              </div>
              {form.preferredIndustries.length > 0 && (
                <div className="chip-list">
                  {form.preferredIndustries.map((item, idx) => (
                    <span key={item} className="chip">
                      {item}
                      <button
                        type="button"
                        className="chip-remove"
                        aria-label={`Remove ${item}`}
                        onClick={() => removeStringTag('preferredIndustries', idx)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="field field--full">
              <label htmlFor="pf-ambitions" className="field-label">
                Long-Term Career Ambitions
              </label>
              <textarea
                id="pf-ambitions"
                name="longTermAmbitions"
                className="textarea"
                value={form.longTermAmbitions}
                onChange={(e) => setForm((p) => ({ ...p, longTermAmbitions: e.target.value }))}
                placeholder="Describe the kind of problems, products, or teams you want to lead over the next 3–5 years."
              />
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: Existing Capabilities */}
      {showSection(2) && (
        <section className="card stack-md" aria-labelledby="sec-skills">
          <div>
            <h2 id="sec-skills" ref={step === 2 ? stepHeadingRef : undefined} tabIndex={-1}>
              Existing Capabilities & Tools
            </h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Add your technical, business, communication, and leadership skills with honest proficiency levels.
            </p>
          </div>

          <div
            className="card card--subtle stack-sm"
            style={{ padding: '1rem' }}
          >
            <h3 style={{ fontSize: '0.95rem' }}>Add a Skill</h3>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="sk-name" className="field-label">
                  Skill Name
                </label>
                <input
                  id="sk-name"
                  type="text"
                  className="input"
                  value={skillNameDraft}
                  onChange={(e) => setSkillNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="e.g., Communication, Python, SQL"
                />
              </div>
              <div className="field">
                <label htmlFor="sk-cat" className="field-label">
                  Category
                </label>
                <select
                  id="sk-cat"
                  className="select"
                  value={skillCategoryDraft}
                  onChange={(e) => setSkillCategoryDraft(e.target.value as SkillCategory)}
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {SKILL_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sk-prof" className="field-label">
                  Proficiency Level
                </label>
                <select
                  id="sk-prof"
                  className="select"
                  value={skillProfDraft}
                  onChange={(e) => setSkillProfDraft(e.target.value as ProficiencyLevel)}
                >
                  {PROFICIENCY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addSkill}>
                <Plus size={15} aria-hidden="true" />
                Add Skill to Profile
              </button>
            </div>
          </div>

          {form.skills.length > 0 && (
            <div className="stack-sm">
              {form.skills.map((sk) => (
                <div
                  key={sk.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <strong>{sk.name}</strong>
                    <span
                      className="badge badge--neutral"
                      style={{ marginLeft: '0.5rem' }}
                    >
                      {SKILL_CATEGORY_LABELS[sk.category]}
                    </span>
                  </div>
                  <div className="row-wrap">
                    <label htmlFor={`sk-lvl-${sk.id}`} className="visually-hidden">
                      Proficiency for {sk.name}
                    </label>
                    <select
                      id={`sk-lvl-${sk.id}`}
                      className="select"
                      style={{ width: 'auto', minBlockSize: '38px', padding: '0.35rem 0.65rem' }}
                      value={sk.proficiency}
                      onChange={(e) =>
                        updateSkillProficiency(sk.id, e.target.value as ProficiencyLevel)
                      }
                    >
                      {PROFICIENCY_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove skill ${sk.name}`}
                      onClick={() => removeSkill(sk.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="form-grid">
            <div className="field field--full">
              <label htmlFor="pf-tools" className="field-label">
                Tools & Platforms Known
              </label>
              <div className="row-wrap">
                <input
                  id="pf-tools"
                  type="text"
                  className="input"
                  style={{ flex: 1 }}
                  value={toolDraft}
                  onChange={(e) => setToolDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addStringTag('toolsAndPlatforms', toolDraft, () => setToolDraft(''));
                    }
                  }}
                  placeholder="e.g., Figma, Git, SQL, Jira, Excel"
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    addStringTag('toolsAndPlatforms', toolDraft, () => setToolDraft(''))
                  }
                >
                  <Plus size={16} aria-hidden="true" />
                  Add
                </button>
              </div>
              {form.toolsAndPlatforms.length > 0 && (
                <div className="chip-list">
                  {form.toolsAndPlatforms.map((t, idx) => (
                    <span key={t} className="chip">
                      {t}
                      <button
                        type="button"
                        className="chip-remove"
                        aria-label={`Remove ${t}`}
                        onClick={() => removeStringTag('toolsAndPlatforms', idx)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="field field--full">
              <label htmlFor="pf-leadership" className="field-label">
                Leadership Experience Summary
              </label>
              <textarea
                id="pf-leadership"
                name="leadershipExperience"
                className="textarea"
                value={form.leadershipExperience}
                onChange={(e) =>
                  setForm((p) => ({ ...p, leadershipExperience: e.target.value }))
                }
                placeholder="Summarize team coordination, club leadership, or organizing roles."
              />
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: Experience */}
      {showSection(3) && (
        <section className="card stack-md" aria-labelledby="sec-exp">
          <div>
            <h2 id="sec-exp" ref={step === 3 ? stepHeadingRef : undefined} tabIndex={-1}>
              Experience, Projects & Activities
            </h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Include internships, student clubs, volunteering, hackathons, projects, entrepreneurship, or awards.
            </p>
          </div>

          <div className="card card--subtle stack-sm" style={{ padding: '1rem' }}>
            <h3 style={{ fontSize: '0.95rem' }}>Add Experience Entry</h3>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="exp-type" className="field-label">
                  Type
                </label>
                <select
                  id="exp-type"
                  className="select"
                  value={expTypeDraft}
                  onChange={(e) => setExpTypeDraft(e.target.value as ExperienceType)}
                >
                  {EXPERIENCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {EXPERIENCE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="exp-title" className="field-label">
                  Title / Role
                </label>
                <input
                  id="exp-title"
                  type="text"
                  className="input"
                  value={expTitleDraft}
                  onChange={(e) => setExpTitleDraft(e.target.value)}
                  placeholder="e.g., Product Club Coordinator"
                />
              </div>
              <div className="field">
                <label htmlFor="exp-org" className="field-label">
                  Organization / Event
                </label>
                <input
                  id="exp-org"
                  type="text"
                  className="input"
                  value={expOrgDraft}
                  onChange={(e) => setExpOrgDraft(e.target.value)}
                  placeholder="e.g., University Entrepreneurship Cell"
                />
              </div>
              <div className="field">
                <label htmlFor="exp-period" className="field-label">
                  Timeframe
                </label>
                <input
                  id="exp-period"
                  type="text"
                  className="input"
                  value={expPeriodDraft}
                  onChange={(e) => setExpPeriodDraft(e.target.value)}
                  placeholder="e.g., Summer 2025"
                />
              </div>
              <div className="field field--full">
                <label htmlFor="exp-desc" className="field-label">
                  Key Contribution or Outcome
                </label>
                <textarea
                  id="exp-desc"
                  className="textarea"
                  style={{ minBlockSize: '72px' }}
                  value={expDescDraft}
                  onChange={(e) => setExpDescDraft(e.target.value)}
                  placeholder="What did you build, coordinate, or achieve?"
                />
              </div>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={addExperience}
              >
                <Plus size={15} aria-hidden="true" />
                Add Experience
              </button>
            </div>
          </div>

          {form.experiences.length > 0 && (
            <div className="stack-sm">
              {form.experiences.map((exp) => (
                <div
                  key={exp.id}
                  className="card"
                  style={{ padding: '1rem', boxShadow: 'none' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <span className="badge badge--info" style={{ marginBottom: '0.35rem' }}>
                        {EXPERIENCE_TYPE_LABELS[exp.type]}
                      </span>
                      <h3 style={{ fontSize: '1rem' }}>{exp.title}</h3>
                      {(exp.organization || exp.period) && (
                        <p style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                          {[exp.organization, exp.period].filter(Boolean).join(' • ')}
                        </p>
                      )}
                      {exp.description && (
                        <p style={{ fontSize: '0.875rem', marginTop: '0.375rem' }}>
                          {exp.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove experience ${exp.title}`}
                      onClick={() => removeExperience(exp.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION 5: Learning Preferences */}
      {showSection(4) && (
        <section className="card stack-md" aria-labelledby="sec-learning">
          <div>
            <h2 id="sec-learning" ref={step === 4 ? stepHeadingRef : undefined} tabIndex={-1}>
              Learning Preferences & Weekly Capacity
            </h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Your roadmap tasks and project timelines are calibrated directly to your weekly learning hours.
            </p>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="pf-hours" className="field-label">
                Weekly Learning Hours Available <span aria-hidden="true">*</span>
              </label>
              <span id="pf-hours-hint" className="field-hint">
                Realistic weekly commitment (1–60 hours)
              </span>
              <input
                id="pf-hours"
                name="weeklyLearningHours"
                type="number"
                min={1}
                max={60}
                required
                className="input"
                value={form.weeklyLearningHours}
                aria-invalid={Boolean(
                  touched.weeklyLearningHours && errors.weeklyLearningHours
                )}
                aria-describedby={
                  errors.weeklyLearningHours
                    ? 'pf-hours-hint pf-hours-err'
                    : 'pf-hours-hint'
                }
                onChange={(e) => {
                  setForm((p) => ({
                    ...p,
                    weeklyLearningHours: Number(e.target.value),
                  }));
                  clearError('weeklyLearningHours');
                }}
                onBlur={() => handleBlur('weeklyLearningHours')}
              />
              {touched.weeklyLearningHours && errors.weeklyLearningHours && (
                <span id="pf-hours-err" className="field-error" role="alert">
                  {errors.weeklyLearningHours}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor="pf-style" className="field-label">
                Preferred Learning Style
              </label>
              <select
                id="pf-style"
                name="preferredLearningStyle"
                className="select"
                value={form.preferredLearningStyle}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    preferredLearningStyle: e.target.value as LearningStyle,
                  }))
                }
              >
                {LEARNING_STYLES.map((st) => (
                  <option key={st} value={st}>
                    {LEARNING_STYLE_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field field--full">
              <label htmlFor="pf-priorities" className="field-label">
                Current Learning Priorities
              </label>
              <div className="row-wrap">
                <input
                  id="pf-priorities"
                  type="text"
                  className="input"
                  style={{ flex: 1 }}
                  value={priorityDraft}
                  onChange={(e) => setPriorityDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addStringTag('currentLearningPriorities', priorityDraft, () =>
                        setPriorityDraft('')
                      );
                    }
                  }}
                  placeholder="e.g., Product metrics, Interview prep, Portfolio case studies"
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    addStringTag('currentLearningPriorities', priorityDraft, () =>
                      setPriorityDraft('')
                    )
                  }
                >
                  <Plus size={16} aria-hidden="true" />
                  Add
                </button>
              </div>
              {form.currentLearningPriorities.length > 0 && (
                <div className="chip-list">
                  {form.currentLearningPriorities.map((pr, idx) => (
                    <span key={pr} className="chip">
                      {pr}
                      <button
                        type="button"
                        className="chip-remove"
                        aria-label={`Remove ${pr}`}
                        onClick={() => removeStringTag('currentLearningPriorities', idx)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Navigation / Submit Footer */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        {mode === 'wizard' ? (
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={step === 0 || submitting}
              onClick={() => goToStep(step - 1)}
            >
              Previous Step
            </button>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => goToStep(step + 1)}
              >
                Next: {STEPS[step + 1]}
              </button>
            ) : (
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving Profile...' : submitLabel}
              </button>
            )}
          </>
        ) : (
          <div style={{ marginInlineStart: 'auto' }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving Changes...' : submitLabel}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
