// renthouseappsignals/src/app/components/auth/login/login.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../services/auth/auth.service';
import { User } from '../../../shared/interfaces/auth/auth';

function makeUser(overrides: Partial<User> = {}): User {
  return {
    _id: 'u-1',
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    ide: 'ID-100',
    password: 'SecretPassword!',
    phoneNumber: '555-0100',
    role: 'Tenant',
    image: 'avatars/jane.png',
    ...overrides,
  } as User;
}

function createAuthServiceSpy(): jasmine.SpyObj<AuthService> {
  const defaultUser = makeUser();
  const spy = jasmine.createSpyObj<AuthService>('AuthService', [
    'userChoise',
    'getOneAdmin',
    'login',
    'getLoggedInUserData',
    'setUserName',
    'setRole',
    'setImage',
    'setUserId',
    'setUserEmail',
  ]);

  spy.userChoise.and.returnValue('Tenant');
  spy.getOneAdmin.and.returnValue(of({ haveAdmin: 'Admin' }));
  spy.login.and.returnValue(
    of({
      message: 'Login successful',
      token: 'jwt-token-123',
      user: defaultUser,
    }),
  );
  spy.getLoggedInUserData.and.returnValue(of(defaultUser));
  return spy;
}

describe('LoginComponent UI & behavior', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    authServiceSpy = createAuthServiceSpy();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        provideToastr(),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    })
      .overrideProvider(AuthService, { useValue: authServiceSpy })
      .compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('sets haveAdmin to NoAdmin and renders register link when role choice is not Admin', async () => {
    authServiceSpy.userChoise.and.returnValue('Tenant');

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.OptionSelected).toBe('Tenant');
    expect(component.haveAdmin).toBe('NoAdmin');
    expect(authServiceSpy.getOneAdmin).not.toHaveBeenCalled();

    const regLink = fixture.nativeElement.querySelector('#goregister');
    expect(regLink).not.toBeNull();
  });

  it('hides register link when the backend confirms an admin exists', async () => {
    authServiceSpy.userChoise.and.returnValue('Admin');
    authServiceSpy.getOneAdmin.and.returnValue(of({ haveAdmin: 'Admin' }));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authServiceSpy.getOneAdmin).toHaveBeenCalledTimes(1);
    expect(component.haveAdmin).toBe('YesAdmin');
  });

  it('shows register link when the backend reports no admin', async () => {
    authServiceSpy.userChoise.and.returnValue('Admin');
    authServiceSpy.getOneAdmin.and.returnValue(of({ haveAdmin: false }));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.haveAdmin).toBe('NoAdmin');
    expect(fixture.nativeElement.querySelector('#goregister')).not.toBeNull();
  });

  it('keeps form invalid and submit button disabled when email or password is missing', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.form.invalid).toBeTrue();

    const submitBtn = fixture.nativeElement.querySelector(
      '#btnLogin',
    ) as HTMLButtonElement | null;
    expect(submitBtn).not.toBeNull();
    expect(submitBtn?.disabled).toBeTrue();

    component.form.patchValue({ email: 'not-an-email', password: '' });
    component.form.updateValueAndValidity();
    fixture.detectChanges();

    expect(component.form.invalid).toBeTrue();
    expect(submitBtn?.disabled).toBeTrue();
    expect(authServiceSpy.login).not.toHaveBeenCalled();
  });

  it('authenticates Admin user, stores token/user state, and navigates to /admindashboard', async () => {
    const adminUser = makeUser({
      _id: 'adm-1',
      fullName: 'Root Admin',
      email: 'admin@rentcontrol.com',
      role: 'Admin',
      image: 'avatars/admin.png',
    });

    authServiceSpy.login.and.returnValue(
      of({
        message: 'Admin signed in',
        token: 'admin-jwt',
        user: adminUser,
      }),
    );
    authServiceSpy.getLoggedInUserData.and.returnValue(of(adminUser));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const emailInput = fixture.nativeElement.querySelector(
      '#email',
    ) as HTMLInputElement | null;
    if (emailInput) {
      emailInput.value = 'admin@rentcontrol.com';
      emailInput.dispatchEvent(new Event('input'));
    }

    component.form.patchValue({
      email: 'admin@rentcontrol.com',
      password: 'Password123!',
    });
    component.form.updateValueAndValidity();
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '#btnLogin',
    ) as HTMLButtonElement | null;
    expect(submitBtn?.disabled).toBeFalse();

    submitBtn?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authServiceSpy.login).toHaveBeenCalledWith({
      email: 'admin@rentcontrol.com',
      password: 'Password123!',
    });
    expect(localStorage.getItem('token')).toBe('admin-jwt');
    expect(authServiceSpy.setRole).toHaveBeenCalledWith('Admin');
    expect(authServiceSpy.setUserId).toHaveBeenCalledWith('adm-1');
    expect(router.navigate).toHaveBeenCalledWith(['/admindashboard']);
  });

  it('authenticates Tenant user and navigates via navigateByUrl to /tenantdashboard', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    component.form.patchValue({
      email: 'jane@example.com',
      password: 'SecretPassword!',
    });
    component.form.updateValueAndValidity();
    fixture.detectChanges();

    const formEl = fixture.nativeElement.querySelector(
      'form',
    ) as HTMLFormElement | null;
    formEl?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authServiceSpy.getLoggedInUserData).toHaveBeenCalledTimes(1);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/tenantdashboard');
  });
});

// npx ng test --include="**/*login*.spec.ts" --no-watch --browsers=ChromeHeadless
