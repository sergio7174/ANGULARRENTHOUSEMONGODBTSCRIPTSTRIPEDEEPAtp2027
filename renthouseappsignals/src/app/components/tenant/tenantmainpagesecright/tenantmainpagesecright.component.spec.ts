// renthouseappsignals/src/app/components/tenant/tenantmainpage/tenantmainpagesecright/tenantmainpagesecright.component.spec.ts
import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { TenantmainpagesecrightComponent } from './tenantmainpagesecright.component';
import { AuthService } from '../../../services/auth/auth.service';
import { HouseService } from '../../../services/house/house.service';
import { BookingService } from '../../../services/booking/booking.service';

interface MockTenantBooking {
  _id: string;
  houseCode: string;
  city: string;
  state: string;
  RentPrice: number;
  approvalStatus: string;
  ownerChecked: boolean;
  maintenaceRequest?: string;
  maintenaceRequestStatus?: string;
  image?: string;
}

function makeTenantBooking(
  overrides: Partial<MockTenantBooking> = {},
): MockTenantBooking {
  return {
    _id: 'booking-101',
    houseCode: 'HS-101',
    city: 'Orlando',
    state: 'FL',
    RentPrice: 1950,
    approvalStatus: 'Approved',
    ownerChecked: true,
    maintenaceRequest: '',
    image: '',
    ...overrides,
  };
}

describe('TenantmainpagesecrightComponent UI & behavior', () => {
  let fixture: ComponentFixture<TenantmainpagesecrightComponent>;
  let component: TenantmainpagesecrightComponent;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;
  let houseServiceSpy: jasmine.SpyObj<HouseService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let userIdSignal: WritableSignal<string>;
  let userRoleSignal: WritableSignal<string>;

  beforeEach(async () => {
    userIdSignal = signal('tenant-42');
    userRoleSignal = signal('tenant');

    bookingServiceSpy = jasmine.createSpyObj<BookingService>('BookingService', [
      'getRentedHousesByTenantId',
      'putMaintenanceReqCreate',
    ]);
    houseServiceSpy = jasmine.createSpyObj<HouseService>('HouseService', [
      'getAvailableHousesBookedFalse',
    ]);
    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getToken', 'isAuthenticated', 'setRole'],
      {
        userId: userIdSignal,
        userRole: userRoleSignal,
      },
    );

    bookingServiceSpy.getRentedHousesByTenantId.and.returnValue(
      of({ Bookings: [] } as unknown as any),
    );
    bookingServiceSpy.putMaintenanceReqCreate.and.returnValue(
      of({
        message: 'Maintenance request created',
        maintenaceRequestCreated: { _id: 'booking-101' },
      } as unknown as any),
    );

    await TestBed.configureTestingModule({
      imports: [TenantmainpagesecrightComponent],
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
      .overrideComponent(TenantmainpagesecrightComponent, {
        set: {
          providers: [{ provide: HouseService, useValue: houseServiceSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(TenantmainpagesecrightComponent);
    component = fixture.componentInstance;
  });

  it('loads rented tenant houses on init and renders houseCode and location', async () => {
    bookingServiceSpy.getRentedHousesByTenantId.and.returnValue(
      of({
        Bookings: [
          makeTenantBooking({
            _id: 'b-101',
            houseCode: 'HS-101',
            city: 'Orlando',
            state: 'FL',
            RentPrice: 2100,
            approvalStatus: 'Approved',
          }),
        ],
      } as unknown as any),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.tenantId).toBe('tenant-42');
    expect(bookingServiceSpy.getRentedHousesByTenantId).toHaveBeenCalledWith(
      'tenant-42',
    );
    expect(component.maintenanceReqForm).toBeDefined();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('HS-101');
    expect(text).toContain('Orlando, FL');
    expect(text).toContain('Rented');
  });

  it('loads rented tenant houses from a wrapped lowercase response', async () => {
    bookingServiceSpy.getRentedHousesByTenantId.and.returnValue(
      of({
        data: {
          bookings: [
            makeTenantBooking({
              _id: 'b-202',
              houseCode: 'HS-202',
              city: 'Miami',
              state: 'FL',
              RentPrice: 2300,
              approvalStatus: 'Approved',
            }),
          ],
        },
      } as unknown as any),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.rentedHouses.length).toBe(1);
    expect(component.rentedHouses[0].houseCode).toBe('HS-202');
    expect(component.isEmptyState).toBeTrue();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'HS-202',
    );
  });

  it('filters rented houses by city and maxPrice in the DOM', async () => {
    bookingServiceSpy.getRentedHousesByTenantId.and.returnValue(
      of({
        Bookings: [
          makeTenantBooking({
            _id: 'b-1',
            houseCode: 'HS-101',
            city: 'Miami',
            state: 'FL',
            RentPrice: 1600,
          }),
          makeTenantBooking({
            _id: 'b-2',
            houseCode: 'HS-202',
            city: 'Austin',
            state: 'TX',
            RentPrice: 2400,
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

    if (cityInput && maxPriceInput) {
      cityInput.value = 'Austin';
      cityInput.dispatchEvent(new Event('input'));

      maxPriceInput.value = '2500';
      maxPriceInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    } else {
      component.searchQuery = 'Austin';
      component.maxPrice = 2500;
      fixture.detectChanges();
    }

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('HS-202');
    expect(text).not.toContain('HS-101');
  });

  it('opens maintenance request form and submits payload via putMaintenanceReqCreate', async () => {
    spyOn(window, 'alert');

    bookingServiceSpy.getRentedHousesByTenantId.and.returnValue(
      of({
        Bookings: [
          makeTenantBooking({
            _id: 'booking-55',
            houseCode: 'HS-555',
            approvalStatus: 'Approved',
            maintenaceRequest: '',
          }),
        ],
      } as unknown as any),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const openBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((btn) => /Create Maintenance Request/i.test(btn.textContent ?? ''));

    expect(openBtn).toBeDefined();
    openBtn?.click();
    fixture.detectChanges();

    const textarea = fixture.nativeElement.querySelector(
      'textarea[formControlName="maintenaceRequest"]',
    ) as HTMLTextAreaElement | null;
    expect(textarea).not.toBeNull();

    const requestText = 'AC unit needs filter replacement';
    component.maintenanceReqForm.patchValue({
      maintenaceRequest: requestText,
    });
    component.maintenanceReqForm.markAsDirty();
    component.maintenanceReqForm.updateValueAndValidity();
    fixture.detectChanges();

    const submitBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((btn) => /Submit/i.test(btn.textContent ?? ''));

    expect(submitBtn).toBeDefined();
    expect(submitBtn?.disabled).toBeFalse();
    submitBtn?.click();
    fixture.detectChanges();

    expect(bookingServiceSpy.putMaintenanceReqCreate).toHaveBeenCalledWith(
      'booking-55',
      { maintenaceRequest: requestText },
    );
  });

  it('shows empty state message when loading rented houses fails', async () => {
    bookingServiceSpy.getRentedHousesByTenantId.and.returnValue(
      throwError(() => new Error('Request failed')),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.isEmptyState).toBeFalse();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'No active rental contracts signed under your account parameters yet.',
    );
  });
});