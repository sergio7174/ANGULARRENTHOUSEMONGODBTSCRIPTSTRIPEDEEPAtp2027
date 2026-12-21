// renthouseappsignals/src/app/components/owner/ownermainpage/ownermainpagesecleft/ownermainpagesecleft.component.ts
import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../services/auth/auth.service';
import { HouseService } from '../../../../services/house/house.service';
import { BookingService } from '../../../../services/booking/booking.service';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../../shared/environment/environments';
import { FormsModule } from '@angular/forms'; // Added for search inputs
import { House } from '../../../../shared/interfaces/house/house';
import { SeoService } from '../../../../services/seo/seo.service';

@Component({
  selector: 'app-ownermainpagesecleft',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [HouseService, ToastrService],
  templateUrl: './ownermainpagesecleft.component.html',
  styleUrl: './ownermainpagesecleft.component.css'
})
export class OwnermainpagesecleftComponent implements OnInit {

  // Titles required by specifications
  public mainDashboardTitle: string = 'Tenant Dashboard';
  public catalogTitle: string = 'List Houses for renting';
  public rentedTitle: string = 'List Houses Rented';

  public baseUrl: string = environment.endpointI;
  public ownerId = "";
  
  // Data Collections (MongoDB Ingestion)
  public availableHouses: House[] = [];
  public rentedHouses: any[] = [];

  public dataHouseupdatedbooked: any
  public mensajebackendupdatedbooked: any
  public editedhouseupdatedbooked: any
  public isEmptyState = true;

  // Pagination parameters
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalItems: number = 0;

  // Fallback image context
  public defaultHouseImage: string = '/images/mainownerpage/background.jpg';

  // Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastrService);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  // [SEO] Inject SeoService for standalone component metadata updates
  private readonly seo = inject(SeoService);

  constructor(
    private houseService: HouseService,
    private bookingService: BookingService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // [SEO] Set initial metadata before data loads
    this.updateOwnerAvailableSeo(0);

    if (typeof window !== 'undefined') {
      this.ownerId = this.authService.userId();
      this.loadBookedFalseHouses();
    }
  }

  // [SEO] Refresh metadata using this component's available owner listings
  private updateOwnerAvailableSeo(availableCount: number, firstImage?: string): void {
    const canonicalUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/ownerdashboard`
        : '/ownerdashboard';

    this.seo.generateTags({
      title:
        availableCount > 0
          ? `${this.catalogTitle} (${availableCount}) | Owner Dashboard`
          : `${this.catalogTitle} | Owner Dashboard`,
      description:
        'View and filter unbooked rental properties listed under your owner account.',
      keywords: 'owner properties, unbooked rentals, property management, real estate listings',
      image: firstImage || this.defaultHouseImage,
      url: canonicalUrl,
    });
    this.seo.setCanonicalURL(canonicalUrl);
  }

  public loadBookedFalseHouses(): void {
    // Queries the backend for accessible elements (available for renting)
    this.houseService.getHousesByOwnerBfalse(this.ownerId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.availableHouses = res.availableHousesRaw ?? [];
          this.totalItems = this.availableHouses.length;
          this.isEmptyState = this.availableHouses.length > 0;

          // [SEO] Update metadata once availableHouses is populated
          const leadHouse = this.availableHouses[0] as { image?: string } | undefined;
          this.updateOwnerAvailableSeo(this.availableHouses.length, leadHouse?.image);
        },
        error: (err) => {
          console.error(err);
          this.toast.error('Failed to load available catalog from MongoDB');
          // this to show the message for an empty list to show
          this.isEmptyState = false;
        }
      });
  }

  // New Search Fields
  public searchQuery: string = '';
  public maxPrice: number = 100000;
  public minRooms: number = 0;

  // Filtered Logic
  get filteredHouses() {
    return this.availableHouses.filter(house => {
      const matchesCity = house.city.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesPrice = house.RentPrice <= this.maxPrice;
      const matchesRooms = house.totalRooms >= this.minRooms;
      return matchesCity && matchesPrice && matchesRooms;
    });
  }

  // Frontend Pagination Logic Math calculations
  get paginatedAvailableHouses() {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredHouses.slice(startIndex, startIndex + this.itemsPerPage);
  }

  public changePage(page: number): void {
    this.currentPage = page;
  }

  get totalPages(): number {
    return Math.ceil(this.totalItems / this.itemsPerPage);
  }
}