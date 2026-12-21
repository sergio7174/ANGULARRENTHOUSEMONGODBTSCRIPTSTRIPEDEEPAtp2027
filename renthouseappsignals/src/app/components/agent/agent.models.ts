// src/app/agent/agent.models.ts
export type AgentRunStatus =
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'rejected';

export type AgentApprovalStatus = 'pending' | 'approved' | 'rejected';

export type ApprovalDecision = 'approve' | 'reject';

export interface AgentStepTrace {
  id?: string;
  node?: string;
  step?: string;
  summary?: string;
  status?: string;
  timestamp?: string;
  metadata?: Record<string, unknown>;
}

export interface PendingApprovalSummary {
  id: string;
  runId: string;
  toolName: string;
  actionSummary: string;
  proposedPayload: Record<string, unknown>;
  status: AgentApprovalStatus;
  createdAt?: string;
}

export interface AgentRun {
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

export interface StartAgentRunRequest {
  prompt: string;
  threadId?: string;
  context?: Record<string, unknown>;
}

export interface ResolveApprovalRequest {
  decision: ApprovalDecision;
  note?: string;
  payloadOverride?: Record<string, unknown>;
}