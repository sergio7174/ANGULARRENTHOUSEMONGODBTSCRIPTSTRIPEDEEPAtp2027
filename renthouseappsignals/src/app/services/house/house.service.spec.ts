import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { HouseService } from './house.service';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../shared/environment/environments';

describe('HouseService', () => {
  let service: HouseService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: {} },
      ],
    });
    service = TestBed.inject(HouseService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('sends the booked value as JSON', () => {
    service.edithouseupdatebooked({ booked: true }, 'house-101').subscribe();

    const request = httpTesting.expectOne(
      `${environment.endpoint}/api/house/update-housebooked/house-101`,
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ booked: true });
    request.flush({});
  });

  afterEach(() => {
    httpTesting?.verify();
  });
});
