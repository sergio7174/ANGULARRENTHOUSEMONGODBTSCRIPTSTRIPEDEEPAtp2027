// renthouseappsignals/src/app/components/admin/mainpageadmin/kpimatrixsection/kpimatrixsection.component.ts
import { Component, OnInit, inject,  DestroyRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { HouseService } from '../../../../services/house/house.service';
import { AuthService } from '../../../../services/auth/auth.service';
import { BookingService } from '../../../../services/booking/booking.service';
import { DashboardService } from '../../../../services/dashboard/dashboard.service';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../../shared/environment/environments';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DashboardStats } from '../../../../shared/interfaces/dashboard/dashboard';


@Component({
  selector: 'app-kpimatrixsection',
  standalone: true,
  imports: [CommonModule],
  providers: [ToastrService, AuthService, HouseService],
  templateUrl: './kpimatrixsection.component.html',
  styleUrl: './kpimatrixsection.component.css'
})
export class KpimatrixsectionComponent implements OnInit {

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
  public Datahouse:any = [];
  public AllHousesNumber:number=0;
  public isLoading: boolean = false;


  // Angular Signals for state management
  stats = signal<DashboardStats | null>(null);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.fetchDashboardHouseData();
    this.fetchDashboardBookingData();
  }

// function to get all the information from the house collection
  private fetchDashboardHouseData(): void {

  //this.isLoading = true;
   this.loading.set(true);

   this.houseService.getAllHouses().pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response: any[]) => {
                    this.Datahouse = response;
                    this.AllHousesNumber = Array.isArray(response) ? response.length : 0;},
      error: () => {
        this.toast.error('Failed to load houses.');
        //this.isLoading = false;
         this.loading.set(false);
      }
    });
  }

// function to get all the information from the booking collection
 private fetchDashboardBookingData(): void {
   this.dashboardService.getMetrics().subscribe({
      next: (data) => {
        this.stats.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error(err);
        this.error.set('Failed to load dashboard metrics.');
        this.loading.set(false);
      }
    });
  }
}
