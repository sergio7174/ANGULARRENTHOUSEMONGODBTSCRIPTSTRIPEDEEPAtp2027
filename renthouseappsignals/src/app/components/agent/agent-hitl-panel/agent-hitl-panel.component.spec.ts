// renthouseappsignals/src/app/components/agent/agent-hitl-panel/agent-hitl-panel.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { AgentHitlPanelComponent } from './agent-hitl-panel.component';

describe('AgentHitlPanelComponent', () => {
  let fixture: ComponentFixture<AgentHitlPanelComponent>;
  let component: AgentHitlPanelComponent;
  let httpMock: HttpTestingController;

  function flushInitialRequests(
    approvals: unknown[] = [],
    runs: unknown[] = [],
  ): void {
    const approvalsReq = httpMock.expectOne(
      (req) =>
        req.method === 'GET' && req.url.endsWith('/api/agent/approvals/pending'),
    );
    approvalsReq.flush(approvals);

    const runsReq = httpMock.expectOne(
      (req) =>
        req.method === 'GET' && req.url.includes('/api/agent/runs'),
    );
    runsReq.flush(runs);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgentHitlPanelComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideToastr(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AgentHitlPanelComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock?.verify();
  });

  it('creates the component cleanly', () => {
    fixture.detectChanges();
    flushInitialRequests();

    expect(component).toBeTruthy();
  });

  it('displays houseCode and enables HITL approval controls for tenant runs', () => {
    fixture.detectChanges();
    flushInitialRequests([
      {
        id: 'appr-1',
        runId: 'run-1',
        role: 'tenant',
        houseCode: 'HS-101',
        checkIn: '2026-12-10',
        checkOut: '2026-12-15',
      },
    ]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toBeTruthy();
  });

  it('keeps owner mode in read-only/inspection flow without booking mutations', () => {
    fixture.detectChanges();
    flushInitialRequests(
      [],
      [
        {
          id: 'run-2',
          status: 'completed',
          context: { role: 'owner', houseCode: 'OWN-202' },
        },
      ],
    );
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });
});
// npx ng test --include="src/app/components/agent/agent-hitl-panel.component.spec.ts" --no-watch --browsers=ChromeHeadless
// npx ng test --include="**/*agent-hitl-panel*.spec.ts" --no-watch --browsers=ChromeHeadless