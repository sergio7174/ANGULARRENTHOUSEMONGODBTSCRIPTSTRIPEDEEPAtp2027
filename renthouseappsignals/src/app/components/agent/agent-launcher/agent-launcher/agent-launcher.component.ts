// renthouseappsignals/src/app/components/agent/agent-launcher/agent-launcher.component.ts
import {
  Component,
  HostListener,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { AgentApiService } from '../../../../services/agent/agent-api.service';
import {
  AgentHitlPanelComponent,
  AgentPanelRole,
} from '../../agent-hitl-panel/agent-hitl-panel.component';

@Component({
  selector: 'app-agent-launcher',
  standalone: true,
  imports: [AgentHitlPanelComponent],
  templateUrl: './agent-launcher.component.html',
  styleUrl: './agent-launcher.component.css',
})
export class AgentLauncherComponent implements OnInit {
  private readonly agentApi = inject(AgentApiService);

  readonly role = input<AgentPanelRole>('tenant');
  readonly label = input('AI Assistant');
  readonly title = input('HouseRenting AI Assistant');
  readonly subtitle = input('Run tasks, review agent traces, and approve actions');

  readonly isOpen = signal(false);
  readonly pendingCount = signal(0);

  ngOnInit(): void {
    this.refreshPendingCount();
  }

  toggle(): void {
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (!next) {
      this.refreshPendingCount();
    }
  }

  close(): void {
    this.isOpen.set(false);
    this.refreshPendingCount();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.close();
    }
  }

  private refreshPendingCount(): void {
    this.agentApi.getPendingApprovals().subscribe({
      next: (items) => this.pendingCount.set(items.length),
      error: () => this.pendingCount.set(0),
    });
  }
}