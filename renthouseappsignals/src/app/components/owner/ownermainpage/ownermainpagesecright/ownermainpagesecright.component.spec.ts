// renthouseappsignals/src/app/components/owner/ownermainpage/ownermainpagesecright/ownermainpagesecright.component.spec.ts
import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { OwnermainpagesecrightComponent } from './ownermainpagesecright.component';
import { AuthService } from '../../../../services/auth/auth.service';
import { HouseService } from '../../../../services/house/house.service';
import { BookingService } from '../../../../services/booking/booking.service';
import {
  OwnerBooking,
  OwnerBookingsResponse,
} from '../../../../shared/interfaces/booking/booking';

function makeOwnerBooking(overrides: Record<string, unknown> = {}): OwnerBooking {
  return {
    _id: 'booking-1',
    houseCode: 'HS-101',
    city: 'Miami',
    state: 'FL',
    RentPrice: 1800,
    approvalStatus: 'notapplied',
    ownerChecked: false,
    maintenaceRequest: 'Leaky faucet',
    image: '',
    ...overrides,
  } as unknown as OwnerBooking;
}

function makeOwnerBookingsResponse(
  overrides: Partial<OwnerBookingsResponse> = {},
): OwnerBookingsResponse {
  return {
    message: 'Owner bookings loaded',
    total: 0,
    ownerbooking: [],
    ...overrides,
  } as OwnerBookingsResponse;
}

describe('OwnermainpagesecrightComponent UI & behavior', () => {
  let fixture: ComponentFixture<OwnermainpagesecrightComponent>;
  let component: OwnermainpagesecrightComponent;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;
  let houseServiceSpy: jasmine.SpyObj<HouseService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let userIdSignal: WritableSignal<string>;
  let userRoleSignal: WritableSignal<string>;

  beforeEach(async () => {
    userIdSignal = signal('owner-123');
    userRoleSignal = signal('owner');

    bookingServiceSpy = jasmine.createSpyObj<BookingService>('BookingService', [
      'getRentedHousesByOwnerId',
      'ChangeHouseCheckedStatus',
      'getAllBookingsDocuments',
    ]);
    houseServiceSpy = jasmine.createSpyObj<HouseService>('HouseService', [
      'getAllHouses',
    ]);
    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getToken', 'isAuthenticated', 'setRole'],
      {
        userId: userIdSignal,
        userRole: userRoleSignal,
      },
    );

    bookingServiceSpy.getRentedHousesByOwnerId.and.returnValue(
      of(makeOwnerBookingsResponse()),
    );
    bookingServiceSpy.ChangeHouseCheckedStatus.and.returnValue(
      of({ updatedHousebookedownerChecked: [] }),
    );
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(of([]));
    houseServiceSpy.getAllHouses.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [OwnermainpagesecrightComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        provideToastr(),
        { provide: BookingService, useValue: bookingServiceSpy },
        { provide: AuthService, useValue: authServiceSpy },
      ],
    })
      .overrideComponent(OwnermainpagesecrightComponent, {
        set: {
          providers: [{ provide: HouseService, useValue: houseServiceSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(OwnermainpagesecrightComponent);
    component = fixture.componentInstance;
  });

  it('loads owner bookings on init and renders houseCode and location in the DOM', async () => {
    bookingServiceSpy.getRentedHousesByOwnerId.and.returnValue(
      of(
        makeOwnerBookingsResponse({
          total: 1,
          ownerbooking: [
            makeOwnerBooking({
              _id: 'b-101',
              houseCode: 'HS-101',
              city: 'Orlando',
              state: 'FL',
              RentPrice: 2100,
            }),
          ],
        }),
      ),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.ownerId).toBe('owner-123');
    expect(bookingServiceSpy.getRentedHousesByOwnerId).toHaveBeenCalledWith(
      'owner-123',
    );

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('House Code: HS-101');
    expect(text).toContain('Orlando, FL');
  });

  it('filters rendered owner bookings by city search input', async () => {
    bookingServiceSpy.getRentedHousesByOwnerId.and.returnValue(
      of(
        makeOwnerBookingsResponse({
          total: 2,
          ownerbooking: [
            makeOwnerBooking({
              _id: 'b-1',
              houseCode: 'HS-101',
              city: 'Miami',
              state: 'FL',
              RentPrice: 1500,
            }),
            makeOwnerBooking({
              _id: 'b-2',
              houseCode: 'HS-202',
              city: 'Austin',
              state: 'TX',
              RentPrice: 1900,
            }),
          ],
        }),
      ),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const searchInput = fixture.nativeElement.querySelector(
      '.search-input',
    ) as HTMLInputElement;
    expect(searchInput).not.toBeNull();

    searchInput.value = 'Austin';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('House Code: HS-202');
    expect(text).not.toContain('House Code: HS-101');
  });

  it('calls ChangeHouseCheckedStatus when clicking Change Status button', async () => {
    bookingServiceSpy.getRentedHousesByOwnerId.and.returnValue(
      of(
        makeOwnerBookingsResponse({
          total: 1,
          ownerbooking: [
            makeOwnerBooking({
              _id: 'house-doc-9',
              houseCode: 'HS-303',
              RentPrice: 2400,
              approvalStatus: 'notapplied',
            }),
          ],
        }),
      ),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const statusBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((btn) => /Change Status/i.test(btn.textContent ?? ''));

    expect(statusBtn).toBeDefined();
    statusBtn?.click();
    fixture.detectChanges();

    expect(bookingServiceSpy.ChangeHouseCheckedStatus).toHaveBeenCalledWith({
      houseId: 'house-doc-9',
      OwnerChecked: true,
      approvalStatus: 'approved',
      RentPrice: 2400,
    });
  });

  it('resets list and shows empty state when getRentedHousesByOwnerId fails', async () => {
    bookingServiceSpy.getRentedHousesByOwnerId.and.returnValue(
      throwError(() => new Error('Network error')),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.bookedtruehouses).toEqual([]);
    expect(component.totalItems).toBe(0);
    expect(component.isEmptyState).toBeFalse();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'No active rental contracts signed under your account parameters yet.',
    );
  });
});
// npx ng test --include="**/*ownermainpagesecright*.spec.ts" --no-watch --browsers=ChromeHeadless