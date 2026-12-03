import { CAREER_CATEGORIES } from '@shared/types/index';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  FileSearch,
  FolderKanban,
  Map as MapIcon,
  MessageSquareText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { BrandLogo } from '../components/BrandLogo';
import { apiClient } from '../services/apiClient';

const JOURNEY_STEPS = [
  { step: '01', title: 'Discover & Profile', desc: 'Capture your academic path, interests, skills, experiences, and weekly study hours.' },
  { step: '02', title: 'Analyze Resume', desc: 'Upload a PDF resume for structured extraction and selective profile import.' },
  { step: '03', title: 'AI Career Assessment', desc: 'Evaluate your readiness against your target career with honest, grounded observations.' },
  { step: '04', title: 'Identify Skill Gaps', desc: 'Compare self-reported & AI-inferred skills against a role competency framework.' },
  { step: '05', title: 'Build 90-Day Roadmap', desc: 'Follow a realistic 3-phase action plan calibrated to your weekly schedule.' },
  { step: '06', title: 'Develop Projects', desc: 'Build portfolio deliverables directly targeting your highest-priority gaps.' },
  { step: '07', title: 'Track Progress', desc: 'Check off tasks, update skill levels, and monitor real progress on your dashboard.' },
  { step: '08', title: 'Get Career Guidance', desc: 'Ask the contextual AI Career Assistant grounded in your actual roadmap and gaps.' },
];

