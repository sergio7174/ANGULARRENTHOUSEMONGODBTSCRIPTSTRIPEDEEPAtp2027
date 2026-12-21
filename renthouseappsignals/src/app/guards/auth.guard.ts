import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';
import { UserRole } from '../shared/interfaces/user/user-role';

const roleDashboardMap: Record<string, string> = {
  [UserRole.Admin]: '/admindashboard',
  [UserRole.Owner]: '/ownerdashboard',
  [UserRole.Tenant]: '/tenantdashboard',
};

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isPublic = route.data['public'] === true;
  const requiredRoles = route.data['roles'] as UserRole[] | undefined;
  const userRole = authService.userRole();

  if (isPublic) {
    //alert('Estoy en auth.guard.ts - line 21 - isPublic: ' + isPublic);
    if (authService.isAuthenticated() && requiredRoles === undefined &&
      (state.url === '/login' || state.url === '/register')
    ) {
      /*alert('Estoy en auth.guard.ts - line 25 - authService.isAuthenticated() && requiredRoles === undefined, state.url === /login || state.url === /register ' + roleDashboardMap[userRole]);
      alert('Estoy en auth.guard.ts - line 26 - requiredRoles: ' + requiredRoles);
      alert('Estoy en auth.guard.ts - line 27 - userRole: ' + userRole);*/

      const dashboard = roleDashboardMap[userRole];
      if (dashboard) {
        router.navigate([dashboard]);
        return false;
      }
    }
    return true;
  }

  if (!authService.isAuthenticated()) {

    //alert('Estoy en auth.guard.ts - line 45 - !authService.isAuthenticated');
    router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }

  if (requiredRoles?.length) {
    //alert('Estoy en auth.guard.ts - line 43 - requiredRoles?.length: ' + requiredRoles?.length);
    //alert('Estoy en auth.guard.ts - line 44 - requiredRoles: ' + userRole);

    if (!requiredRoles.includes(userRole as UserRole)) {
      const dashboard = roleDashboardMap[userRole];
      //alert('Estoy en auth.guard.ts - line 46 - dashboard: ' + dashboard);
      router.navigate([dashboard ?? '/login']);
      return false;
    }
  }

  return true;
};
