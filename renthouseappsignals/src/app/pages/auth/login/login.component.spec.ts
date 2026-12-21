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



