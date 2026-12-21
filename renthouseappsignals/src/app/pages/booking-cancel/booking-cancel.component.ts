// src/app/pages/booking-cancel/booking-cancel.component.ts
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-booking-cancel',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './booking-cancel.component.html',
  styleUrl: './booking-cancel.component.css'
})
export class BookingCancelComponent {

  private readonly route = inject(ActivatedRoute);
  readonly bookingId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('booking_id'),
  );

}
