import {
  BarChart3,
  Briefcase,
  Compass,
  FileText,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  UserCircle,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { apiClient } from '../services/apiClient';
import { useToast } from './ToastContext';
import { useWorkspace } from './WorkspaceContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, badgeKey: null },
  { to: '/profile', label: 'Career Profile', icon: UserCircle, badgeKey: 'profile' },
  { to: '/resume', label: 'Resume Analysis', icon: FileText, badgeKey: null },
  { to: '/assessment', label: 'AI Assessment', icon: Compass, badgeKey: 'assessment' },
  { to: '/skills', label: 'Skill Gaps', icon: BarChart3, badgeKey: 'skills' },
  { to: '/roadmap', label: '90-Day Roadmap', icon: MapIcon, badgeKey: 'roadmap' },
  { to: '/projects', label: 'Projects & Portfolio', icon: FolderKanban, badgeKey: 'projects' },
  { to: '/assistant', label: 'Career Assistant', icon: MessageSquareText, badgeKey: null },
] as const;

export function AppShell() {
  const { profile, staleStatus, health, refreshWorkspace } = useWorkspace();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const drawerRef = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
    }
  }, [drawerOpen]);

  // Close mobile drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  async function handleLoadSample() {
    setBusyAction(true);
    try {
      await apiClient.loadSampleProfile();
      await refreshWorkspace();
      notify('Loaded sample CS Student → Product Manager profile.', 'success');
      navigate('/dashboard');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load sample profile.', 'error');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleResetWorkspace() {
    setBusyAction(true);
    try {
      await apiClient.resetWorkspace();
      await refreshWorkspace();
      setConfirmResetOpen(false);
      notify('Workspace cleared. Start fresh anytime.', 'info');
      navigate('/onboarding');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to reset workspace.', 'error');
    } finally {
      setBusyAction(false);
    }
  }

  function renderBadge(key: string | null) {
    if (!key) return null;
    if (key === 'profile' && profile) {
      return <span className="rail-nav-badge tabular-nums">{profile.completionPercentage}%</span>;
    }
    if (key === 'assessment' && staleStatus.assessmentStale) {
      return <span className="rail-nav-badge rail-nav-badge--stale">Outdated</span>;
    }
    if (key === 'skills' && staleStatus.skillGapsStale) {
      return <span className="rail-nav-badge rail-nav-badge--stale">Outdated</span>;
    }
    if (key === 'roadmap' && staleStatus.roadmapStale) {
      return <span className="rail-nav-badge rail-nav-badge--stale">Outdated</span>;
    }
    if (key === 'projects' && staleStatus.projectsStale) {
      return <span className="rail-nav-badge rail-nav-badge--stale">Outdated</span>;
    }
    return null;
  }

  const navContent = (
    <>
      <div className="rail-brand">
        <Link to="/" style={{ textDecoration: 'none' }} aria-label="CareerPilot Home">
          <BrandLogo variant="light" showSubtitle />
        </Link>
      </div>

      <div className="rail-student-card">
        {profile ? (
          <>
            <div className="rail-student-name">{profile.name}</div>
            <div className="rail-student-role">
              <Briefcase
                size={12}
                style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }}
                aria-hidden="true"
              />
              {profile.primaryTargetRole}
            </div>
            <div className="rail-completion">
              <div className="rail-completion-row">
                <span>Profile completeness</span>
                <span className="tabular-nums">{profile.completionPercentage}%</span>
              </div>
              <div className="rail-progress-track">
                <div
                  className="rail-progress-fill"
                  style={{ width: `${profile.completionPercentage}%` }}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="rail-student-name">No Profile Yet</div>
            <div className="rail-student-role">Complete onboarding or load sample data</div>
            <Link
              to="/onboarding"
              className="btn btn-primary btn-sm"
              style={{ marginTop: '0.625rem', width: '100%' }}
            >
              Start Onboarding
            </Link>
          </>
        )}
      </div>

      <nav className="rail-nav" aria-label="Primary">
        <div className="rail-nav-label">Career Journey</div>
        <ul className="rail-nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink to={item.to} className="rail-nav-link">
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                  {renderBadge(item.badgeKey)}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="rail-footer">
        {health && (
          <div
            style={{
              fontSize: '0.7rem',
              color: 'var(--ink-rail-muted)',
              paddingInline: '0.25rem',
              marginBottom: '0.25rem',
            }}
          >
            AI Engine: {health.aiConfigured ? `${health.aiModel} ready` : 'API key missing'}
          </div>
        )}
        <button
          type="button"
          className="btn btn-rail-ghost btn-sm"
          disabled={busyAction}
          onClick={handleLoadSample}
        >
          <Sparkles size={14} aria-hidden="true" />
          Load Sample Profile
        </button>
        {profile && (
          <button
            type="button"
            className="btn btn-rail-ghost btn-sm"
            disabled={busyAction}
            onClick={() => setConfirmResetOpen(true)}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset Workspace
          </button>
        )}
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <a href="#page-heading" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Persistent Navigation Rail */}
      <aside className="desktop-rail" aria-label="Workspace navigation">
        {navContent}
      </aside>

      {/* Mobile Compact Header */}
      <header className="mobile-topbar">
        <Link to="/" style={{ textDecoration: 'none' }} aria-label="CareerPilot Home">
          <BrandLogo variant="light" />
        </Link>
        <button
          type="button"
          className="btn btn-rail-ghost btn-sm"
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setDrawerOpen(true)}
        >
          <Menu size={18} aria-hidden="true" />
          Menu
        </button>
      </header>

      {/* Mobile Native Modal Drawer */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        className="mobile-drawer"
        aria-label="Mobile navigation"
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setDrawerOpen(false);
        }}
      >
        <div className="mobile-drawer-panel">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-rail-ghost btn-sm"
              aria-label="Close menu"
              autoFocus
              onClick={() => setDrawerOpen(false)}
            >
              <X size={16} aria-hidden="true" />
              Close
            </button>
          </div>
          {navContent}
        </div>
      </dialog>

      {/* Main Workspace */}
      <main className="main-workspace">
        <div className="workspace-container">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Quick-Tab Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Quick navigation">
        <NavLink to="/dashboard" className="mobile-bottom-link">
          <LayoutDashboard size={19} aria-hidden="true" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/skills" className="mobile-bottom-link">
          <BarChart3 size={19} aria-hidden="true" />
          <span>Skills</span>
        </NavLink>
        <NavLink to="/roadmap" className="mobile-bottom-link">
          <MapIcon size={19} aria-hidden="true" />
          <span>Roadmap</span>
        </NavLink>
        <NavLink to="/projects" className="mobile-bottom-link">
          <FolderKanban size={19} aria-hidden="true" />
          <span>Projects</span>
        </NavLink>
        <button
          type="button"
          className="mobile-bottom-link"
          onClick={() => setDrawerOpen(true)}
        >
          <Layers size={19} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset workspace data?"
        description="This permanently clears the current student profile, assessments, skill gaps, roadmap progress, projects, and assistant history from the local database."
        confirmLabel="Reset Workspace"
        variant="danger"
        busy={busyAction}
        onConfirm={handleResetWorkspace}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
