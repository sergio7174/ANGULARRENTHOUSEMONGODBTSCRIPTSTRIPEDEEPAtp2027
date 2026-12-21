import { Component, OnInit, inject,  DestroyRef, OnDestroy, signal } from '@angular/core';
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
import { HouseItem } from '../../../../shared/interfaces/house/house-item';
import { MaintenanceRequest } from '../../../../shared/interfaces/maintenancereq/maintenance-request';

@Component({
  selector: 'app-maint-req-pipeline',
  standalone: true,
  imports: [CommonModule],
  providers: [ToastrService, AuthService, HouseService, DashboardService],
  templateUrl: './maint-req-pipeline.component.html',
  styleUrl: './maint-req-pipeline.component.css'
})
export class MaintReqPipelineComponent implements OnInit {

// Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast =  inject(ToastrService);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  private readonly houseService = inject(HouseService);
  private readonly bookingService = inject(BookingService);
  private readonly dashboardService = inject(DashboardService);
  private http = inject(HttpClient);

  // Angular 19 Signals for responsive state management
  requests = signal<MaintenanceRequest[]>([]);
  loading = signal<boolean>(true);

  ngOnInit(): void {
    this.loadMaintenanceRequests();

  }

public loadMaintenanceRequests(): void {
   this.dashboardService.getLatestRequests().pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.requests.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Could not load maintenance logs.');
        this.loading.set(false);
      }
    });
  }

  public manageRequest(request: MaintenanceRequest): void {
    console.log('Inspecting operational log mapping context for:', request.houseCode);
  }

    public getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'pending': return 'maint-status-pending';
      case 'in progress': return 'maint-status-progress';
      case 'completed': return 'maint-status-completed';
      default: return 'maint-status-default';
    }
  }


}
