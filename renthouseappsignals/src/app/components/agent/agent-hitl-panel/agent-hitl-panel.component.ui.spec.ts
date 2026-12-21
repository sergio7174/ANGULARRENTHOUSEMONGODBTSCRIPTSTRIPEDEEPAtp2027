// renthouseappsignals/src/app/components/agent/agent-hitl-panel/agent-hitl-panel.component.ui.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import {
  AgentApiService,
  AgentRunResponse,
  PendingApprovalSummary,
} from '../../../services/agent/agent-api.service';
import { AgentHitlPanelComponent } from './agent-hitl-panel.component';

function makeRun(overrides: Partial<AgentRunResponse> = {}): AgentRunResponse {
  return {
    id: 'run-101',
    threadId: 'thread-101',
    userId: 'user-1',
    status: 'awaiting_approval',
    prompt: 'Book house with code HS-101 from 2027-01-10 to 2027-01-15.',
    steps: [],
    pendingApproval: null,
    output: { houseCode: 'HS-101' },
    error: null,
    ...overrides,
  };
}

function makeApproval(
  overrides: Record<string, unknown> = {},
): PendingApprovalSummary {
  return {
    id: 'appr-101',
    runId: 'run-101',
    toolName: 'create_booking',
    actionSummary: 'Create booking for house HS-101',
    status: 'pending',
    proposedPayload: {
      houseCode: 'HS-101',
      checkIn: '2027-01-10',
      checkOut: '2027-01-15',
    },
    ...overrides,
  } as unknown as PendingApprovalSummary;
}

describe('AgentHitlPanelComponent UI & DOM rendering', () => {
  let fixture: ComponentFixture<AgentHitlPanelComponent>;
  let component: AgentHitlPanelComponent;
  let agentApiSpy: jasmine.SpyObj<AgentApiService>;

  function getButtonByText(textPattern: RegExp): HTMLButtonElement | undefined {
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    );
    return buttons.find((btn) => textPattern.test((btn.textContent ?? '').trim()));
  }

  beforeEach(async () => {
    agentApiSpy = jasmine.createSpyObj<AgentApiService>('AgentApiService', [
      'getPendingApprovals',
      'getRecentRuns',
      'getRunById',
      'startRun',
      'decideApproval',
    ]);

    agentApiSpy.getPendingApprovals.and.returnValue(of([]));
    agentApiSpy.getRecentRuns.and.returnValue(of([]));
    agentApiSpy.getRunById.and.returnValue(of(makeRun()));
    agentApiSpy.startRun.and.returnValue(
      of(makeRun({ status: 'awaiting_approval' })),
    );
    agentApiSpy.decideApproval.and.returnValue(
      of(makeRun({ status: 'completed' })),
    );

    await TestBed.configureTestingModule({
      imports: [AgentHitlPanelComponent],
      providers: [{ provide: AgentApiService, useValue: agentApiSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(AgentHitlPanelComponent);
    component = fixture.componentInstance;
  });

  it('disables Start Agent Run when houseCode is empty and submits once entered', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const submitBtn = getButtonByText(/Start Agent Run/i);
    expect(submitBtn).toBeDefined();
    expect(submitBtn?.disabled).toBeTrue();

    const houseInput = fixture.nativeElement.querySelector(
      '#houseCode',
    ) as HTMLInputElement;
    expect(houseInput).not.toBeNull();

    houseInput.value = 'HS-101';
    houseInput.dispatchEvent(new Event('input'));
    houseInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.houseCode).toBe('HS-101');
    expect(submitBtn?.disabled).toBeFalse();

    submitBtn?.click();
    fixture.detectChanges();

    expect(agentApiSpy.startRun).toHaveBeenCalledWith(
      jasmine.objectContaining({
        context: jasmine.objectContaining({
          role: 'tenant',
          houseCode: 'HS-101',
        }),
      }),
    );
  });

  it('renders pending approval queue, reviews item, and submits Approve & Resume with note', async () => {
    const approval = makeApproval({
      id: 'appr-ui-1',
      runId: 'run-101',
      toolName: 'create_booking',
      actionSummary: 'Create booking for house HS-101',
      status: 'pending',
    });
    agentApiSpy.getPendingApprovals.and.returnValue(of([approval]));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.textContent).toContain('Pending Approvals (1)');
    expect(hostEl.textContent).toContain('create_booking');
    expect(hostEl.textContent).toContain('Create booking for house HS-101');

    const reviewBtn = getButtonByText(/^Review$/i);
    expect(reviewBtn).toBeDefined();
    reviewBtn?.click();
    fixture.detectChanges();

    expect(getButtonByText(/^Reviewing$/i)).toBeDefined();
    expect(
      hostEl.querySelector('[aria-label="Human Approval Required"]'),
    ).not.toBeNull();
    expect(hostEl.textContent).toContain('HS-101');

    const noteInput = hostEl.querySelector(
      '#decisionNote',
    ) as HTMLInputElement;
    noteInput.value = 'Verified houseCode and dates';
    noteInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const approveBtn = getButtonByText(/Approve & Resume/i);
    expect(approveBtn).toBeDefined();
    approveBtn?.click();
    fixture.detectChanges();

    expect(agentApiSpy.decideApproval).toHaveBeenCalledWith(
      'appr-ui-1',
      'approve',
      'Verified houseCode and dates',
    );
  });

  it('filters recent runs in the DOM and keeps owner mode free of approval mutations', async () => {
    fixture.componentRef.setInput('role', 'owner');
    agentApiSpy.getPendingApprovals.and.returnValue(of([]));
    agentApiSpy.getRecentRuns.and.returnValue(
      of([
        makeRun({
          id: 'r-comp',
          status: 'completed',
          prompt:
            'Check availability and pending bookings for house with code OWN-505 from 2027-01-10 to 2027-01-15.',
        }),
        makeRun({
          id: 'r-fail',
          status: 'failed',
          prompt: 'Check availability for house OWN-999.',
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.textContent).toContain('Recent Runs (2 / 2)');
    expect(hostEl.textContent).toContain('OWN-505');
    expect(
      hostEl.querySelector('[aria-label="Human Approval Required"]'),
    ).toBeNull();

    const failedFilterBtn = getButtonByText(/^failed$/i);
    failedFilterBtn?.click();
    fixture.detectChanges();

    expect(hostEl.textContent).toContain('Recent Runs (1 / 2)');
    expect(hostEl.textContent).toContain('OWN-999');
    expect(hostEl.textContent).not.toContain('OWN-505');
    expect(agentApiSpy.decideApproval).not.toHaveBeenCalled();
  });
});
// npx ng test --include="**/*agent-hitl-panel*.spec.ts" --no-watch --browsers=ChromeHeadless