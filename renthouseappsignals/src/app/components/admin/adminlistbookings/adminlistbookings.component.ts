// renthouseappsignals/src/app/components/admin/adminlistbookings/adminlistbookings.component.ts
import { Component, OnInit, signal, computed , inject,  DestroyRef, OnDestroy, effect, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../shared/environment/environments';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BookingService } from '../../../services/booking/booking.service';
import { BookingList  } from '../../../shared/interfaces/booking/booking';
import { SeoService } from '../../../services/seo/seo.service';


@Component({
  selector: 'app-adminlistbookings',
  standalone: true,
  imports: [  FormsModule,
              CommonModule],
  providers: [ToastrService, BookingService],
  templateUrl: './adminlistbookings.component.html',
  styleUrl: './adminlistbookings.component.css'
})
export class AdminlistbookingsComponent implements OnInit{

  bookings = signal<BookingList[]>([]);
  // var to handle the images from backend - show them in frontend
  baseUrl = environment.endpointI;

  // Search Filters
  searchHouseCode = signal<string>('');
  searchOwner = signal<string>('');
  //searchTenant = signal<string>('');
  searchCity = signal<string>('');
  searchOwnerChecked = signal<string>('all');
  searchApprovalStatus = signal<string>('all');

  // Pagination Settings
  currentPage = signal<number>(1);
  itemsPerPage = 15; // Set limit to 15 items per view container

  // Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast =  inject(ToastrService);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly bookingService = inject(BookingService);
  private readonly cdr = inject(ChangeDetectorRef);
  // [SEO] Inject SeoService for standalone component metadata updates
  private readonly seo = inject(SeoService);

  constructor() {
    // [SEO] Keep metadata synced with this component's loaded bookings signal
    effect(() => {
      const items = this.bookings();
      const total = items.length;
      const canonicalUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/admindashboard`
          : '/admindashboard';

      this.seo.generateTags({
        title:
          total > 0
            ? `Admin Bookings Management (${total}) | RentHouse`
            : 'Admin Bookings Management | RentHouse',
        description:
          'Monitor tenant bookings, owner approvals, and booking records across rental properties.',
        keywords: 'admin bookings, lease reservations, booking approvals, rental administration',
        url: canonicalUrl,
      });
      this.seo.setCanonicalURL(canonicalUrl);
    });
  }

  ngOnInit(): void {
   
    if (typeof window !== 'undefined') {
      this.fetchAllBookings();
    //alert("Im at ownercreatehouse.component - line 55 - ngOnInit - this.OwnerId: " + this.OwnerId);
    }
  }

  public fetchAllBookings(): void {
    
    /******** block to get the data from backend (Begining) **************************************************/

    //alert("Estoy en listclass-component - line 74 - getDatahouse");
    
    this.bookingService.getAllBookingsDocuments().pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.bookings.set(Array.isArray(data) ? data : []);
        
      },
      error: () => {
        this.toast.error('Failed to load houses.');
      }
    });
    /******** block to get the data from backend (end) *******************************************************/
  }

  private normalizeText(value: unknown): string {
    return String(value ?? '').trim().toLowerCase();
  }

  // Reactive Computed Filter Pipeline
  /*filteredBookings = computed<BookingList[]>(() => {
    const codeQuery = this.normalizeText(this.searchHouseCode());
    const cityQuery = this.normalizeText(this.searchCity());
    const checkedQuery = this.normalizeText(this.searchOwnerChecked());
    const statusQuery = this.normalizeText(this.searchApprovalStatus());

    const hasCodeFilter = codeQuery !== '';
    const hasCityFilter = cityQuery !== '';
    const hasCheckedFilter = checkedQuery !== 'all';
    const hasStatusFilter = statusQuery !== 'all';

    return this.bookings().filter((booking) => {
      const houseCode = this.normalizeText(booking?.houseCode);
      const city = this.normalizeText(booking?.city);
      const approvalStatus = this.normalizeText(booking?.approvalStatus);
      const ownerChecked = this.normalizeText(booking?.ownerChecked);

      const matchCode = !hasCodeFilter || houseCode.includes(codeQuery);
      const matchCity = !hasCityFilter || city.includes(cityQuery);
      const matchChecked = !hasCheckedFilter || ownerChecked === checkedQuery;
      const matchStatus = !hasStatusFilter || approvalStatus === statusQuery;

      return matchCode && matchCity && matchChecked && matchStatus;
    });
  });*/

  // Reactive Computed Filter Pipeline
  filteredBookings = computed(() => {
    const codeQuery = (this.searchHouseCode() ?? '').toLowerCase().trim();
    const cityQuery = (this.searchCity() ?? '').toLowerCase().trim();

    return this.bookings().filter(house => {
      const houseCode = (house?.houseCode ?? '').toLowerCase();
      const city = (house?.city ?? '').toLowerCase();

      const matchCode = codeQuery === '' ? false : houseCode.includes(codeQuery);
      const matchCity = cityQuery === '' ? false : city.includes(cityQuery);

      return codeQuery === '' && cityQuery === '' ? true : matchCode || matchCity;
    });
  });

  // Debug effect to observe reactive updates
  private readonly _debug = effect(() => {
    const code = this.searchHouseCode();
    const city = this.searchCity();
    const total = this.bookings().length;
    const filtered = this.filteredBookings().length;
    const paginated = this.paginatedBookings().length;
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
  paginatedBookings = computed<BookingList[]>(() => {
    const startIndex = (this.currentPage() - 1) * this.itemsPerPage;
    return this.filteredBookings().slice(startIndex, startIndex + this.itemsPerPage);
  });

  totalPages = computed<number>(() => {
    return Math.ceil(this.filteredBookings().length / this.itemsPerPage) || 1;
  });

  // Action methods
  deleteBooking(houseCode: string): void {
    if(confirm(`Are you sure you want to delete booking for ${houseCode}?`)) {
      this.bookings.update(current => current.filter(b => b.houseCode !== houseCode));
    }
  }

  changePage(page: number): void {
    if(page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

}