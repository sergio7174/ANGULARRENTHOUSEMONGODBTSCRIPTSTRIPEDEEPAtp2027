import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { DashboardService } from './dashboard.service';
import { environment } from '../../shared/environment/environments';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DashboardService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('requests dashboard metrics from the configured backend', () => {
    service.getMetrics().subscribe();

    const request = httpTesting.expectOne(
      `${environment.endpoint}/api/metrics`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({ success: true, data: {} });
    httpTesting.verify();
  });
});
