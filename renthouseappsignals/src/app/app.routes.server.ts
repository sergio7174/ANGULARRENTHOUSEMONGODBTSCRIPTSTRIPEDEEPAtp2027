// Angular: src/app/app.routes.server.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'houses', renderMode: RenderMode.Server },
  { path: 'houses/:id', renderMode: RenderMode.Server },
  { path: 'tenantdashboard', renderMode: RenderMode.Client },
  { path: 'ownerdashboard', renderMode: RenderMode.Client },
  { path: 'admindashboard', renderMode: RenderMode.Client },
  { path: 'booking/success', renderMode: RenderMode.Client },
  { path: 'booking/cancel', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];