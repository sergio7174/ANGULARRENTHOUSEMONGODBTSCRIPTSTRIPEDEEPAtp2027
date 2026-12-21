// renthouseappsignals/src/app/components/tenant/tenantmainpage/tenantmainpagesecleft/tenantmainpagesecleft.component.spec.ts
import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { TenantmainpagesecleftComponent } from './tenantmainpagesecleft.component';
import { AuthService } from '../../../services/auth/auth.service';
import { HouseService } from '../../../services/house/house.service';
import { BookingService } from '../../../services/booking/booking.service';

interface MockAvailableHouse {
  _id: string;
  ownerId: string;
  ownerfullname: string;
  owneremail: string;
  houseCode: string;
  state: string;
  city: string;
  street: string;
  image: string | null;
  RentPrice: number;
  totalRooms: number;
}

function makeHouse(
  overrides: Partial<MockAvailableHouse> = {},
): MockAvailableHouse {
  return {
    _id: 'house-101',
    ownerId: 'owner-9',
    ownerfullname: 'Jane Owner',
    owneremail: 'owner@example.com',
    houseCode: 'HS-101',
    state: 'FL',
    city: 'Orlando',
    street: '123 Palm Ave',
    image: '',
    RentPrice: 1800,
    totalRooms: 3,
    ...overrides,
  };
}

describe('TenantmainpagesecleftComponent UI & behavior', () => {
  let fixture: ComponentFixture<TenantmainpagesecleftComponent>;
  let component: TenantmainpagesecleftComponent;
  let houseServiceSpy: jasmine.SpyObj<HouseService>;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let userIdSignal: WritableSignal<string>;
  let userNameSignal: WritableSignal<string>;
  let userEmailSignal: WritableSignal<string>;

  beforeEach(async () => {
    userIdSignal = signal('tenant-42');
    userNameSignal = signal('Alex Tenant');
    userEmailSignal = signal('tenant@example.com');

    houseServiceSpy = jasmine.createSpyObj<HouseService>('HouseService', [
      'getAvailableHousesBookedFalse',
      'edithouseupdatebooked',
    ]);
    bookingServiceSpy = jasmine.createSpyObj<BookingService>('BookingService', [
      'createBooking',
    ]);
    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getToken', 'isAuthenticated', 'setRole'],
      {
        userId: userIdSignal,
        userName: userNameSignal,
        userEmail: userEmailSignal,
      },
    );

    houseServiceSpy.getAvailableHousesBookedFalse.and.returnValue(
      of({ houses: [] } as unknown as any),
    );
    houseServiceSpy.edithouseupdatebooked.and.returnValue(
      of({
        message: 'House updated',
        updatedHouse: { _id: 'house-101', booked: true },
      } as unknown as any),
    );
    bookingServiceSpy.createBooking.and.returnValue(of({ success: true }));

    await TestBed.configureTestingModule({
      imports: [TenantmainpagesecleftComponent],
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
      .overrideComponent(TenantmainpagesecleftComponent, {
        set: {
          providers: [{ provide: HouseService, useValue: houseServiceSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(TenantmainpagesecleftComponent);
    component = fixture.componentInstance;
  });

  it('loads available unbooked houses on init and renders houseCode and details', async () => {
    houseServiceSpy.getAvailableHousesBookedFalse.and.returnValue(
      of({
        houses: [
          makeHouse({
            _id: 'h-101',
            houseCode: 'HS-101',
            city: 'Orlando',
            state: 'FL',
            RentPrice: 2200,
            totalRooms: 3,
          }),
        ],
      } as unknown as any),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.tenantId).toBe('tenant-42');
    expect(component.tenantName).toBe('Alex Tenant');
    expect(component.tenantEmail).toBe('tenant@example.com');
    expect(houseServiceSpy.getAvailableHousesBookedFalse).toHaveBeenCalledTimes(
      1,
    );

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('HS-101');
    expect(text).toContain('Orlando, FL');
    expect(text).toContain('3');
  });

  it('filters available houses by city, maxPrice, and minRooms in the DOM', async () => {
    houseServiceSpy.getAvailableHousesBookedFalse.and.returnValue(
      of({
        houses: [
          makeHouse({
            _id: 'h-1',
            houseCode: 'HS-101',
            city: 'Miami',
            state: 'FL',
            RentPrice: 1500,
            totalRooms: 2,
          }),
          makeHouse({
            _id: 'h-2',
            houseCode: 'HS-202',
            city: 'Austin',
            state: 'TX',
            RentPrice: 2500,
            totalRooms: 4,
          }),
        ],
      } as unknown as any),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const inputs = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('input'),
    );
    const cityInput = inputs.find((el) => el.placeholder === 'City...');
    const maxPriceInput = inputs.find((el) => el.placeholder === 'Max Price');
    const minRoomsInput = inputs.find((el) => el.placeholder === 'Min Rooms');

    if (cityInput && maxPriceInput && minRoomsInput) {
      cityInput.value = 'Austin';
      cityInput.dispatchEvent(new Event('input'));

      maxPriceInput.value = '2600';
      maxPriceInput.dispatchEvent(new Event('input'));

      minRoomsInput.value = '4';
      minRoomsInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    } else {
      component.searchQuery = 'Austin';
      component.maxPrice = 2600;
      component.minRooms = 4;
      fixture.detectChanges();
    }

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('HS-202');
    expect(text).not.toContain('HS-101');
  });

  it('creates booking with houseCode and marks house booked when clicking Rent House', async () => {
    houseServiceSpy.getAvailableHousesBookedFalse.and.returnValue(
      of({
        houses: [
          makeHouse({
            _id: 'h-77',
            ownerId: 'owner-77',
            ownerfullname: 'Owner Seven',
            owneremail: 'owner77@example.com',
            houseCode: 'HS-777',
            state: 'FL',
            city: 'Naples',
            street: '77 Gulf Blvd',
            image: 'houses/h77.png',
            RentPrice: 2700,
            totalRooms: 3,
          }),
        ],
      } as unknown as any),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const rentLink = fixture.nativeElement.querySelector(
      '.lnk-edit',
    ) as HTMLElement | null;
    expect(rentLink).not.toBeNull();
    rentLink?.click();
    fixture.detectChanges();

    expect(bookingServiceSpy.createBooking).toHaveBeenCalledWith(
      jasmine.objectContaining({
        houseId: 'h-77',
        tenantId: 'tenant-42',
        tenantfullname: 'Alex Tenant',
        tenantemail: 'tenant@example.com',
        ownerId: 'owner-77',
        houseCode: 'HS-777',
        city: 'Naples',
        RentPrice: 2700,
      }),
    );

    const bookingPayload = bookingServiceSpy.createBooking.calls.mostRecent()
      .args[0] as Record<string, unknown>;
    expect('guests' in bookingPayload).toBeFalse();

    expect(houseServiceSpy.edithouseupdatebooked).toHaveBeenCalledWith(
      { booked: true },
      'h-77',
    );
  });

  it('shows empty state message when loading catalog fails', async () => {
    houseServiceSpy.getAvailableHousesBookedFalse.and.returnValue(
      throwError(() => new Error('Backend unavailable')),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.isEmptyState).toBeFalse();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'No active Available Houses under your account parameters yet.',
    );
  });
});

// npx ng test --include="**/*tenantmainpagesecleft*.spec.ts" --no-watch --browsers=ChromeHeadless
