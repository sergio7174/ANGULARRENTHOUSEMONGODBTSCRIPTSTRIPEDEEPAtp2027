// Path: renthouseappsignals/src/app/core/observability/correlation.interceptor.ts
import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { ClientLoggerService } from './client-logger.service';

export const correlationInterceptor: HttpInterceptorFn = (req, next) => {
  const logger = inject(ClientLoggerService);
  const requestId =
    req.headers.get('x-request-id') ||
    (typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

  const cloned = req.clone({
    headers: req.headers.delete('x-request-id'),
  });

  return next(cloned).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          const responseReqId = event.headers.get('x-request-id') || requestId;
          sessionStorage.setItem('lastRequestId', responseReqId);
        }
      },
      error: (err: unknown) => {
        const headerReqId =
          err instanceof HttpErrorResponse
            ? err.headers.get('x-request-id') || requestId
            : requestId;
        sessionStorage.setItem('lastRequestId', headerReqId);
        logger.log({
          level: 'error',
          context: 'HttpInterceptor',
          requestId: headerReqId,
          message: `${req.method} ${req.urlWithParams} failed`,
          error: err,
        });
      },
    }),
  );
};