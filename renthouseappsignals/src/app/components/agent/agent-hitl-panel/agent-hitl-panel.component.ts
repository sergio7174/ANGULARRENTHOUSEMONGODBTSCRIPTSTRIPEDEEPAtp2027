// renthouseappsignals/src/app/components/agent/agent-hitl-panel/agent-hitl-panel.component.ts
import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  AgentApiService,
  AgentRunResponse,
  PendingApprovalSummary,
} from '../../../services/agent/agent-api.service';

export type AgentPanelRole = 'tenant' | 'owner';

export type RunStatusFilter =
  | 'all'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'rejected';

@Component({
  selector: 'app-agent-hitl-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './agent-hitl-panel.component.html',
  styleUrl: './agent-hitl-panel.component.css',
})
export class AgentHitlPanelComponent implements OnInit {
  private readonly agentApi = inject(AgentApiService);

  readonly role = input<AgentPanelRole>('tenant');

  houseCode = '';
  checkIn = '2027-01-10';
  checkOut = '2027-01-15';
  prompt = this.buildDefaultPrompt('tenant');
  decisionNote = '';
  private promptManuallyEdited = false;

  readonly runStatusFilters: readonly RunStatusFilter[] = [
    'all',
    'awaiting_approval',
    'completed',
    'failed',
    'rejected',
  ];

  readonly run = signal<AgentRunResponse | null>(null);
  readonly pendingQueue = signal<PendingApprovalSummary[]>([]);
  readonly selectedApproval = signal<PendingApprovalSummary | null>(null);
  readonly recentRuns = signal<AgentRunResponse[]>([]);
  readonly runStatusFilter = signal<RunStatusFilter>('all');
  readonly loadingPending = signal(false);
  readonly loadingRuns = signal(false);
  readonly loadingRun = signal(false);
  readonly submitting = signal(false);
  readonly deciding = signal(false);
  readonly error = signal<string | null>(null);

  readonly activeApproval = computed<PendingApprovalSummary | null>(() => {
    const chosen = this.selectedApproval();
    if (chosen && chosen.status === 'pending') {
      return chosen;
    }

    const current = this.run();
    if (
      current?.status === 'awaiting_approval' &&
      current.pendingApproval?.status === 'pending'
    ) {
      return current.pendingApproval;
    }

    return null;
  });

  readonly filteredRecentRuns = computed<AgentRunResponse[]>(() => {
    const filter = this.runStatusFilter();
    const runs = this.recentRuns();
    if (filter === 'all') {
      return runs;
    }
    return runs.filter((item) => item.status === filter);
  });

  constructor() {
    effect(() => {
      const currentRole = this.role();
      if (!this.promptManuallyEdited || !this.prompt.trim()) {
        this.prompt = this.buildDefaultPrompt(currentRole);
        this.promptManuallyEdited = false;
      }
    });
  }

  ngOnInit(): void {
    this.loadPendingApprovals();
    this.loadRecentRuns();
  }

  onPromptInput(): void {
    this.promptManuallyEdited = true;
  }

  onBookingContextChange(): void {
    if (!this.promptManuallyEdited || !this.prompt.trim()) {
      this.prompt = this.buildDefaultPrompt(this.role());
      this.promptManuallyEdited = false;
    }
  }

  resetPromptFromFields(): void {
    this.promptManuallyEdited = false;
    this.prompt = this.buildDefaultPrompt(this.role());
  }

  loadPendingApprovals(): void {
    if (this.loadingPending()) {
      return;
    }

    this.loadingPending.set(true);
    this.agentApi
      .getPendingApprovals()
      .pipe(finalize(() => this.loadingPending.set(false)))
      .subscribe({
        next: (items) => {
          this.pendingQueue.set(items);
          const chosen = this.selectedApproval();
          if (chosen && !items.some((item) => item.id === chosen.id)) {
            this.selectedApproval.set(null);
          }
        },
        error: (err: unknown) =>
          this.error.set(
            this.extractErrorMessage(err, 'Failed to load pending approvals'),
          ),
      });
  }

  loadRecentRuns(): void {
    if (this.loadingRuns()) {
      return;
    }

    this.loadingRuns.set(true);
    this.agentApi
      .getRecentRuns(15)
      .pipe(finalize(() => this.loadingRuns.set(false)))
      .subscribe({
        next: (runs: AgentRunResponse[]) => {
          this.recentRuns.set(runs);
        },
        error: (err: unknown) =>
          this.error.set(
            this.extractErrorMessage(err, 'Failed to load recent agent runs'),
          ),
      });
  }

