import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../shared/environment/environments';

export interface CheckoutSessionResponse {
  url: string | null;
  sessionId: string;
}

@Injectable({
  providedIn: 'root'
})
export class CheckoutService {

 private readonly http = inject(HttpClient);

  readonly loadingBookingId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  async startCheckout(bookingId: string): Promise<void> {
    this.errorMessage.set(null);
    this.loadingBookingId.set(bookingId);

    alert("Im at checkout.service - line 25 - bookingId: " + bookingId);
    try {
      const res = await firstValueFrom(
        this.http.post<CheckoutSessionResponse>(
          `${environment.endpoint}/api/payments/create-checkout-session`,
          { bookingId },
        ),
      );

      if (!res.url) {
        throw new Error('Stripe did not return a checkout URL');
      }

      window.location.assign(res.url);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to start Stripe checkout';
      this.errorMessage.set(message);
      throw err;
    } finally {
      this.loadingBookingId.set(null);
    }
  }
}
