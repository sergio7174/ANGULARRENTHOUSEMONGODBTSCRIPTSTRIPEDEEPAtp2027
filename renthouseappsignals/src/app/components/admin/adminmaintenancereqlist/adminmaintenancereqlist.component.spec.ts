// renthouseappsignals/src/app/components/admin/adminmaintenancereqlist/adminmaintenancereqlist.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AdminmaintenancereqlistComponent } from './adminmaintenancereqlist.component';
import { DashboardService } from '../../../services/dashboard/dashboard.service';
import { BookingService } from '../../../services/booking/booking.service';
import { MaintenanceRequest } from '../../../shared/interfaces/maintenancereq/maintenance-request';

function makeMaintenanceRequest(
  overrides: Record<string, unknown> = {},
): MaintenanceRequest {
  return {
    _id: 'req-1',
    houseCode: 'H-402',
    state: 'CA',
    city: 'San Francisco',
    street: '500 Market St',
    image: 'houses/h402.jpg',
    maintenaceRequest: 'Broken heater thermostat',
    maintenaceRequestStatus: 'In Progress',
    ...overrides,
  } as unknown as MaintenanceRequest;
}

describe('AdminmaintenancereqlistComponent UI & behavior', () => {
  let fixture: ComponentFixture<AdminmaintenancereqlistComponent>;
  let component: AdminmaintenancereqlistComponent;
  let dashboardServiceSpy: jasmine.SpyObj<DashboardService>;
  let bookingServiceSpy: jasmine.SpyObj<BookingService>;

  beforeEach(async () => {
    dashboardServiceSpy = jasmine.createSpyObj<DashboardService>(
      'DashboardService',
      ['getallMaintenanceRequests'],
    );
    bookingServiceSpy = jasmine.createSpyObj<BookingService>('BookingService', [
      'editbookingdeletemaintreq',
    ]);

    dashboardServiceSpy.getallMaintenanceRequests.and.returnValue(of([]));
    bookingServiceSpy.editbookingdeletemaintreq.and.returnValue(
      of({} as unknown as any),
    );

    await TestBed.configureTestingModule({
      imports: [AdminmaintenancereqlistComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        provideToastr(),
        { provide: BookingService, useValue: bookingServiceSpy },
      ],
    })
      .overrideComponent(AdminmaintenancereqlistComponent, {
        set: {
          providers: [
            { provide: DashboardService, useValue: dashboardServiceSpy },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminmaintenancereqlistComponent);
    component = fixture.componentInstance;
  });

  it('loads maintenance requests on init and renders details in table rows', async () => {
    dashboardServiceSpy.getallMaintenanceRequests.and.returnValue(
      of([
        makeMaintenanceRequest({
          _id: 'req-101',
          houseCode: 'H-402',
          state: 'CA',
          city: 'San Francisco',
          maintenaceRequest: 'Leaking pipe under sink',
          maintenaceRequestStatus: 'In Progress',
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      dashboardServiceSpy.getallMaintenanceRequests,
    ).toHaveBeenCalledTimes(1);
    expect(component.requests().length).toBe(1);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('H-402');
    expect(text).toContain('San Francisco');
    expect(text).toContain('Leaking pipe under sink');
    expect(text).toContain('In Progress');
  });

  it('filters maintenance requests by houseCode and city inputs in the DOM', async () => {
    dashboardServiceSpy.getallMaintenanceRequests.and.returnValue(
      of([
        makeMaintenanceRequest({
          _id: 'req-1',
          houseCode: 'H-402',
          city: 'San Francisco',
          state: 'CA',
        }),
        makeMaintenanceRequest({
          _id: 'req-2',
          houseCode: 'H-900',
          city: 'Seattle',
          state: 'WA',
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const inputs = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('input'),
    );
    const codeInput = inputs.find((el) => el.placeholder === 'Ex: H-402');
    expect(codeInput).toBeDefined();

    if (codeInput) {
      codeInput.value = 'H-900';
      codeInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    const bodyText =
      (fixture.nativeElement as HTMLElement).querySelector('tbody')
        ?.textContent ?? '';
    expect(bodyText).toContain('H-900');
    expect(bodyText).not.toContain('H-402');
  });

  it('paginates maintenance requests at 15 per page and advances with Next button', async () => {
    const twentyRequests = Array.from({ length: 20 }, (_, idx) =>
      makeMaintenanceRequest({
        _id: `req-${idx + 1}`,
        houseCode: `H-${100 + idx}`,
        city: 'Denver',
        state: 'CO',
      }),
    );
    dashboardServiceSpy.getallMaintenanceRequests.and.returnValue(
      of(twentyRequests),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.paginatedRequests().length).toBe(15);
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
    expect(component.paginatedRequests().length).toBe(5);
  });

  it('calls editbookingdeletemaintreq when delete is confirmed', async () => {
    spyOn(window, 'confirm').and.returnValue(true);

    dashboardServiceSpy.getallMaintenanceRequests.and.returnValue(
      of([
        makeMaintenanceRequest({
          _id: 'booking-doc-88',
          houseCode: 'H-888',
        }),
      ]),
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
    expect(bookingServiceSpy.editbookingdeletemaintreq).toHaveBeenCalledWith(
      'booking-doc-88',
    );
  });

  it('re-fetches requests when editbookingdeletemaintreq fails', async () => {
    spyOn(window, 'confirm').and.returnValue(true);
    bookingServiceSpy.editbookingdeletemaintreq.and.returnValue(
      throwError(() => new Error('Update failed')),
    );

    dashboardServiceSpy.getallMaintenanceRequests.and.returnValue(
      of([makeMaintenanceRequest({ _id: 'booking-doc-77', houseCode: 'H-777' })]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const initialCalls =
      dashboardServiceSpy.getallMaintenanceRequests.calls.count();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button.btn-delete',
    ) as HTMLButtonElement | null;
    deleteBtn?.click();
    fixture.detectChanges();

    expect(
      dashboardServiceSpy.getallMaintenanceRequests.calls.count(),
    ).toBeGreaterThan(initialCalls);
  });

  it('shows empty state message when getallMaintenanceRequests fails', async () => {
    dashboardServiceSpy.getallMaintenanceRequests.and.returnValue(
      throwError(() => new Error('Backend error')),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.requests()).toEqual([]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'No active maintenance request documents found matching criteria.',
    );
  });
});

// npx ng test --include="**/*adminmaintenancereqlist*.spec.ts" --no-watch --browsers=ChromeHeadless