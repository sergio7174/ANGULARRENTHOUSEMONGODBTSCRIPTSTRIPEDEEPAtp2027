// renthouseappsignals/src/app/components/tenant/tenantmainpage/tenantmainpagesecleft/tenantmainpagesecleft.component.ts
import { Component, inject, OnInit, DestroyRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../services/auth/auth.service';
import { HouseService } from '../../../services/house/house.service';
import { BookingService } from '../../../services/booking/booking.service';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../shared/environment/environments';
import { FormsModule } from '@angular/forms'; // Added for search inputs
import { SeoService } from '../../../services/seo/seo.service';

@Component({
  selector: 'app-tenantmainpagesecleft',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [HouseService, ToastrService],
  templateUrl: './tenantmainpagesecleft.component.html',
  styleUrl: './tenantmainpagesecleft.component.css'
})
export class TenantmainpagesecleftComponent implements OnInit {
  // Titles required by specifications
  public mainDashboardTitle: string = 'Tenant Dashboard';
  public catalogTitle: string = 'List Houses for renting';
  public rentedTitle: string = 'List Houses Rented';

  public baseUrl: string = environment.endpointI;
  public tenantId: any = "";
  public tenantName: any = "";
  public tenantEmail: any = "";
  
  // Data Collections (MongoDB Ingestion)
  public availableHouses: any[] = [];
  public rentedHouses: any[] = [];
  // for getting house details
  public houseDetails: any;
  public fbownerId: any;   
  public fbhouseCode: any;
  public fbstate: any;    
  public fbcity: any;    
  public fbstreet: any;   
  public fbimage: any;    
  public fbrentPrice: any;

  public dataHouseupdatedbooked: any
  public mensajebackendupdatedbooked: any
  public editedhouseupdatedbooked: any
  public isEmptyState = true;

  // Pagination parameters
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalItems: number = 0;

  // Fallback image context
  //public defaultHouseImage: string = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80';
  public defaultHouseImage: string = './images/mainownerpage/ownerimage01.png';
  // Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastrService);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);

  // [SEO] Inject SeoService via inject()—works in any standalone component without NgModule imports.
  private readonly seo = inject(SeoService);

  constructor(
    private houseService: HouseService,
    private bookingService: BookingService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    // [SEO] Set baseline metadata immediately on component init (especially important for SSR/initial load).
    // For a private dashboard route, keep canonicalPath on its route and avoid indexing sensitive user views;
    // for a public catalog/detail component, swap canonicalPath to '/houses' or `/houses/${id}`.
    this.updateComponentSeo(0);

    if (typeof window !== 'undefined') {
      this.tenantId = this.authService.userId();
      this.tenantName = this.authService.userName();
      this.tenantEmail = this.authService.userEmail();

      //alert("Im at tenant main page - line 76 - tenantId - ngOnInit : " + this.tenantId);
      this.loadAvailableHouses();
    }
  }

  // [SEO] Helper method so any component can refresh title, description, OG tags, and canonical link
  // whenever its component data changes (for example, after an API response arrives).
  private updateComponentSeo(availableCount: number, firstHouseImage?: string): void {
  this.seo.generateTags({
  title:
    availableCount > 0
      ? `${this.mainDashboardTitle} (${availableCount} Available) | RentHouse`
      : `${this.mainDashboardTitle} | RentHouse`,
  description:
    'Browse available rental houses, filter by city, price, and rooms, and initiate owner-approved bookings.',
  keywords: 'rental houses, apartments, lease booking, property catalog',
  image: firstHouseImage || this.defaultHouseImage,
  url: 'http://localhost:4200/tenantdashboard',
});
this.seo.setCanonicalURL('http://localhost:4200/tenantdashboard');
  
  }

  public loadAvailableHouses(): void {
    // Queries the backend for accessible elements (available for renting)
    //alert("Im at tenant main page sec left - line 78 - loadAvailableHouses- tenantId - ngOnInit : " + this.tenantId);
    this.houseService.getAvailableHousesBookedFalse()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          if (res && res.houses) {
            this.availableHouses = res.houses;
            this.totalItems = this.availableHouses.length;

            // [SEO] Re-run setMetadata() with live component data once houses finish loading.
            // In another component (e.g., property detail or owner catalog), pass that component's own data here.
            const leadImage = this.availableHouses[0]?.image || this.defaultHouseImage;
            this.updateComponentSeo(this.availableHouses.length, leadImage);

            //alert("Estoy en tenantmainpagesecleft.component.ts - line 91 - availableHouses.length: "+ this.availableHouses.length);
          }
        },
        error: (err) => {
          console.error(err);
          this.toast.error('Failed to load available catalog from MongoDB');
          // this to show the message for an empty list to show
          this.isEmptyState = false;
        }
      });
  }

  // Navigation utilities requested by architectural blueprints
  public rentHouse( houseId: string, 
                    ownerId: string, 
                    houseCode: string, 
                    state: string, 
                    city: string, 
                    street: string, 
                    image: string, 
                    RentPrice: number,
                    ownerfullname: string,
                    owneremail:string): void {
   
      /*alert("Im at tenant main page - line 96 - houseId : " + houseId);
      alert("Im at tenant main page - line 97 - RentPrice : " + RentPrice);
      alert("Im at tenant main page - line 98 - ownerId : " + ownerId);
      alert("Im at tenant main page - line 99 - image : " + image);
      alert("Im at tenant main page - line 100 - street : " + street);
      alert("Im at tenant main page - line 101 - state : " + state);
      alert("Im at tenant main page - line 102 - city : " + city);
      alert("Im at tenant main page - line 103 - houseCode : " + houseCode); */
 
      // Builds the payload for the booking service
      const payload = {
        houseId: houseId,
        tenantId: this.tenantId,
        tenantfullname: this.tenantName,
        tenantemail: this.tenantEmail,
        ownerId: ownerId,
        ownerfullname: ownerfullname,
        owneremail: owneremail,
        houseCode: houseCode,
        state: state,
        city: city,
        street: street,
        image: image,
        RentPrice: RentPrice,
      };
   //   this.bookingService.createBooking(payload), create the booking document
    this.bookingService.createBooking(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          this.toast.success('Lease agreement initiated successfully');
          this.loadAvailableHouses();
        },
        error: (err) => this.toast.error('Transaction could not be completed')
      });
    // update the house with booked = true
    // 
    const payloadupdateHouse = { booked: true }

    this.houseService.edithouseupdatebooked(payloadupdateHouse, houseId).pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
          this.dataHouseupdatedbooked = response;
          this.mensajebackendupdatedbooked = this.dataHouseupdatedbooked.message;
          this.editedhouseupdatedbooked = this.dataHouseupdatedbooked.updatedHouse;
      }
    }) 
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