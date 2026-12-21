import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BookingService } from '../../../../services/booking/booking.service';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../../services/auth/auth.service';

@Component({
  selector: 'app-tenantaccountpage',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tenantaccountpage.component.html',
  styleUrl: './tenantaccountpage.component.css'
})
export class TenantaccountpageComponent implements OnInit {

  public tenantId: any = "";
  public rentedHouses: any[] = [];
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  
  // Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  private bookingService = inject(BookingService);
  private toast = inject(ToastrService);

  ngOnInit() { if (typeof window !== 'undefined') {
      this.tenantId = this.authService.userId();
      //alert("Im at tenant main page - line 58 - tenantId - ngOnInit : " + this.tenantId);
      this.loadBookedHouses();
  } }

  // function to load the booked houses for the tenant
  loadBookedHouses() {
    this.bookingService.getRentedHousesByTenantId(this.tenantId).subscribe({
      next: (res: any) => {
        this.rentedHouses = Array.isArray(res?.Bookings) ? res.Bookings : [];
      },
      error: () => this.toast.error('Error fetching data from server')
    });
  }

  // Financial Calculations
  get totalMonthlyPayment() {
    return this.rentedHouses.reduce((acc, house) => acc + (house.RentPrice || 0), 0);
  }

  get totalHouses() { return this.rentedHouses.length; }

  // Pagination Logic
  get paginatedHouses() {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.rentedHouses.slice(start, start + this.itemsPerPage);
  }

  generateReport() { window.print(); }
}
