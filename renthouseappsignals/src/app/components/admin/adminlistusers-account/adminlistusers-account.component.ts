// renthouseappsignals/src/app/components/admin/adminlistusers-account/adminlistusers-account.component.ts
import { Component, OnInit, signal, computed, inject, DestroyRef, effect, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BookingService } from '../../../services/booking/booking.service';
import { environment } from '../../../shared/environment/environments';
import { UserAccountSummary } from '../../../shared/interfaces/user/user-account-summary';
import { UserService } from '../../../services/user/user.service';

@Component({
  selector: 'app-adminlistusers-account',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  providers: [ToastrService, BookingService],
  templateUrl: './adminlistusers-account.component.html',
  styleUrl: './adminlistusers-account.component.css'
})
export class AdminlistusersAccountComponent implements OnInit {
  // Reactive master collections data signal array
  bookingsRaw = signal<any[]>([]);
  baseUrl = environment.endpointI;

  // Search filter hooks matching system design rules
  searchQuery = signal<string>('');
  filterRole = signal<string>('all');

  // Pagination parameters strictly bound to 10 rows maximum limit per viewport container
  currentPage = signal<number>(1);
  readonly itemsPerPage = 10;

  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastrService);
  private readonly bookingService = inject(BookingService);
  private readonly cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      this.fetchUserAccountsMatrix();
    }
  }

  public fetchUserAccountsMatrix(): void {
    // Fetches all booking records from booking.details.collection
    this.bookingService.getAllBookingsDocuments()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.bookingsRaw.set(data || []);
        },
        error: () => {
          this.toast.error('Failed to aggregate structural financial records from the database.');
        }
      });
  }

  /**
   * Transforms raw MongoDB booking rows into individual accounting ledgers
   * for both Tenant and Owner user documents.
   */
  aggregatedUserAccounts = computed<UserAccountSummary[]>(() => {
    const raw = this.bookingsRaw();
    const summaryByUser = new Map<string, UserAccountSummary>();

    raw.forEach(booking => {
      if (booking?.tenantId) {
        const userId = booking.tenantId?._id || booking.tenantId;
        const key = `${userId}|Tenant`;
        const rentPrice = booking?.RentPrice || 0;

        if (!summaryByUser.has(key)) {
          summaryByUser.set(key, {
            userId,
            fullName: booking.tenantfullname || 'Active Tenant',
            email: booking.tenantemail || 'tenant@rentcontrol.com',
            role: 'Tenant',
            houseCode: booking?.houseCode || 'N/A',
            userImage: booking.tenantId?.image || booking?.image || '',
            rentPrice,
            totalPropertiesCount: 1,
            totalAccountAmount: rentPrice,
            rawBookingId: booking._id
          });
        } else {
          const existing = summaryByUser.get(key)!;
          existing.totalPropertiesCount += 1;
          existing.totalAccountAmount += rentPrice;
          existing.rentPrice = rentPrice;
        }
      }

      if (booking?.ownerId) {
        const userId = booking.ownerId?._id || booking.ownerId;
        const key = `${userId}|Owner`;
        const rentPrice = booking?.RentPrice || 0;

        if (!summaryByUser.has(key)) {
          summaryByUser.set(key, {
            userId,
            fullName: booking.ownerfullname || 'Property Owner',
            email: booking.owneremail || 'owner@rentcontrol.com',
            role: 'Owner',
            houseCode: booking?.houseCode || 'N/A',
            userImage: booking.ownerId?.image || booking?.image || '',
            rentPrice,
            totalPropertiesCount: 1,
            totalAccountAmount: rentPrice,
            rawBookingId: booking._id
          });
        } else {
          const existing = summaryByUser.get(key)!;
          existing.totalPropertiesCount += 1;
          existing.totalAccountAmount += rentPrice;
          existing.rentPrice = rentPrice;
        }
      }
    });

    return Array.from(summaryByUser.values());
  });

  // Reactive computing filter pipeline
  filteredUserAccounts = computed(() => {
    return this.aggregatedUserAccounts().filter(acc => {
      const matchQuery = acc.fullName.toLowerCase().includes(this.searchQuery().toLowerCase()) || 
                         acc.email.toLowerCase().includes(this.searchQuery().toLowerCase()) ||
                         acc.houseCode.toLowerCase().includes(this.searchQuery().toLowerCase());
      const matchRole = this.filterRole() === 'all' || acc.role.toLowerCase() === this.filterRole().toLowerCase();
      return matchQuery && matchRole;
    });
  });

  // Windows slicing index matching exactly 10 users limit constraint
 /* paginatedUserAccounts = computed(() => {
    const startIndex = (this.currentPage() - 1) * this.itemsPerPage;
    return this.filteredUserAccounts().slice(startIndex, startIndex + this.itemsPerPage);
  });*/

  // Debug effect to observe reactive updates
  private readonly _debug = effect(() => {
    const code = this.searchQuery();
    const city = this.filterRole();
    const total = this.bookingsRaw().length;
    const filtered = this.filteredUserAccounts().length;
    const paginated = this.paginatedUserAccounts().length;
    // eslint-disable-next-line no-console
    console.log('[AdminlistHouses] searchCode=', code, 'searchCity=', city, 'houses=', total, 'filtered=', filtered, 'paginated=', paginated);
    // Ensure the view updates when signals change
    try {
      this.cdr.markForCheck();
    } catch (e) {
      // ignore if not applicable
    }
  });


   // Paginated Output
  paginatedUserAccounts = computed<UserAccountSummary[]>(() => {
    const startIndex = (this.currentPage() - 1) * this.itemsPerPage;
    return this.filteredUserAccounts().slice(startIndex, startIndex + this.itemsPerPage);
  });

  //totalPages = computed(() => Math.ceil(this.filteredUserAccounts().length / this.itemsPerPage) || 1);
  totalPages = computed<number>(() => {
    return Math.ceil(this.filteredUserAccounts().length / this.itemsPerPage) || 1;
  });

  

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }
}
