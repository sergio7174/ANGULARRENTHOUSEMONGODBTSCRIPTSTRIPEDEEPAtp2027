// Path: renthouseappsignals/src/app/core/observability/client-logger.service.ts
import { ErrorHandler, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

export interface ClientLogPayload {
  level: 'info' | 'warn' | 'error';
  message: string;
  context?: string;
  requestId?: string;
  route?: string;
  error?: unknown;
}

@Injectable({ providedIn: 'root' })
export class ClientLoggerService {
  private readonly router = inject(Router);

  log(payload: ClientLogPayload): void {
    const entry = {
      timestamp: new Date().toISOString(),
      level: payload.level,
      context: payload.context ?? 'app',
      requestId: payload.requestId ?? sessionStorage.getItem('lastRequestId') ?? 'n/a',
      route: payload.route ?? this.router.url,
      message: payload.message,
      stack: payload.error instanceof Error ? payload.error.stack : undefined,
    };

    if (payload.level === 'error') {
      console.error('[RentHouse:Client]', entry, payload.error ?? '');
    } else if (payload.level === 'warn') {
      console.warn('[RentHouse:Client]', entry);
    } else {
      console.log('[RentHouse:Client]', entry);
    }
  }
}

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly logger = inject(ClientLoggerService);

  handleError(error: unknown): void {
    this.logger.log({
      level: 'error',
      context: 'GlobalErrorHandler',
      message: error instanceof Error ? error.message : 'Unhandled client error',
      error,
    });
  }
}