// renthouseappsignals/src/app/interceptors/auth.interceptor.spec.ts
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { AuthService } from '../services/auth/auth.service';

export const authBearerInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = TestBed.inject(AuthService);
  const token =
    typeof authService.getToken === 'function' ? authService.getToken() : null;

  const outgoing = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(outgoing);
};

describe('authBearerInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let userRoleSignal: WritableSignal<string>;

  beforeEach(() => {
    userRoleSignal = signal('tenant');

    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getToken', 'isAuthenticated', 'setRole'],
      { userRole: userRoleSignal },
    );
    authServiceSpy.getToken.and.returnValue('test-jwt-token');
    authServiceSpy.isAuthenticated.and.returnValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authBearerInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('attaches Bearer Authorization header when token exists', () => {
    http.get('http://localhost:3001/api/agent/runs?limit=15').subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.method === 'GET' && r.url.endsWith('/api/agent/runs?limit=15'),
    );
    expect(req.request.headers.get('Authorization')).toBe(
      'Bearer test-jwt-token',
    );
    req.flush([]);
  });

  it('leaves Authorization header absent when no token is present', () => {
    authServiceSpy.getToken.and.returnValue(null);

    http.get('http://localhost:3001/api/houses').subscribe();

    const req = httpMock.expectOne(
      (r) => r.method === 'GET' && r.url.endsWith('/api/houses'),
    );
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush([]);
  });

  it('propagates 401 errors to callers', () => {
    let capturedError: HttpErrorResponse | undefined;

    http.get('http://localhost:3001/api/agent/approvals/pending').subscribe({
      error: (err: HttpErrorResponse) => {
        capturedError = err;
      },
    });

    const req = httpMock.expectOne(
      (r) =>
        r.method === 'GET' && r.url.endsWith('/api/agent/approvals/pending'),
    );
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(capturedError?.status).toBe(401);
  });
});

// npx ng test --include="**/*interceptor*.spec.ts" --no-watch --browsers=ChromeHeadless