export function LandingPage() {
  const { profile, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [loadingSample, setLoadingSample] = useState(false);

  async function handleTrySample() {
    setLoadingSample(true);
    try {
      await apiClient.loadSampleProfile();
      await refreshWorkspace();
      notify('Sample student profile loaded. Ready to generate your assessment!', 'success');
      navigate('/dashboard');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load sample profile.', 'error');
    } finally {
      setLoadingSample(false);
    }
  }

  return (
    <div className="landing-shell">
      <header className="landing-header">
        <BrandLogo variant="dark" showSubtitle />
        <nav aria-label="Landing actions" className="row-wrap">
          {profile ? (
            <Link to="/dashboard" className="btn btn-secondary btn-sm">
              Open Workspace
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loadingSample}
              onClick={handleTrySample}
            >
              <Sparkles size={15} aria-hidden="true" />
              {loadingSample ? 'Loading...' : 'Explore Sample Profile'}
            </button>
          )}
          <Link to="/onboarding" className="btn btn-primary btn-sm">
            Get Started
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <main className="landing-main stack-lg">
        {/* Hero Section */}
        <section className="landing-hero" aria-labelledby="hero-title">
          <div className="stack-md">
            <span className="badge badge--beacon" style={{ alignSelf: 'flex-start' }}>
              <Compass size={13} aria-hidden="true" />
              Your career. Your roadmap.
            </span>
            <h1 id="hero-title" className="landing-display">
              Turn career confusion into a measurable 90-day action plan.
            </h1>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '1.0625rem', maxWidth: '58ch' }}>
              CareerPilot connects your academic background, resume, skill gaps, learning roadmap,
              portfolio projects, and AI career guidance into one continuous workspace—no account
              registration required to explore.
            </p>
            <div className="row-wrap" style={{ marginTop: '0.5rem' }}>
              <Link to="/onboarding" className="btn btn-primary">
                Get Started — Build Your Profile
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loadingSample}
                onClick={handleTrySample}
              >
                <Sparkles size={16} aria-hidden="true" />
                {loadingSample ? 'Loading Sample...' : 'Explore with Sample CS → PM Profile'}
              </button>
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--ink-muted)' }}>
              Built for students answering: <em>What career fits me? What skills am I missing? What should I build next?</em>
            </p>
          </div>

          {/* Realistic Product Preview */}
          <aside className="preview-panel stack-md" aria-label="Sample product workflow preview">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="page-eyebrow" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Illustrative Preview
                </div>
                <strong style={{ fontSize: '1.05rem' }}>Target: Product Manager</strong>
              </div>
              <span className="badge badge--pine">10 hrs / week</span>
            </div>

            <div className="card card--subtle stack-sm" style={{ padding: '0.875rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <strong>Skill Gap Benchmark</strong>
                <span className="tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                  Developing → Proficient
                </span>
              </div>
              <div className="row-wrap">
                <span className="badge badge--rust">User Discovery (Significant Gap)</span>
                <span className="badge badge--amber">SQL & Metrics (Moderate Gap)</span>
                <span className="badge badge--pine">Communication (On Target)</span>
              </div>
            </div>

            <div className="stack-sm">
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                90-Day Trajectory Preview
              </div>
              <div className="card" style={{ padding: '0.75rem 0.875rem', boxShadow: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                    <CheckCircle2
                      size={14}
                      style={{ display: 'inline', verticalAlign: '-2px', color: 'var(--accent-pine)', marginRight: '6px' }}
                      aria-hidden="true"
                    />
                    RM-P1-01: Write a 2-page Product Teardown
                  </span>
                  <span className="badge badge--pine">Days 1–30</span>
                </div>
              </div>
              <div className="card" style={{ padding: '0.75rem 0.875rem', boxShadow: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                    RM-P2-02: Conduct 5 user discovery interviews
                  </span>
                  <span className="badge badge--amber">Days 31–60</span>
                </div>
              </div>
            </div>
          </aside>
        </section>

        {/* Key Capabilities */}
        <section className="stack-md" aria-labelledby="cap-heading">
          <div>
            <div className="page-eyebrow">Connected Intelligence</div>
            <h2 id="cap-heading">Every module reads from the same source of truth</h2>
          </div>
          <div className="grid-3">
            <article className="card stack-sm">
              <FileSearch size={22} color="var(--accent-beacon)" aria-hidden="true" />
              <h3>Resume Extraction & Review</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                Upload a PDF resume, inspect Gemini-extracted skills and experiences in an editable review screen, and import only what you approve.
              </p>
            </article>
            <article className="card stack-sm">
              <BarChart3 size={22} color="var(--accent-pine)" aria-hidden="true" />
              <h3>Competency Skill Gap Map</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                See self-reported vs. Gemini-inferred skills side by side against target role benchmarks, and update proficiency anytime.
              </p>
            </article>
            <article className="card stack-sm">
              <MapIcon size={22} color="var(--accent-beacon)" aria-hidden="true" />
              <h3>3-Phase 90-Day Roadmap</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                Foundation, Practical Skills, and Readiness tasks tied directly to your skill gaps and calibrated to your weekly study budget.
              </p>
            </article>
            <article className="card stack-sm">
              <FolderKanban size={22} color="var(--accent-pine)" aria-hidden="true" />
              <h3>Gap-Targeted Projects</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                Receive realistic portfolio project briefs with step-by-step plans and track completed deliverables in your portfolio.
              </p>
            </article>
            <article className="card stack-sm">
              <MessageSquareText size={22} color="var(--accent-info)" aria-hidden="true" />
              <h3>Contextual Career Assistant</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                Ask questions grounded in your actual roadmap tasks, skill gaps, and assessment—never generic boilerplate.
              </p>
            </article>
            <article className="card stack-sm">
              <TrendingUp size={22} color="var(--accent-pine)" aria-hidden="true" />
              <h3>Honest Progress & Freshness</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                Every dashboard metric is calculated from persisted SQLite records, with automatic stale alerts when you update your goals.
              </p>
            </article>
          </div>
        </section>

        {/* 8-Stage Journey */}
        <section className="card stack-md" aria-labelledby="journey-heading">
          <div>
            <div className="page-eyebrow">How CareerPilot Works</div>
            <h2 id="journey-heading">One continuous eight-stage workflow</h2>
          </div>
          <div className="grid-4">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.step}
                style={{
                  padding: '0.875rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-subtle)',
                }}
              >
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: 'var(--accent-beacon-ink)',
                  }}
                >
                  STAGE {item.step}
                </div>
                <h3 style={{ marginTop: '0.2rem', fontSize: '0.95rem' }}>{item.title}</h3>
                <p style={{ fontSize: '0.825rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Career Categories */}
        <section className="stack-md" aria-labelledby="categories-heading">
          <div>
            <div className="page-eyebrow">Career Tracks</div>
            <h2 id="categories-heading">Supported career categories & custom roles</h2>
          </div>
          <div className="grid-4">
            {CAREER_CATEGORIES.map((cat) => (
              <div key={cat.category} className="card stack-sm">
                <h3>{cat.category}</h3>
                <ul
                  style={{
                    margin: 0,
                    paddingInlineStart: '1.1rem',
                    fontSize: '0.875rem',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {cat.roles.map((role) => (
                    <li key={role} style={{ marginBlock: '0.2rem' }}>
                      {role}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
