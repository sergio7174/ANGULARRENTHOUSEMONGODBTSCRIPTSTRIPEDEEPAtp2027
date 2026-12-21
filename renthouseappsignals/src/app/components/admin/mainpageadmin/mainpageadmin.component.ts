import { Component, OnInit, inject,  DestroyRef, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { HouseService } from '../../../services/house/house.service';
import { AuthService } from '../../../services/auth/auth.service';
import { BookingService } from '../../../services/booking/booking.service';
import { DashboardService } from '../../../services/dashboard/dashboard.service';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../shared/environment/environments';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DashboardStats } from '../../../shared/interfaces/dashboard/dashboard';
import { HouseItem } from '../../../shared/interfaces/house/house-item';
import { MaintenanceRequestItem } from '../../../shared/interfaces/maintenancereq/maintenance-request-item';

import { KpimatrixsectionComponent } from './kpimatrixsection/kpimatrixsection.component';
import { RecentlyAddedBookingsComponent } from './recently-added-bookings/recently-added-bookings.component';
import { MaintReqPipelineComponent } from './maint-req-pipeline/maint-req-pipeline.component';

@Component({
  selector: 'app-mainpageadmin',
  standalone: true,
  imports: [ CommonModule,
             KpimatrixsectionComponent, 
             RecentlyAddedBookingsComponent,
             MaintReqPipelineComponent,
            ],
  providers: [ToastrService, AuthService, HouseService],
  templateUrl: './mainpageadmin.component.html',
  styleUrl: './mainpageadmin.component.css'
})
export class MainpageadminComponent implements OnInit {

  // var to handle the images from backend - show them in frontend
  baseUrl = environment.endpointI;

  // Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast =  inject(ToastrService);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  private readonly houseService = inject(HouseService);
  private readonly bookingService = inject(BookingService);
  private readonly dashboardService = inject(DashboardService);
  private http = inject(HttpClient);

  // vars to handle the houses data and the pagination of the houses
  Datahouse:any = [];
  AllHousesNumber:number=0;

  //public allHouses: HouseItem[] = [];
  public allHouses: HouseItem[] = [];
  public displayedHouses: HouseItem[] = [];
  public maintenanceRequests: MaintenanceRequestItem[] = [];
  public isLoading: boolean = false;

  public housePage: number = 1;
  public readonly itemsPerPage: number = 9; // 3 items/line * 3 rows = 9 items max per page view
  public totalHousePages: number = 1;

  // Angular Signals for state management
  stats = signal<DashboardStats | null>(null);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.fetchDashboardHouseData();
    //this.fetchDashboardBookingData();
  }

// function to get all the information from the house collection
  private fetchDashboardHouseData(): void {

    this.loading.set(false);
    this.updateHousePagination();
  }

    
  private updateHousePagination(): void {
    this.totalHousePages = Math.ceil(Math.min(this.allHouses.length, 10) / this.itemsPerPage) || 1;
    const startIndex = (this.housePage - 1) * this.itemsPerPage;
    const endBoundary = Math.min(startIndex + this.itemsPerPage, 10); // Capped hard at 10 items limit
    this.displayedHouses = this.allHouses.slice(startIndex, endBoundary);
  }

  public changeHousePage(newPage: number): void {
    if (newPage >= 1 && newPage <= this.totalHousePages) {
      this.housePage = newPage;
      this.updateHousePagination();
    }
  }

  public getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'Pending': return 'maint-status-pending';
      case 'In progress': return 'maint-status-progress';
      case 'Completed': return 'maint-status-completed';
      default: return 'maint-status-default';
    }
  }

  public manageRequest(request: MaintenanceRequestItem): void {
    console.log('Inspecting operational log mapping context for:', request.houseCode);
  }

}