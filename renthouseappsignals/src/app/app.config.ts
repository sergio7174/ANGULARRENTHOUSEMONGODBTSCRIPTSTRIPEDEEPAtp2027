// renthouse/src/app/app.config.ts
import {
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
  withInterceptorsFromDi,
} from '@angular/common/http';
import {
  ApplicationConfig,
  ErrorHandler,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import Aura from '@primeng/themes/aura';
import { provideToastr } from 'ngx-toastr';
import { providePrimeNG } from 'primeng/config';
import { routes } from './app.routes';
import { GlobalErrorHandler } from './core/observability/client-logger.service';
import { correlationInterceptor } from './core/observability/correlation.interceptor';

const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req.clone({ withCredentials: true }));
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withInterceptors([credentialsInterceptor, correlationInterceptor]),
      withInterceptorsFromDi(),
    ),
    provideAnimationsAsync(),
    provideToastr({ positionClass: 'toast-bottom-right' }),
    providePrimeNG({ theme: { preset: Aura } }),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ],
};