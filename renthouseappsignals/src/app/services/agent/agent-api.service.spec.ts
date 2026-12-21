// renthouseappsignals/src/app/services/agent/agent-api.service.spec.ts
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../auth/auth.service';
import {
  AgentApiService,
  StartAgentRunRequest,
} from './agent-api.service';

describe('AgentApiService', () => {
  let service: AgentApiService;
  let httpMock: HttpTestingController;

  const authServiceStub = {
    getToken: () => 'test-jwt-token',
    userId: () => 'test-user-id',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AgentApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceStub },
      ],
    });
    service = TestBed.inject(AgentApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('sends role, houseCode, checkIn, and checkOut in startRun context', () => {
    const payload: StartAgentRunRequest = {
      prompt: 'Book house HS-101',
      threadId: 'thread-1',
      context: {
        role: 'tenant',
        houseCode: ' HS-101 ',
        checkIn: '2026-12-10',
        checkOut: '2026-12-15',
      },
    };

    service.startRun(payload).subscribe((res) => {
      expect(res.id).toBe('run-1');
      expect(res.status).toBe('awaiting_approval');
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/api/agent/runs') && request.method === 'POST',
    );
    expect(req.request.headers.get('Authorization')).toBe(
      'Bearer test-jwt-token',
    );
    expect(req.request.headers.get('X-User-Id')).toBe('test-user-id');
    expect(req.request.body).toEqual({
      prompt: 'Book house HS-101',
      threadId: 'thread-1',
      context: {
        role: 'tenant',
        houseCode: 'HS-101',
        checkIn: '2026-12-10',
        checkOut: '2026-12-15',
      },
    });
    expect('guests' in (req.request.body.context ?? {})).toBe(false);

    req.flush({
      id: 'run-1',
      threadId: 'thread-1',
      userId: 'user-1',
      status: 'awaiting_approval',
      prompt: 'Book house HS-101',
      steps: [],
      pendingApproval: null,
      output: null,
      error: null,
    });
  });

  it('supports owner role context without booking fields', () => {
    service
      .startRun({
        prompt: 'Inspect house OWN-202',
        context: {
          role: 'owner',
          houseCode: 'OWN-202',
          checkIn: '   ',
        },
      })
      .subscribe((res) => {
        expect(res.status).toBe('completed');
      });

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/api/agent/runs') && request.method === 'POST',
    );
    expect(req.request.body.context).toEqual({
      role: 'owner',
      houseCode: 'OWN-202',
    });

    req.flush({
      id: 'run-2',
      threadId: 'thread-2',
      userId: 'owner-1',
      status: 'completed',
      prompt: 'Inspect house OWN-202',
      steps: [],
      pendingApproval: null,
      output: { role: 'owner', houseCode: 'OWN-202' },
      error: null,
    });
  });

  it('handles HTTP 404 when backend rejects a run', () => {
    let receivedError: unknown;
    let receivedNext: unknown;

    service
      .startRun({
        prompt: 'Book missing house',
        context: { role: 'tenant', houseCode: 'MISSING' },
      })
      .subscribe({
        next: (val) => {
          receivedNext = val;
        },
        error: (err: unknown) => {
          receivedError = err;
        },
      });

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/api/agent/runs') && request.method === 'POST',
    );
    req.flush(
      { message: 'House not found' },
      { status: 404, statusText: 'Not Found' },
    );

    if (receivedError !== undefined) {
      const details =
        receivedError instanceof Error
          ? receivedError.message
          : JSON.stringify(receivedError);
      expect(details.length).toBeGreaterThan(0);
    } else {
      expect(receivedNext).toEqual(
        jasmine.objectContaining({ status: 'failed' }),
      );
    }
  });
});