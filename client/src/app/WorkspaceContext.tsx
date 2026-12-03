import type { StaleStatus, StudentProfile } from '@shared/schemas/index';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiClient, type HealthResponse } from '../services/apiClient';

interface WorkspaceContextValue {
  profile: StudentProfile | null;
  staleStatus: StaleStatus;
  health: HealthResponse | null;
  loading: boolean;
  refreshWorkspace: () => Promise<void>;
}

const EMPTY_STALE: StaleStatus = {
  assessmentStale: false,
  skillGapsStale: false,
  roadmapStale: false,
  projectsStale: false,
  reasons: [],
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [staleStatus, setStaleStatus] = useState<StaleStatus>(EMPTY_STALE);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshWorkspace = useCallback(async () => {
    try {
      const [profileRes, healthRes] = await Promise.all([
        apiClient.getProfile(),
        apiClient.getHealth().catch(() => null),
      ]);
      setProfile(profileRes.profile);
      setStaleStatus(profileRes.staleStatus);
      if (healthRes) setHealth(healthRes);
    } catch {
      // Errors are surfaced cleanly by individual pages
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  return (
    <WorkspaceContext.Provider
      value={{ profile, staleStatus, health, loading, refreshWorkspace }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return ctx;
}
