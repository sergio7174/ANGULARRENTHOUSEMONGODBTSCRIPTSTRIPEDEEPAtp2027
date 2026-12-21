// renthouseappsignals/src/app/services/dashboard/dashboard.service.ts
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { DashboardStats } from '../../shared/interfaces/dashboard/dashboard';
import { House} from '../../shared/interfaces/house/house';
import { Booking} from '../../shared/interfaces/booking/booking';
import { MaintenanceRequest} from '../../shared/interfaces/maintenancereq/maintenance-request';
import { environment } from '../../shared/environment/environments';

@Injectable({
  providedIn: 'root'
})

export class DashboardService {

 private http = inject(HttpClient);
  private readonly apiUrl = `${environment.endpoint}/api/metrics`;

  getMetrics(): Observable<DashboardStats> {
    return this.http.get<{ success: boolean, data: DashboardStats }>(this.apiUrl).pipe(
      map(response => response.data)
    );
  }
  // function to get the latest created houses
  getLatestCreated(): Observable<House[]> {
    return this.http.get<{ success: boolean; data: House[] }>(`${this.apiUrl}/latest-created`).pipe(
      map(res => res.data)
    );
  }
  // function to get the latest booked houses
  getLatestBooked(): Observable<Booking[]> {
    return this.http.get<{ success: boolean; data: Booking[] }>(`${this.apiUrl}/latest-booked`).pipe(
      map(res => res.data)
    );
  }
// function to get the latest maintenance requests
  getLatestRequests(): Observable<MaintenanceRequest[]> {
    return this.http.get<{ success: boolean; data: MaintenanceRequest[] }>(`${this.apiUrl}/latest-maintenance`).pipe(
      map(res => res.data)
    );
  }

// function to get the latest maintenance requests
getallMaintenanceRequests(): Observable<MaintenanceRequest[]> {
  return this.http.get<{ success: boolean; data: MaintenanceRequest[] }>(`${this.apiUrl}/all-maintenance-request`).pipe(
    map(res => res.data)
  );
}

}