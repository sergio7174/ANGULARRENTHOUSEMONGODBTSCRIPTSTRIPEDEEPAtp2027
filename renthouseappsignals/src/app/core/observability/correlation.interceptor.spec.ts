import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { correlationInterceptor } from './correlation.interceptor';

describe('correlationInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([correlationInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('does not add x-request-id to login requests', () => {
    http.post('http://localhost:3001/api/auth/login', {}).subscribe();

    const request = httpMock.expectOne(
      'http://localhost:3001/api/auth/login',
    ).request;

    expect(request.headers.has('x-request-id')).toBeFalse();
  });

  it('does not add x-request-id to GET requests', () => {
    http.get('http://localhost:3001/api/houses').subscribe();

    const request = httpMock.expectOne(
      'http://localhost:3001/api/houses',
    ).request;

    expect(request.headers.has('x-request-id')).toBeFalse();
  });
});
