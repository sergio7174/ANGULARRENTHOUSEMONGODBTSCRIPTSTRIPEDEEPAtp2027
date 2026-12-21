// src/app/pages/booking-success/booking-success.component.ts
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-booking-success',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './booking-success.component.html',
  styleUrl: './booking-success.component.css'
})
export class BookingSuccessComponent {

  private readonly route = inject(ActivatedRoute);
  readonly sessionId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('session_id'),
  );

}
