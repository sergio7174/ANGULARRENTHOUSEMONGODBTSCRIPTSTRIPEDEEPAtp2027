// renthouseappsignals/src/app/components/admin/adminlistbookings/adminlistbookings.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AdminlistbookingsComponent } from './adminlistbookings.component';
import { BookingService } from '../../../services/booking/booking.service';
import { BookingList } from '../../../shared/interfaces/booking/booking';

function makeBookingItem(overrides: Record<string, unknown> = {}): BookingList {
  return {
    _id: 'booking-1',
    houseCode: 'H101',
    booked: true,
    state: 'CA',
    city: 'Los Angeles',
    totalRooms: 3,
    RentPrice: 2200,
    ownerChecked: true,
    approvalStatus: 'approved',
    image: 'houses/h101.jpg',
    ...overrides,
  } as unknown as BookingList;
}

describe('AdminlistbookingsComponent UI & behavior', () => {
  let fixture: ComponentFixture<AdminlistbookingsComponent>;
  let component: AdminlistbookingsComponent;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;

  beforeEach(async () => {
    bookingServiceSpy = jasmine.createSpyObj<BookingService>('BookingService', [
      'getAllBookingsDocuments',
    ]);

    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [AdminlistbookingsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        provideToastr(),
      ],
    })
      .overrideComponent(AdminlistbookingsComponent, {
        set: {
          providers: [{ provide: BookingService, useValue: bookingServiceSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminlistbookingsComponent);
    component = fixture.componentInstance;
  });

  it('loads bookings on init and renders houseCode, location, and status in cards', async () => {
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      of([
        makeBookingItem({
          _id: 'b-101',
          houseCode: 'H101',
          city: 'Los Angeles',
          state: 'CA',
          totalRooms: 3,
          RentPrice: 2400,
          ownerChecked: true,
          approvalStatus: 'approved',
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(bookingServiceSpy.getAllBookingsDocuments).toHaveBeenCalledTimes(1);
    expect(component.bookings().length).toBe(1);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Code: H101');
    expect(text).toContain('Los Angeles, CA');
    expect(text).toContain('$2400 / mo');
    expect(text).toContain('Status: approved');
  });

  it('filters bookings by houseCode input in the DOM', async () => {
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      of([
        makeBookingItem({
          _id: 'b-1',
          houseCode: 'H101',
          city: 'Los Angeles',
          state: 'CA',
        }),
        makeBookingItem({
          _id: 'b-2',
          houseCode: 'H202',
          city: 'Chicago',
          state: 'IL',
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const inputs = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('input'),
    );
    const codeInput = inputs.find((el) => el.placeholder === 'Ex: H101');
    expect(codeInput).toBeDefined();

    if (codeInput) {
      codeInput.value = 'H202';
      codeInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    const cards = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.booking-card'),
    );
    const cardText = cards.map((c) => c.textContent ?? '').join(' ');
    expect(cardText).toContain('Code: H202');
    expect(cardText).not.toContain('Code: H101');
  });

  it('paginates bookings at 15 per page and advances with Next button', async () => {
    const twentyBookings = Array.from({ length: 20 }, (_, idx) =>
      makeBookingItem({
        _id: `b-${idx + 1}`,
        houseCode: `H${String(idx + 1).padStart(3, '0')}`,
        city: 'Miami',
        state: 'FL',
      }),
    );
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      of(twentyBookings),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.paginatedBookings().length).toBe(15);
    expect(component.totalPages()).toBe(2);

    const nextBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button.btn-page'),
    ).find((btn): btn is HTMLButtonElement =>
      /Next/i.test(btn.textContent ?? ''),
    );

    expect(nextBtn).toBeDefined();
    nextBtn?.click();
    fixture.detectChanges();

    expect(component.currentPage()).toBe(2);
    expect(component.paginatedBookings().length).toBe(5);
  });

  it('removes booking from list when deleteBooking is confirmed', async () => {
    spyOn(window, 'confirm').and.returnValue(true);

    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      of([makeBookingItem({ _id: 'b-77', houseCode: 'H777' })]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button.btn-delete',
    ) as HTMLButtonElement | null;
    expect(deleteBtn).not.toBeNull();
    deleteBtn?.click();
    fixture.detectChanges();

    expect(window.confirm).toHaveBeenCalled();
    expect(component.bookings().length).toBe(0);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No bookings found matching criteria.');
  });

  it('shows no-records message when getAllBookingsDocuments fails', async () => {
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      throwError(() => new Error('Backend error')),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.bookings()).toEqual([]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No bookings found matching criteria.');
  });
});

// npx ng test --include="**/*adminlistbookings*.spec.ts" --no-watch --browsers=ChromeHeadless