  setRunStatusFilter(filter: RunStatusFilter): void {
    this.runStatusFilter.set(filter);
  }

  formatStatusLabel(status: RunStatusFilter): string {
    return status === 'all' ? 'All' : status.replace('_', ' ');
  }

  selectPendingApproval(item: PendingApprovalSummary): void {
    if (this.deciding()) {
      return;
    }

    this.selectedApproval.set(item);
    this.error.set(null);

    if (!item.runId) {
      return;
    }

    this.loadingRun.set(true);
    this.agentApi
      .getRunById(item.runId)
      .pipe(finalize(() => this.loadingRun.set(false)))
      .subscribe({
        next: (loadedRun) => {
          this.run.set(loadedRun);
        },
        error: (err: unknown) =>
          this.error.set(
            this.extractErrorMessage(
              err,
              'Failed to load run details for approval',
            ),
          ),
      });
  }

  selectRecentRun(item: AgentRunResponse): void {
    if (this.deciding()) {
      return;
    }

    this.selectedApproval.set(null);
    this.error.set(null);
    this.loadingRun.set(true);

    this.agentApi
      .getRunById(item.id)
      .pipe(finalize(() => this.loadingRun.set(false)))
      .subscribe({
        next: (loaded) => {
          this.run.set(loaded);
        },
        error: (err: unknown) =>
          this.error.set(
            this.extractErrorMessage(err, 'Failed to load selected run'),
          ),
      });
  }

  handleStartRun(): void {
    const cleanHouseCode = this.houseCode.trim();
    const currentRole = this.role();
    if (!this.promptManuallyEdited) {
      this.prompt = this.buildDefaultPrompt(currentRole);
    }

    const trimmedPrompt = this.prompt.trim();
    if (!trimmedPrompt || this.submitting() || this.deciding()) {
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    this.decisionNote = '';

    this.agentApi
      .startRun({
        prompt: trimmedPrompt,
        context: {
          role: currentRole,
          houseCode: cleanHouseCode,
          checkIn: this.checkIn,
          checkOut: this.checkOut,
        },
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (created) => {
          this.run.set(created);
          this.loadRecentRuns();
          if (created.status === 'awaiting_approval') {
            this.selectedApproval.set(null);
            this.loadPendingApprovals();
          }
        },
        error: (err: unknown) =>
          this.error.set(
            this.extractErrorMessage(err, 'Failed to start agent run'),
          ),
      });
  }

  handleDecision(decision: 'approve' | 'reject'): void {
    const approval = this.activeApproval();
    if (!approval || approval.status !== 'pending' || this.deciding()) {
      return;
    }

    this.deciding.set(true);
    this.error.set(null);

    const note = this.decisionNote.trim() || undefined;

    this.agentApi
      .decideApproval(approval.id, decision, note)
      .pipe(finalize(() => this.deciding.set(false)))
      .subscribe({
        next: (updated) => {
          this.run.set(updated);
          this.selectedApproval.set(null);
          this.decisionNote = '';
          this.loadPendingApprovals();
          this.loadRecentRuns();
        },
        error: (err: unknown) =>
          this.error.set(
            this.extractErrorMessage(err, 'Failed to submit approval decision'),
          ),
      });
  }

  formatOutput(output: Record<string, unknown> | string): string {
    return typeof output === 'string'
      ? output
      : JSON.stringify(output, null, 2);
  }

  private buildDefaultPrompt(currentRole: AgentPanelRole): string {
    const code = this.houseCode.trim() || 'selected house';
    if (currentRole === 'owner') {
      return `Check availability and pending bookings for house with code ${code} from ${this.checkIn} to ${this.checkOut}.`;
    }
    return `Book house with code ${code} from ${this.checkIn} to ${this.checkOut}.`;
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message.trim()) {
      return err.message;
    }
    if (err && typeof err === 'object') {
      const httpErr = err as {
        error?: { message?: string | string[] };
        message?: string;
      };
      const serverMsg = httpErr.error?.message;
      if (Array.isArray(serverMsg)) {
        return serverMsg.join(', ');
      }
      if (typeof serverMsg === 'string' && serverMsg.trim()) {
        return serverMsg;
      }
      if (typeof httpErr.message === 'string' && httpErr.message.trim()) {
        return httpErr.message;
      }
    }
    return fallback;
  }
}

export default AgentHitlPanelComponent;