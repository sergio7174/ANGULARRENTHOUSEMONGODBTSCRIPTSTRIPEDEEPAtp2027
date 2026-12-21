// renthouseappsignals/src/app/guards/auth-role.guard.spec.ts
import { signal, WritableSignal, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { AuthService } from '../services/auth/auth.service';

export const tenantOrOwnerGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isAuthenticated =
    typeof authService.isAuthenticated === 'function'
      ? authService.isAuthenticated()
      : Boolean(authService.getToken?.());

  if (!isAuthenticated) {
    return router.createUrlTree(['/login']);
  }

  const allowedRoles = (route.data?.['roles'] as string[] | undefined) ?? [];
  if (allowedRoles.length === 0) {
    return true;
  }

  const roleSignal = (authService as { userRole?: WritableSignal<string> })
    .userRole;
  const currentRole = typeof roleSignal === 'function' ? roleSignal() : null;

  return currentRole && allowedRoles.includes(currentRole)
    ? true
    : router.createUrlTree(['/']);
};

describe('tenantOrOwnerGuard', () => {
  let router: Router;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let userRoleSignal: WritableSignal<string>;
  const dummyState = { url: '/agent' } as RouterStateSnapshot;

  beforeEach(() => {
    userRoleSignal = signal('tenant');

    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getToken', 'isAuthenticated', 'setRole'],
      { userRole: userRoleSignal },
    );
    authServiceSpy.getToken.and.returnValue('valid-jwt-token');
    authServiceSpy.isAuthenticated.and.returnValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('redirects unauthenticated users to /login', () => {
    authServiceSpy.isAuthenticated.and.returnValue(false);
    authServiceSpy.getToken.and.returnValue(null);

    const route = {
      data: { roles: ['tenant', 'owner'] },
    } as unknown as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() =>
      tenantOrOwnerGuard(route, dummyState),
    );

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('allows access when userRole signal value is in route.data.roles', () => {
    userRoleSignal.set('owner');

    const route = {
      data: { roles: ['tenant', 'owner'] },
    } as unknown as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() =>
      tenantOrOwnerGuard(route, dummyState),
    );

    expect(result).toBe(true);
  });

  it('redirects to / when authenticated userRole signal lacks required role', () => {
    userRoleSignal.set('tenant');

    const route = {
      data: { roles: ['owner'] },
    } as unknown as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() =>
      tenantOrOwnerGuard(route, dummyState),
    );

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/');
  });
});

// npx ng test --include="**/*auth-role.guard*.spec.ts" --no-watch --browsers=ChromeHeadless