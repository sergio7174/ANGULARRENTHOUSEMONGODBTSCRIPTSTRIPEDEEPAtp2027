// renthouseappsignals/src/app/services/agent/agent-api.service.ts
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../shared/environment/environments';

export type AgentPanelRole = 'tenant' | 'owner';

export type AgentRunStatus =
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'rejected';

export interface AgentStepTrace {
  stepIndex: number;
  nodeOrAgent: string;
  toolName?: string;
  summary: string;
  timestamp?: string;
}

export interface PendingApprovalSummary {
  id: string;
  runId: string;
  toolName: string;
  actionSummary: string;
  proposedPayload: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  createdAt?: string;
}

export interface AgentRunResponse {
  id: string;
  threadId: string;
  userId: string;
  status: AgentRunStatus;
  prompt: string;
  steps: AgentStepTrace[];
  pendingApproval: PendingApprovalSummary | null;
  output: Record<string, unknown> | string | null;
  error: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AgentRunContext {
  role?: AgentPanelRole;
  houseCode?: string;
  propertyId?: string;
  checkIn?: string;
  checkOut?: string;
  [key: string]: unknown;
}

export interface StartAgentRunRequest {
  prompt: string;
  threadId?: string;
  context?: AgentRunContext;
}

export type ApprovalDecision = 'approve' | 'reject';

export interface DecideApprovalRequest {
  decision: ApprovalDecision;
  note?: string;
}

interface EnvironmentConfig {
  endpoint?: string;
  apiUrl?: string;
  apiBaseUrl?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AgentApiService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiBase = this.resolveApiBase(environment as EnvironmentConfig);

  startRun(payload: StartAgentRunRequest): Observable<AgentRunResponse> {
    const normalizedPayload: StartAgentRunRequest = {
      prompt: payload.prompt.trim(),
      ...(payload.threadId?.trim() ? { threadId: payload.threadId.trim() } : {}),
      ...(payload.context ? { context: this.normalizeContext(payload.context) } : {}),
    };

    return this.http
      .post<AgentRunResponse>(`${this.apiBase}/api/agent/runs`, normalizedPayload, {
        headers: this.authorizationHeaders(),
        withCredentials: true,
      })
      .pipe(
        catchError((error: HttpErrorResponse) =>
          this.handleError(error, 'Failed to start agent run'),
        ),
      );
  }

  getRecentRuns(limit = 20): Observable<AgentRunResponse[]> {
    const safeLimit = Math.min(Math.max(Math.trunc(Number(limit)) || 20, 1), 100);
    return this.http
      .get<AgentRunResponse[]>(`${this.apiBase}/api/agent/runs`, {
        params: { limit: String(safeLimit) },
        headers: this.authorizationHeaders(),
        withCredentials: true,
      })
      .pipe(
        catchError((error: HttpErrorResponse) =>
          this.handleError(error, 'Failed to load recent runs'),
        ),
      );
  }

  getRunById(runId: string): Observable<AgentRunResponse> {
    const encodedId = encodeURIComponent(runId.trim());
    return this.http
      .get<AgentRunResponse>(`${this.apiBase}/api/agent/runs/${encodedId}`, {
        headers: this.authorizationHeaders(),
        withCredentials: true,
      })
      .pipe(
        catchError((error: HttpErrorResponse) =>
          this.handleError(error, `Failed to load run ${runId}`),
        ),
      );
  }

  getPendingApprovals(): Observable<PendingApprovalSummary[]> {
    return this.http
      .get<PendingApprovalSummary[]>(`${this.apiBase}/api/agent/approvals/pending`, {
        headers: this.authorizationHeaders(),
        withCredentials: true,
      })
      .pipe(
        catchError((error: HttpErrorResponse) =>
          this.handleError(error, 'Failed to load pending approvals'),
        ),
      );
  }

  decideApproval(
    approvalId: string,
    decision: ApprovalDecision,
    note?: string,
  ): Observable<AgentRunResponse> {
    const encodedId = encodeURIComponent(approvalId.trim());
    const trimmedNote = note?.trim();
    const body: DecideApprovalRequest = {
      decision,
      ...(trimmedNote ? { note: trimmedNote } : {}),
    };

    return this.http
      .post<AgentRunResponse>(
        `${this.apiBase}/api/agent/approvals/${encodedId}/decision`,
        body,
        {
          headers: this.authorizationHeaders(),
          withCredentials: true,
        },
      )
      .pipe(
        catchError((error: HttpErrorResponse) =>
          this.handleError(error, `Failed to resolve approval ${approvalId}`),
        ),
      );
  }

  private normalizeContext(context: AgentRunContext): AgentRunContext {
    const normalized: AgentRunContext = {};

    for (const [key, value] of Object.entries(context)) {
      if (value === undefined || value === null) {
        continue;
      }
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed) {
          normalized[key] = trimmed;
        }
        continue;
      }
      normalized[key] = value;
    }

    return normalized;
  }

  private resolveApiBase(env: EnvironmentConfig): string {
    const raw =
      env.endpoint ?? env.apiUrl ?? env.apiBaseUrl ?? 'http://localhost:3001';
    return raw.replace(/\/+$/, '').replace(/\/api$/i, '');
  }

  private authorizationHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    const userId = this.authService.userId();
    const headers: Record<string, string> = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (userId && userId !== 'None') {
      headers['X-User-Id'] = userId;
    }

    return new HttpHeaders(headers);
  }

  private handleError(
    error: HttpErrorResponse,
    fallbackMessage: string,
  ): Observable<never> {
    const payload = error.error;
    const rawMessage =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? (payload as { message?: unknown }).message
        : null;

    const message = Array.isArray(rawMessage)
      ? rawMessage.join(', ')
      : typeof rawMessage === 'string' && rawMessage.trim()
        ? rawMessage
        : error.message || fallbackMessage;

    return throwError(() => new Error(message));
  }
}