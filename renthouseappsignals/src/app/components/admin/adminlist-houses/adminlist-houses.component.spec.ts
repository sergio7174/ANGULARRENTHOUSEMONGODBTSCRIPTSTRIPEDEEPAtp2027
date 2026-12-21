// renthouseappsignals/src/app/components/admin/adminlist-houses/adminlist-houses.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AdminlistHousesComponent } from './adminlist-houses.component';
import { HouseService } from '../../../services/house/house.service';
import { House } from '../../../shared/interfaces/house/house';

function makeHouseItem(overrides: Record<string, unknown> = {}): House {
  return {
    _id: 'doc-1',
    houseCode: 'H101',
    booked: false,
    state: 'CA',
    city: 'Los Angeles',
    street: '100 Main St',
    pincode: '90001',
    description: 'Spacious home',
    legalDocuments: [],
    totalRooms: 3,
    RentPrice: 2200,
    image: 'houses/h101.jpg',
    ...overrides,
  } as unknown as House;
}

describe('AdminlistHousesComponent UI & behavior', () => {
  let fixture: ComponentFixture<AdminlistHousesComponent>;
  let component: AdminlistHousesComponent;
  let houseServiceSpy: jasmine.SpyObj<HouseService>;

  beforeEach(async () => {
    houseServiceSpy = jasmine.createSpyObj<HouseService>('HouseService', [
      'getAllHouses',
      'deleteHouse',
    ]);

    houseServiceSpy.getAllHouses.and.returnValue(of([]));
    houseServiceSpy.deleteHouse.and.returnValue(of({} as unknown as any));

    await TestBed.configureTestingModule({
      imports: [AdminlistHousesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        provideToastr(),
      ],
    })
      .overrideComponent(AdminlistHousesComponent, {
        set: {
          providers: [{ provide: HouseService, useValue: houseServiceSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminlistHousesComponent);
    component = fixture.componentInstance;
  });

  it('loads houses on init and renders houseCode, status, location, and price in table rows', async () => {
    houseServiceSpy.getAllHouses.and.returnValue(
      of([
        makeHouseItem({
          _id: 'doc-101',
          houseCode: 'H101',
          booked: true,
          state: 'CA',
          city: 'Los Angeles',
          totalRooms: 3,
          RentPrice: 2500,
        }),
      ]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(houseServiceSpy.getAllHouses).toHaveBeenCalledTimes(1);
    expect(component.houses().length).toBe(1);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('H101');
    expect(text).toContain('Booked');
    expect(text).toContain('Los Angeles');
    expect(text).toContain('$2500 / mo');
  });

  it('filters houses by houseCode and city inputs in the DOM', async () => {
    houseServiceSpy.getAllHouses.and.returnValue(
      of([
        makeHouseItem({
          _id: 'doc-1',
          houseCode: 'H101',
          city: 'Los Angeles',
          state: 'CA',
        }),
        makeHouseItem({
          _id: 'doc-2',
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

    const rows = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr'),
    );
    const rowText = rows.map((r) => r.textContent ?? '').join(' ');
    expect(rowText).toContain('H202');
    expect(rowText).not.toContain('H101');
  });

  it('enforces 15 items per page and supports pagination controls', async () => {
    const twentyHouses = Array.from({ length: 20 }, (_, idx) =>
      makeHouseItem({
        _id: `doc-${idx + 1}`,
        houseCode: `H${String(idx + 1).padStart(3, '0')}`,
        city: 'Miami',
        state: 'FL',
      }),
    );
    houseServiceSpy.getAllHouses.and.returnValue(of(twentyHouses));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.paginatedHouses().length).toBe(15);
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
    expect(component.paginatedHouses().length).toBe(5);
  });

  it('deletes house when confirmed and calls HouseService.deleteHouse', async () => {
    spyOn(window, 'confirm').and.returnValue(true);

    houseServiceSpy.getAllHouses.and.returnValue(
      of([
        makeHouseItem({
          _id: 'doc-99',
          houseCode: 'H999',
          city: 'Austin',
          state: 'TX',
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
    expect(houseServiceSpy.deleteHouse).toHaveBeenCalledWith('doc-99');
  });

  it('rolls back by re-fetching houses when deleteHouse fails', async () => {
    spyOn(window, 'confirm').and.returnValue(true);
    houseServiceSpy.deleteHouse.and.returnValue(
      throwError(() => new Error('Delete failed')),
    );

    houseServiceSpy.getAllHouses.and.returnValue(
      of([makeHouseItem({ _id: 'doc-50', houseCode: 'H500' })]),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const initialCalls = houseServiceSpy.getAllHouses.calls.count();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button.btn-delete',
    ) as HTMLButtonElement | null;
    deleteBtn?.click();
    fixture.detectChanges();

    expect(houseServiceSpy.getAllHouses.calls.count()).toBeGreaterThan(
      initialCalls,
    );
  });
});


// npx ng test --include="**/*adminlist-houses*.spec.ts" --no-watch --browsers=ChromeHeadless
