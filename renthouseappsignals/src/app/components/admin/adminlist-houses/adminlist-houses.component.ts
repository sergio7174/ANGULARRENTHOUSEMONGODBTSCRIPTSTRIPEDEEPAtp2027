// renthouseappsignals/src/app/components/admin/adminlist-houses/adminlist-houses.component.ts
// 
import { Component, OnInit, signal, computed, inject, DestroyRef, effect, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../shared/environment/environments';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HouseService } from '../../../services/house/house.service';
import { HouseItem } from '../../../shared/interfaces/house/house-item';
import { SeoService } from '../../../services/seo/seo.service';

@Component({
  selector: 'app-adminlist-houses',
  standalone: true,
  imports: [FormsModule, CommonModule],
  providers: [ToastrService, HouseService],
  templateUrl: './adminlist-houses.component.html',
  styleUrl: './adminlist-houses.component.css'
})
export class AdminlistHousesComponent implements OnInit {
  // Reactive Application State
  houses = signal<HouseItem[]>([]);
  baseUrl = environment.endpointI;

  // Search Filter Signals
  searchHouseCode = signal<string>('');
  searchCity = signal<string>('');

  // Pagination Settings
  currentPage = signal<number>(1);
  readonly itemsPerPage = 15; // Enforces the strict 15 items view container constraint

  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastrService);
  private readonly houseService = inject(HouseService);
  private readonly cdr = inject(ChangeDetectorRef);
  // [SEO] Inject SeoService for standalone component metadata updates
  private readonly seo = inject(SeoService);

  constructor() {
    // [SEO] Keep metadata synced with this component's loaded houses signal
    effect(() => {
      const items = this.houses();
      const total = items.length;
      const canonicalUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/admindashboard`
          : '/admindashboard';

      this.seo.generateTags({
        title:
          total > 0
            ? `Admin Houses Inventory (${total}) | RentHouse`
            : 'Admin Houses Inventory | RentHouse',
        description:
          'Manage all registered rental properties, filter by house code or city, and administer listings.',
        keywords: 'admin dashboard, house inventory, property management, rental listings',
        url: canonicalUrl,
      });
      this.seo.setCanonicalURL(canonicalUrl);
    });
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      this.fetchAllHouses();
    }
  }

  public fetchAllHouses(): void {
    this.houseService.getAllHouses() // Assuming standard service endpoint mapping
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.houses.set(Array.isArray(data) ? data : []);
        },
        error: () => {
          this.toast.error('Failed to load houses from database.');
        }
      });
  }

  // Reactive Computed Filter Pipeline
  filteredHouses = computed(() => {
    const codeQuery = (this.searchHouseCode() ?? '').toLowerCase().trim();
    const cityQuery = (this.searchCity() ?? '').toLowerCase().trim();

    return this.houses().filter((house) => {
      const houseCode = (house?.houseCode ?? '').toLowerCase();
      const city = (house?.city ?? '').toLowerCase();

      const matchesCode = codeQuery === '' || houseCode.includes(codeQuery);
      const matchesCity = cityQuery === '' || city.includes(cityQuery);

      // Both empty → both match → true
      // One empty → that one is true → still requires the other to match
      return matchesCode && matchesCity;
    });
  });

  // Debug effect to observe reactive updates
  private readonly _debug = effect(() => {
    const code = this.searchHouseCode();
    const city = this.searchCity();
    const total = this.houses().length;
    const filtered = this.filteredHouses().length;
    const paginated = this.paginatedHouses().length;
    // eslint-disable-next-line no-console
    console.log('[AdminlistHouses] searchCode=', code, 'searchCity=', city, 'houses=', total, 'filtered=', filtered, 'paginated=', paginated);
    // Ensure the view updates when signals change
    try {
      this.cdr.markForCheck();
    } catch (e) {
      // ignore if not applicable
    }
  });
  
  // Current Windowed Subset View Selection
  paginatedHouses = computed(() => {
    const startIndex = (this.currentPage() - 1) * this.itemsPerPage;
    return this.filteredHouses().slice(startIndex, startIndex + this.itemsPerPage);
  });

  totalPages = computed(() => {
    return Math.ceil(this.filteredHouses().length / this.itemsPerPage) || 1;
  });

  // Backend Deletion Trigger Action Method
  deleteHouse(houseId: string): void {
    if (confirm(`Delete this house?`)) {
      this.houses.update(current => current.filter(h => h._id !== houseId));
      this.houseService.deleteHouse(houseId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.toast.success('House deleted.');
            if (this.paginatedHouses().length === 0 && this.currentPage() > 1) {
              this.currentPage.update(p => p - 1);
            }
          },
          error: () => {
            this.toast.error('Delete failed.');
            this.fetchAllHouses();
          }
        });
    }
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }
}