// renthouseappsignals/src/app/components/admin/adminlistusers-account/adminlistusers-account.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AdminlistusersAccountComponent } from './adminlistusers-account.component';
import { BookingService } from '../../../services/booking/booking.service';
import { BookingList } from '../../../shared/interfaces/booking/booking';

function makeBookingRecord(
  overrides: Record<string, unknown> = {},
): BookingList {
  return {
    _id: 'bk-1',
    tenantId: 'tenant-1',
    tenantfullname: 'Maria Tenant',
    tenantemail: 'maria@example.com',
    ownerId: 'owner-1',
    ownerfullname: 'Carlos Owner',
    owneremail: 'carlos@example.com',
    houseCode: 'HC-101',
    RentPrice: 1500,
    image: 'houses/hc101.jpg',
    ...overrides,
  } as unknown as BookingList;
}

describe('AdminlistusersAccountComponent UI & behavior', () => {
  let fixture: ComponentFixture<AdminlistusersAccountComponent>;
  let component: AdminlistusersAccountComponent;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;

  beforeEach(async () => {
    bookingServiceSpy = jasmine.createSpyObj<BookingService>('BookingService', [
      'getAllBookingsDocuments',
    ]);

    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [AdminlistusersAccountComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        provideToastr(),
      ],
    })
      .overrideComponent(AdminlistusersAccountComponent, {
        set: {
          providers: [{ provide: BookingService, useValue: bookingServiceSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminlistusersAccountComponent);
    component = fixture.componentInstance;
  });

  it('aggregates Tenant and Owner ledgers on init and renders account rows', async () => {
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      of([
        makeBookingRecord({
          _id: 'bk-10',
          tenantId: 't-10',
          tenantfullname: 'Maria Tenant',
          tenantemail: 'maria@example.com',
          ownerId: 'o-10',
          ownerfullname: 'Carlos Owner',
          owneremail: 'carlos@example.com',
          houseCode: 'HC-101',
          RentPrice: 1500,
        }),
        makeBookingRecord({
          _id: 'bk-11',
          tenantId: 't-10',
          tenantfullname: 'Maria Tenant',
          tenantemail: 'maria@example.com',
          ownerId: 'o-10',
          ownerfullname: 'Carlos Owner',
          owneremail: 'carlos@example.com',
          houseCode: 'HC-102',
          RentPrice: 2000,
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(bookingServiceSpy.getAllBookingsDocuments).toHaveBeenCalledTimes(1);
    expect(component.aggregatedUserAccounts().length).toBe(2);

    const tenantRow = component
      .aggregatedUserAccounts()
      .find((r) => r.role === 'Tenant');
    expect(tenantRow?.totalPropertiesCount).toBe(2);
    expect(tenantRow?.totalAccountAmount).toBe(3500);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Maria Tenant');
    expect(text).toContain('maria@example.com');
    expect(text).toContain('Carlos Owner');
    expect(text).toContain('carlos@example.com');
    expect(text).toContain('2 Properties');
    expect(text).toContain('$3,500.00');
  });

  it('filters aggregated accounts by searchQuery and role select in the DOM', async () => {
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      of([
        makeBookingRecord({
          _id: 'bk-1',
          tenantId: 't-1',
          tenantfullname: 'Alice Tenant',
          tenantemail: 'alice@example.com',
          ownerId: 'o-1',
          ownerfullname: 'Bob Owner',
          owneremail: 'bob@example.com',
          houseCode: 'HC-200',
          RentPrice: 1200,
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const searchInput = fixture.nativeElement.querySelector(
      'input[placeholder*="Search by name"]',
    ) as HTMLInputElement | null;
    expect(searchInput).not.toBeNull();

    if (searchInput) {
      searchInput.value = 'Bob';
      searchInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    const bodyTextAfterSearch =
      (fixture.nativeElement as HTMLElement).querySelector('tbody')
        ?.textContent ?? '';
    expect(bodyTextAfterSearch).toContain('Bob Owner');
    expect(bodyTextAfterSearch).not.toContain('Alice Tenant');

    const roleSelect = fixture.nativeElement.querySelector(
      'select',
    ) as HTMLSelectElement | null;
    expect(roleSelect).not.toBeNull();
    if (roleSelect) {
      roleSelect.value = 'tenant';
      roleSelect.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    const bodyTextAfterRole =
      (fixture.nativeElement as HTMLElement).querySelector('tbody')
        ?.textContent ?? '';
    expect(bodyTextAfterRole).not.toContain('Bob Owner');
  });

  it('enforces 10 rows per page and advances with Next button', async () => {
    const sixBookings = Array.from({ length: 6 }, (_, idx) =>
      makeBookingRecord({
        _id: `bk-${idx + 1}`,
        tenantId: `t-${idx + 1}`,
        tenantfullname: `Tenant ${idx + 1}`,
        tenantemail: `t${idx + 1}@example.com`,
        ownerId: `o-${idx + 1}`,
        ownerfullname: `Owner ${idx + 1}`,
        owneremail: `o${idx + 1}@example.com`,
        houseCode: `HC-${100 + idx}`,
        RentPrice: 1000,
      }),
    );
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(of(sixBookings));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.aggregatedUserAccounts().length).toBe(12);
    expect(component.paginatedUserAccounts().length).toBe(10);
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
    expect(component.paginatedUserAccounts().length).toBe(2);
  });

  it('shows empty state message when getAllBookingsDocuments fails', async () => {
    bookingServiceSpy.getAllBookingsDocuments.and.returnValue(
      throwError(() => new Error('Aggregation failed')),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.bookingsRaw()).toEqual([]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'No compiled financial user account matrices found matching specifications.',
    );
  });
});

// npx ng test --include="**/*adminlistusers-account*.spec.ts" --no-watch --browsers=ChromeHeadless
