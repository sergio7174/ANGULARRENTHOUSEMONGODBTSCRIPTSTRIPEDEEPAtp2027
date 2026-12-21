// renthouseappsignals/src/app/components/owner/ownermainpage/ownermainpagesecright/ownermainpagesecright.component.ts
import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../services/auth/auth.service';
import { HouseService } from '../../../../services/house/house.service';
import { BookingService } from '../../../../services/booking/booking.service';
//import { TenantService } from '../../../services/tenant/tenant.service'; // Structural Service for Rents
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../../shared/environment/environments';
import { FormsModule } from '@angular/forms'; // Added for search inputs
import { OwnerBooking } from '../../../../shared/interfaces/booking/booking';
import { SeoService } from '../../../../services/seo/seo.service';

@Component({
  selector: 'app-ownermainpagesecright',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [HouseService, ToastrService],
  templateUrl: './ownermainpagesecright.component.html',
  styleUrl: './ownermainpagesecright.component.css'
})
export class OwnermainpagesecrightComponent implements OnInit {
  // Titles required by specifications
  public mainDashboardTitle: string = 'Owner Dashboard';
  public catalogTitle: string = 'List of Houses for renting';
  public rentedTitle: string = 'List of rented houses';

  public baseUrl: string = environment.endpointI;
  public ownerId: any = "";
  
  // Data Collections (MongoDB Ingestion)
  public availableHouses: any[] = [];
  public bookedtruehouses: OwnerBooking[] = [];

  public dataHouseupdatedbooked: any;
  public mensajebackendupdatedbooked: any;
  public editedhouseupdatedbooked: any;
  public bookedownerChecked: any;

  // Pagination parameters
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalItems: number  | null = 0;
  public isEmptyState = true;
  
  // Fallback image context
  //public defaultHouseImage: string = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80';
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
    private router: Router,
  ) {}

  ngOnInit(): void {
    // [SEO] Set initial dashboard metadata before booked/rented owner listings load
    this.updateOwnerBookingsSeo(0);

    if (typeof window !== 'undefined') {
      this.ownerId = this.authService.userId();
      //alert("Im at tenant main page sec right component- line 73 - ownerId - ngOnInit : " + this.ownerId);
      this.loadHousesByOwnerId();
    }
  }

  // [SEO] Refresh metadata with this component's booked/rented owner bookings
  private updateOwnerBookingsSeo(bookedCount: number, firstHouse?: OwnerBooking): void {
    const canonicalUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/ownerdashboard`
        : '/ownerdashboard';

    const leadImage = firstHouse
      ? this.getHouseImageUrl((firstHouse as { image?: string }).image)
      : this.defaultHouseImage;

    this.seo.generateTags({
      title:
        bookedCount > 0
          ? `${this.rentedTitle} (${bookedCount}) | ${this.mainDashboardTitle}`
          : `${this.mainDashboardTitle} | RentHouse`,
      description:
        'Review tenant bookings, approve rental requests, and manage booked or rented properties.',
      keywords: 'owner bookings, approve rental requests, booked properties, property management',
      image: leadImage,
      url: canonicalUrl,
    });
    this.seo.setCanonicalURL(canonicalUrl);
  }

  public loadHousesByOwnerId(): void {
    // Queries properties matching current Tenant token payload criteria
    this.bookingService.getRentedHousesByOwnerId(this.ownerId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          this.bookedtruehouses = Array.isArray(res?.ownerbooking) ? res.ownerbooking : [];
          this.totalItems = res?.total ?? this.bookedtruehouses.length;
          this.isEmptyState = this.bookedtruehouses.length > 0;

          // [SEO] Update tags once booked/rented owner bookings finish loading
          this.updateOwnerBookingsSeo(this.bookedtruehouses.length, this.bookedtruehouses[0]);
        },
        error: (err) => {
          console.error('Error fetching rented profile', err);
          this.bookedtruehouses = [];
          this.totalItems = 0;
          this.isEmptyState = false;
          this.toast.error('Failed to load rented houses.');
        }
      });
  }

  public changeMaintReqStatus(houseId: string, status: string): void {
    const maintenaceRequestStatus = status;

    const houseData = {
      houseId: houseId,
      maintenaceRequestStatus: maintenaceRequestStatus
    };
  }

  // New Search Fields
  public searchQuery: string = '';
  public maxPrice: number = 100000;
  public minRooms: number = 0;

  // Filtered Logic
  get filteredHouses() {
    return this.bookedtruehouses.filter(house => {
      const matchesCity = (house.city ?? '').toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesPrice = house.RentPrice !== undefined && house.RentPrice <= this.maxPrice;

      return matchesCity && matchesPrice;
    });
  }

  // Update pagination to use filtered list
  get paginatedRentedHousesByOwnerId() {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredHouses.slice(startIndex, startIndex + this.itemsPerPage);
  }

  isApproved(status?: string): boolean {
    return status?.toLowerCase() === 'approved';
  }

  isNotApplied(status?: string): boolean {
    return status?.toLowerCase() === 'notapplied';
  }

  getHouseImageUrl(image?: string): string {
    if (!image?.trim()) {
      return this.defaultHouseImage;
    }

    const normalized = image.replace(/\\/g, '/').replace(/^\/+/, '');
    if (/^https?:\/\//i.test(normalized)) {
      return normalized;
    }

    const uploadsIndex = normalized.lastIndexOf('uploads/');
    const relativePath = uploadsIndex >= 0
      ? normalized.slice(uploadsIndex + 'uploads/'.length)
      : normalized;

    return `${this.baseUrl}uploads/${relativePath}`;
  }

  // function to change the ownerChecked status
  ChangeHouseCheckedStatus(houseId: string, RentPrice: any): void {
    const OwnerChecked = true;
    const ApprovalStatus = 'approved';
    const houseData = {
      houseId: houseId,
      OwnerChecked: OwnerChecked,
      approvalStatus: ApprovalStatus,
      RentPrice: RentPrice
    };

    this.bookingService.ChangeHouseCheckedStatus(houseData)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          if (res && res.updatedHousebookedownerChecked) {
            this.bookedownerChecked = res.updatedHousebookedownerChecked;
            this.bookedownerChecked = Array.isArray(res?.updatedHousebookedownerChecked) ? res.updatedHousebookedownerChecked : [];
            this.totalItems = this.bookedownerChecked.length;
            //alert("Im at rented houses - line 88 - bookedtruehouses.length - ngOnInit : " + this.bookedtruehouses.length);
          }
        },
        error: (err) => {
          console.error('Error fetching rented profile - line 95' + err);
          // this to show the message for an empty list to show
          this.isEmptyState = false;
        }
      });
  }
}