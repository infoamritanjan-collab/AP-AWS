import type {
  CareerAssessmentRecord,
  ChatMessageRecord,
  DashboardResponse,
  ProjectRecord,
  ResumeAnalysisRecord,
  RoadmapRecord,
  RoadmapTaskRecord,
  SkillGapRecord,
  StaleStatus,
  StudentProfile,
  StudentProfileInput,
} from '@shared/schemas/index';
import type { ProficiencyLevel, ProjectStatus } from '@shared/types/index';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly issues?: Array<{ path: string; message: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    issues?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Could not reach the CareerPilot server. Check that the backend is running and your connection is active.'
    );
  }

  let payload: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const errObj =
      payload && typeof payload === 'object' && 'error' in payload
        ? (payload as {
            error: {
              code?: string;
              message?: string;
              issues?: Array<{ path: string; message: string }>;
            };
          }).error
        : null;
    throw new ApiClientError(
      response.status,
      errObj?.code || `HTTP_${response.status}`,
      errObj?.message || `Request failed with status ${response.status}.`,
      errObj?.issues
    );
  }

  return payload as T;
}

export interface HealthResponse {
  status: string;
  database: string;
  aiConfigured: boolean;
  aiModel: string;
  timestamp: string;
}

export const apiClient = {
  getHealth(): Promise<HealthResponse> {
    return request<HealthResponse>('/api/health');
  },

  getProfile(): Promise<{ profile: StudentProfile | null; staleStatus: StaleStatus }> {
    return request('/api/profile');
  },

  saveProfile(
    input: StudentProfileInput
  ): Promise<{ profile: StudentProfile; staleStatus: StaleStatus }> {
    return request('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  },

  loadSampleProfile(): Promise<{
    profile: StudentProfile;
    staleStatus: StaleStatus;
  }> {
    return request('/api/profile/sample', { method: 'POST' });
  },

  resetWorkspace(): Promise<{ reset: boolean }> {
    return request('/api/profile', { method: 'DELETE' });
  },

  analyzeResume(file: File): Promise<{ resumeAnalysis: ResumeAnalysisRecord }> {
    const formData = new FormData();
    formData.append('resume', file);
    return request('/api/resume/analyze', {
      method: 'POST',
      body: formData,
    });
  },

  getLatestResume(): Promise<{ resumeAnalysis: ResumeAnalysisRecord | null }> {
    return request('/api/resume/latest');
  },

  generateAssessment(): Promise<{
    assessment: CareerAssessmentRecord;
    skillGaps: SkillGapRecord[];
    staleStatus: StaleStatus;
  }> {
    return request('/api/assessment/generate', { method: 'POST' });
  },

  getLatestAssessment(): Promise<{
    assessment: CareerAssessmentRecord | null;
    staleStatus: StaleStatus;
  }> {
    return request('/api/assessment/latest');
  },

  getAssessmentHistory(): Promise<{ assessments: CareerAssessmentRecord[] }> {
    return request('/api/assessment/history');
  },

  getSkillGaps(): Promise<{
    gaps: SkillGapRecord[];
    assessmentId: string | null;
    targetRole: string | null;
    staleStatus: StaleStatus;
  }> {
    return request('/api/skills/gaps');
  },

  updateSkillProficiency(
    skillGapId: string,
    currentProficiency: ProficiencyLevel
  ): Promise<{ skillGap: SkillGapRecord; staleStatus: StaleStatus }> {
    return request(`/api/skills/${encodeURIComponent(skillGapId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentProficiency }),
    });
  },

  generateRoadmap(preserveCompleted: boolean = true): Promise<{
    roadmap: RoadmapRecord;
    staleStatus: StaleStatus;
  }> {
    return request('/api/roadmap/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preserveCompleted }),
    });
  },

  getCurrentRoadmap(): Promise<{
    roadmap: RoadmapRecord | null;
    staleStatus: StaleStatus;
  }> {
    return request('/api/roadmap/current');
  },

  updateTaskStatus(
    taskId: string,
    status: 'pending' | 'completed'
  ): Promise<{ task: RoadmapTaskRecord }> {
    return request(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  },

  recommendProjects(): Promise<{
    projects: ProjectRecord[];
    staleStatus: StaleStatus;
  }> {
    return request('/api/projects/recommend', { method: 'POST' });
  },

  getProjects(): Promise<{
    projects: ProjectRecord[];
    staleStatus: StaleStatus;
  }> {
    return request('/api/projects');
  },

  updateProject(
    projectId: string,
    data: { status?: ProjectStatus; portfolioNotes?: string }
  ): Promise<{ project: ProjectRecord }> {
    return request(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  sendAssistantMessage(message: string): Promise<{
    sessionId: string;
    userMessage: ChatMessageRecord;
    assistantMessage: ChatMessageRecord;
  }> {
    return request('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
  },

  getAssistantHistory(): Promise<{
    sessionId: string | null;
    messages: ChatMessageRecord[];
  }> {
    return request('/api/assistant/history');
  },

  getDashboard(): Promise<DashboardResponse> {
    return request('/api/dashboard');
  },
};
