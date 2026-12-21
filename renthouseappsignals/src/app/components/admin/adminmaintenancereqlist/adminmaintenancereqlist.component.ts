// renthouseappsignals/src/app/components/admin/adminmaintenancereqlist/adminmaintenancereqlist.component.ts
import { Component, OnInit, signal, computed, inject, DestroyRef, effect, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DashboardService } from '../../../services/dashboard/dashboard.service';
import { BookingService } from '../../../services/booking/booking.service';
import { MaintenanceRequestItem } from '../../../shared/interfaces/maintenancereq/maintenance-request-item';

@Component({
  selector: 'app-adminmaintenancereqlist',
  standalone: true,
  imports: [FormsModule, CommonModule],
  providers: [ToastrService, DashboardService],
  templateUrl: './adminmaintenancereqlist.component.html',
  styleUrl: './adminmaintenancereqlist.component.css'
})
export class AdminmaintenancereqlistComponent implements OnInit {
  // Reactive Core Signals Array Map
  requests = signal<MaintenanceRequestItem[]>([]);

  // Search Filter Configuration Properties
  searchhouseCode = signal<string>('');
  searchCity = signal<string>('');

  // Pagination Bounds (Strictly limited to 15 row items per window)
  currentPage = signal<number>(1);
  readonly itemsPerPage = 15;

  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastrService);
  private readonly dashboardService = inject(DashboardService);
  private readonly bookingService = inject(BookingService);
  private readonly cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      this.fetchMaintenanceRequests();
    }
  }

  public fetchMaintenanceRequests(): void {
    this.dashboardService.getallMaintenanceRequests()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.requests.set(data);
        },
        error: () => {
          this.toast.error('Failed to communicate with MongoDB backend services.');
        }
      });
  }

  // Pure Reactive Pipeline Calculus for Filters
  filteredRequests = computed(() => {
    return this.requests().filter(req => {
      const matchCode = (req?.houseCode ?? '').toLowerCase().includes(this.searchhouseCode().toLowerCase());
      const matchCity = (req?.city ?? '').toLowerCase().includes(this.searchCity().toLowerCase());
      return matchCode && matchCity;
    });
  });

  // Windows Grid Slice Sizing Matrix
  paginatedRequests = computed(() => {
    const startIndex = (this.currentPage() - 1) * this.itemsPerPage;
    return this.filteredRequests().slice(startIndex, startIndex + this.itemsPerPage);
  });

  totalPages = computed(() => {
    return Math.ceil(this.filteredRequests().length / this.itemsPerPage) || 1;
  });

  // Action Logic Controller: Document Deletion Transaction Loop
  deleteRequest(bookingId: string): void {
    if (confirm(`Are you sure you want to permanently delete maintenance request document for house code ${bookingId} from MongoDB?`)) {
      // Optimistic visual validation step
      this.requests.update(current => current.filter(r => r._id !== bookingId));
      
      this.bookingService.editbookingdeletemaintreq(bookingId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.toast.success(`Request for house ${bookingId} successfully purged.`);
            if (this.paginatedRequests().length === 0 && this.currentPage() > 1) {
              this.currentPage.update(p => p - 1);
            }
          },
          error: () => {
            this.toast.error(`Database transaction error deleting document code ${bookingId}.`);
            this.fetchMaintenanceRequests(); // Reverts pipeline logic matrices
          }
        });
    }
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }


// Debug effect to observe reactive updates
  private readonly _debug = effect(() => {
    const code = this.searchhouseCode();
    const city = this.searchCity();
    const total = this.requests().length;
    const filtered = this.filteredRequests().length;
    const paginated = this.paginatedRequests().length;
    // eslint-disable-next-line no-console
    console.log('[AdminlistHouses] searchCode=', code, 'searchCity=', city, 'houses=', total, 'filtered=', filtered, 'paginated=', paginated);
    // Ensure the view updates when signals change
    try {
      this.cdr.markForCheck();
    } catch (e) {
      // ignore if not applicable
    }
  });

}
