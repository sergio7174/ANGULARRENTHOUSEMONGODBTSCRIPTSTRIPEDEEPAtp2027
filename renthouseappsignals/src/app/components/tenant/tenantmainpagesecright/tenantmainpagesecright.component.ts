// renthouseappsignals/src/app/components/tenant/tenantmainpage/tenantmainpagesecright/tenantmainpagesecright.component.ts
import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../services/auth/auth.service';
import { HouseService } from '../../../services/house/house.service';
import { BookingService } from '../../../services/booking/booking.service';
//import { TenantService } from '../../../services/tenant/tenant.service'; // Structural Service for Rents
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../shared/environment/environments';
import { FormsModule } from '@angular/forms'; // Added for search inputs;
import { FormGroup, Validators, FormControl, ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { CheckoutService } from '../../../services/payments/checkout.service';
import { SeoService } from '../../../services/seo/seo.service';

@Component({
  selector: 'app-tenantmainpagesecright',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  providers: [HouseService, ToastrService],
  templateUrl: './tenantmainpagesecright.component.html',
  styleUrl: './tenantmainpagesecright.component.css'
})
export class TenantmainpagesecrightComponent implements OnInit {
  // Titles required by specifications
  public mainDashboardTitle: string = 'Tenant Dashboard';
  public catalogTitle: string = 'List of Houses for renting';
  public rentedTitle: string = 'List of rented houses';

  public baseUrl: string = environment.endpointI;
  public tenantId: any = "";
  
  // Data Collections (MongoDB Ingestion)
  public availableHouses: any[] = [];
  public rentedHouses: any[] = [];
  // for getting house details
  public houseDetails: any;
  
  public dataHouseupdatedbooked: any
  public mensajebackendupdatedbooked: any
  public editedhouseupdatedbooked: any
  // Maintenance Request Form
  public maintenanceReqForm!: FormGroup;
  public showMaintenanceRequestinput: boolean = false;

  // Pagination parameters
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalItems: number  | null = 0;
  public isEmptyState = true;
  
  // vars to handle the maintenance request
  public bookingdata:any = {};
  public mensajeBackend: any;
  public editedhouse: any;

  // Fallback image context
  //public defaultHouseImage: string = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80';
  public defaultHouseImage: string = 'images/mainownerpage/ownerimage01.png';

  // Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastrService);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  protected readonly checkout = inject(CheckoutService);
  // [SEO] Inject SeoService using its actual directory path (services/se0/seo.service)
  private readonly seo = inject(SeoService);

  constructor(
    private houseService: HouseService,
    private bookingService: BookingService,
    private router: Router,
    private fb: FormBuilder,
  ) {}

  ngOnInit(): void {
    // [SEO] Set initial dashboard metadata on init
    this.updateRentedSeo(0);

    if (typeof window !== 'undefined') {
      this.tenantId = this.authService.userId();
      //alert("Im at tenant main page sec right component- line 73 - tenantId - ngOnInit : " + this.tenantId);
      this.loadRentedHouses();
      this.MaintenanceReqCreateForm();
    }
  }

  // [SEO] Refresh metadata with this component's rented houses count and lead image
  private updateRentedSeo(rentedCount: number, firstImage?: string): void {
    const canonicalUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/tenantdashboard`
        : '/tenantdashboard';

    this.seo.generateTags({
      title:
        rentedCount > 0
          ? `${this.rentedTitle} (${rentedCount}) | ${this.mainDashboardTitle}`
          : `${this.mainDashboardTitle} | RentHouse`,
      description:
        'Manage your active rented properties, submit maintenance requests, and pay approved bookings via Stripe.',
      keywords: 'rented properties, tenant bookings, maintenance requests, stripe rent payment',
      image: firstImage || this.defaultHouseImage,
      url: canonicalUrl,
    });
    this.seo.setCanonicalURL(canonicalUrl);
  }

  private MaintenanceReqCreateForm(): void {
    this.maintenanceReqForm = this.fb.group({
      maintenaceRequest: ['', [Validators.required]],
    });
  }

  // for stripe payments
  async onPayBooking(bookingId: string): Promise<void> {
    try {
      alert("Im at tenantmainpagesecright - line 97 - onPayBooking");
      alert("Im at tenantmainpagesecright - line 97 - onPayBooking - bookingId: " + bookingId);

      await this.checkout.startCheckout(bookingId);
    } catch {
      // Error signal is already populated for template display
    }
  }

  public loadRentedHouses(): void {
    // Queries properties matching current Tenant token payload criteria
    this.bookingService.getRentedHousesByTenantId(this.tenantId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          const responseData = res?.data ?? res;
          const bookings =
            responseData?.Bookings ??
            responseData?.bookings ??
            responseData?.tenantbooking ??
            responseData;

          this.rentedHouses = Array.isArray(bookings) ? bookings : [];
          this.totalItems = this.rentedHouses.length;
          this.isEmptyState = this.rentedHouses.length > 0;

          // [SEO] Update tags once rented bookings finish loading
          const leadImage = this.rentedHouses[0]?.image || this.defaultHouseImage;
          this.updateRentedSeo(this.rentedHouses.length, leadImage);
        },
        error: (err) => {
          console.error('Error fetching rented profile - line 95' + err);
          // this to show the message for an empty list to show
          this.isEmptyState = false;
        }
      });
  }

  public openMaintenanceRequest(houseId: string): void {
    this.showMaintenanceRequestinput = true;
  }

  public closeMaintenanceRequest(): void {
    //alert("Im at tenantmainpagesecright.component.ts - line 120 - closeMaintenanceRequest" + this.showMaintenanceRequestinput);
    this.showMaintenanceRequestinput = !this.showMaintenanceRequestinput;
    alert("Im at tenantmainpagesecright.component.ts - line 122 - closeMaintenanceRequest" + this.showMaintenanceRequestinput);
  }

  public onSubmit(houseId: any): void {
    //alert("Estoy en tenantmainpagesecright.component.ts - line 123 - onSubmit");
    if (this.maintenanceReqForm.invalid) {
      this.markFormGroupTouched(this.maintenanceReqForm);
      return;
    }

    const Id = houseId;
    const postData = { ...this.maintenanceReqForm.value };

    /************* new block  ****************************************/

    this.bookingService.putMaintenanceReqCreate(Id, postData).pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.bookingdata = response;
        this.mensajeBackend = this.bookingdata.message;
        this.editedhouse = this.bookingdata.maintenaceRequestCreated;

        //alert("Estoy en Class.component - line 199 - this.mensajeBackend:  "+this.mensajeBackend);
        /*alert("Estoy en Class.component - line 125 - this.newClass:  "
           +this.newClass);*/

        if (!this.editedhouse) {
          if (this.mensajeBackend) {
            this.toast.error(this.mensajeBackend);
          }
        }

        if (this.editedhouse) {
          this.toast.success('House Edited successfully');

          // reset form: ClassForm
          this.maintenanceReqForm.reset();

          // go to /createClass page
          this.router.navigateByUrl('/tenantdashboard/Ownercreatehouse', { skipLocationChange: true })// first I go to /home
            .then(() => this.router.navigate(['/tenantdashboard/'])); // then I go to /createClass page

          console.log(response);
        }
      },
      error: (err) => {
        console.log(err);
        this.toast.error('Something went wrong');
      },
    });

    /************* end of the new block ******************************/
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if ((control as any).controls) {
        this.markFormGroupTouched(control as FormGroup);
      }
    });
  }

  // New Search Fields
  public searchQuery: string = '';
  public maxPrice: number = 100000;
  public minRooms: number = 0;

  // Filtered Logic
  get filteredHouses() {
    return this.rentedHouses.filter(house => {
      const matchesCity = house.city.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesPrice = house.RentPrice <= this.maxPrice;

      return matchesCity && matchesPrice;
    });
  }

  // Update pagination to use filtered list
  get paginatedAvailableHouses() {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.filteredHouses.slice(startIndex, startIndex + this.itemsPerPage);
  }
}