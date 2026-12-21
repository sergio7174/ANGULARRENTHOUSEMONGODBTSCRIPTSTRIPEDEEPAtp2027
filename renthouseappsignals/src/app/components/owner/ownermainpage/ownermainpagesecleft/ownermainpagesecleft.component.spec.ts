// renthouseappsignals/src/app/components/owner/ownermainpage/ownermainpagesecleft/ownermainpagesecleft.component.spec.ts
import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { OwnermainpagesecleftComponent } from './ownermainpagesecleft.component';
import { AuthService } from '../../../../services/auth/auth.service';
import { HouseService } from '../../../../services/house/house.service';
import { BookingService } from '../../../../services/booking/booking.service';
import { House } from '../../../../shared/interfaces/house/house';

function makeHouse(overrides: Record<string, unknown> = {}): House {
  return {
    _id: 'house-1',
    houseCode: 'HS-101',
    city: 'Orlando',
    state: 'FL',
    RentPrice: 1800,
    totalRooms: 3,
    image: '',
    ...overrides,
  } as unknown as House;
}

describe('OwnermainpagesecleftComponent UI & behavior', () => {
  let fixture: ComponentFixture<OwnermainpagesecleftComponent>;
  let component: OwnermainpagesecleftComponent;
  let houseServiceSpy: jasmine.SpyObj<HouseService>;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let userIdSignal: WritableSignal<string>;
  let userRoleSignal: WritableSignal<string>;

  beforeEach(async () => {
    userIdSignal = signal('owner-123');
    userRoleSignal = signal('owner');

    houseServiceSpy = jasmine.createSpyObj<HouseService>('HouseService', [
      'getHousesByOwnerBfalse',
    ]);
    bookingServiceSpy = jasmine.createSpyObj<BookingService>('BookingService', [
      'getRentedHousesByOwnerId',
    ]);
    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getToken', 'isAuthenticated', 'setRole'],
      {
        userId: userIdSignal,
        userRole: userRoleSignal,
      },
    );

    houseServiceSpy.getHousesByOwnerBfalse.and.returnValue(
      of({ availableHousesRaw: [] } as unknown as any),
    );

    await TestBed.configureTestingModule({
      imports: [OwnermainpagesecleftComponent],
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
      .overrideComponent(OwnermainpagesecleftComponent, {
        set: {
          providers: [{ provide: HouseService, useValue: houseServiceSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(OwnermainpagesecleftComponent);
    component = fixture.componentInstance;
  });

  it('loads available unbooked owner houses on init and renders houseCode and rooms', async () => {
    houseServiceSpy.getHousesByOwnerBfalse.and.returnValue(
      of({
        availableHousesRaw: [
          makeHouse({
            _id: 'h-101',
            houseCode: 'HS-101',
            city: 'Orlando',
            state: 'FL',
            RentPrice: 2000,
            totalRooms: 3,
          }),
        ],
      } as unknown as any),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.ownerId).toBe('owner-123');
    expect(houseServiceSpy.getHousesByOwnerBfalse).toHaveBeenCalledWith(
      'owner-123',
    );
    expect(component.totalItems).toBe(1);
    expect(component.isEmptyState).toBeTrue();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('HS-101');
    expect(text).toContain('Orlando, FL');
    expect(text).toContain('Total Rooms:');
    expect(text).toContain('3');
  });

  it('filters rendered houses by city, maxPrice, and minRooms in the DOM', async () => {
    houseServiceSpy.getHousesByOwnerBfalse.and.returnValue(
      of({
        availableHousesRaw: [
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
            city: 'Tampa',
            state: 'FL',
            RentPrice: 2400,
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
    const maxPriceInput = inputs.find(
      (el) => el.placeholder === 'Max Price',
    );
    const minRoomsInput = inputs.find(
      (el) => el.placeholder === 'Min Rooms',
    );

    if (cityInput && maxPriceInput && minRoomsInput) {
      cityInput.value = 'Tampa';
      cityInput.dispatchEvent(new Event('input'));

      maxPriceInput.value = '2500';
      maxPriceInput.dispatchEvent(new Event('input'));

      minRoomsInput.value = '4';
      minRoomsInput.dispatchEvent(new Event('input'));

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    } else {
      component.searchQuery = 'Tampa';
      component.maxPrice = 2500;
      component.minRooms = 4;
      fixture.detectChanges();
    }

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('HS-202');
    expect(text).not.toContain('HS-101');
  });

  it('shows empty state message when loading available houses fails', async () => {
    houseServiceSpy.getHousesByOwnerBfalse.and.returnValue(
      throwError(() => new Error('MongoDB error')),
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

// npx ng test --include="**/*ownermainpagesecleft*.spec.ts" --no-watch --browsers=ChromeHeadless