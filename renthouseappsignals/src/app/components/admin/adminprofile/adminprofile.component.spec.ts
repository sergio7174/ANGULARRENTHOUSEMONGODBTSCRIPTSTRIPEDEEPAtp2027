// renthouseappsignals/src/app/components/admin/adminprofile/adminprofile.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { BehaviorSubject, of } from 'rxjs';
import { AdminprofileComponent } from './adminprofile.component';
import { UserService } from '../../../services/user/user.service';
import { AuthService } from '../../../services/auth/auth.service';

describe('AdminprofileComponent UI & behavior', () => {
  let fixture: ComponentFixture<AdminprofileComponent>;
  let component: AdminprofileComponent;
  let userServiceSpy: jasmine.SpyObj<UserService>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    paramMap$ = new BehaviorSubject(convertToParamMap({ id: 'admin-123' }));

    userServiceSpy = jasmine.createSpyObj<UserService>('UserService', [
      'getUserById',
      'updateUserOldImage',
      'deleteImage',
      'updateUserNewImage',
      'putUpdatePassword',
    ]);

    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', ['logout']);

    userServiceSpy.getUserById.and.returnValue(
      of({
        _id: 'admin-123',
        fullName: 'Admin User',
        email: 'admin@example.com',
        ide: 'ID-999',
        phoneNumber: '555-0199',
        image: 'avatars/admin.png',
      }),
    );
    userServiceSpy.updateUserOldImage.and.returnValue(of({}));
    userServiceSpy.deleteImage.and.returnValue(of({}));
    userServiceSpy.updateUserNewImage.and.returnValue(of(new ArrayBuffer(0)));
    userServiceSpy.putUpdatePassword.and.returnValue(of({}));

    spyOn(window, 'alert');

    await TestBed.configureTestingModule({
      imports: [AdminprofileComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        provideToastr(),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: paramMap$.asObservable() },
        },
      ],
    })
      .overrideComponent(AdminprofileComponent, {
        set: {
          providers: [
            { provide: UserService, useValue: userServiceSpy },
            { provide: AuthService, useValue: authServiceSpy },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminprofileComponent);
    component = fixture.componentInstance;
  });

  it('loads admin profile from route param id on init and patches profileForm', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.UserId).toBe('admin-123');
    expect(userServiceSpy.getUserById).toHaveBeenCalledWith('admin-123');
    expect(component.oldImagePreview).toBe('avatars/admin.png');
    expect(component.profileForm.value.fullName).toBe('Admin User');
    expect(component.profileForm.value.email).toBe('admin@example.com');
    expect(component.profileForm.value.ide).toBe('ID-999');

    const fullNameInput = fixture.nativeElement.querySelector(
      'input[formControlName="fullName"]',
    ) as HTMLInputElement | null;
    expect(fullNameInput?.value).toBe('Admin User');
  });

  it('keeps profileForm invalid when required fields are empty', async () => {
    userServiceSpy.getUserById.and.returnValue(
      of({
        fullName: '',
        email: '',
        ide: '',
        phoneNumber: '',
        image: '',
      }),
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.profileForm.invalid).toBeTrue();

    const saveBtn = fixture.nativeElement.querySelector(
      'button.btn-save',
    ) as HTMLButtonElement | null;
    saveBtn?.click();
    fixture.detectChanges();

    expect(userServiceSpy.updateUserOldImage).not.toHaveBeenCalled();
  });

  it('submits updateUserOldImage when saving valid profile without a new file', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const fullNameInput = fixture.nativeElement.querySelector(
      'input[formControlName="fullName"]',
    ) as HTMLInputElement | null;
    if (fullNameInput) {
      fullNameInput.value = 'Updated Admin';
      fullNameInput.dispatchEvent(new Event('input'));
      fullNameInput.dispatchEvent(new Event('blur'));
    }

    component.profileForm.patchValue({ fullName: 'Updated Admin' });
    component.profileForm.updateValueAndValidity();
    fixture.detectChanges();

    const expectedFormValue = { ...component.profileForm.value };

    const saveBtn = fixture.nativeElement.querySelector(
      'button.btn-save',
    ) as HTMLButtonElement | null;
    saveBtn?.click();
    fixture.detectChanges();

    expect(userServiceSpy.updateUserOldImage).toHaveBeenCalledWith(
      'admin-123',
      expectedFormValue,
      'avatars/admin.png',
      component.UserRole,
    );
  });

  it('deletes old image and calls updateUserNewImage when a new file is selected', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const fileInput = fixture.nativeElement.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement | null;
    expect(fileInput).not.toBeNull();

    const mockFile = new File(['image-bytes'], 'new-avatar.png', {
      type: 'image/png',
    });
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(mockFile);

    if (fileInput) {
      Object.defineProperty(fileInput, 'files', {
        value: dataTransfer.files,
        configurable: true,
      });
      fileInput.dispatchEvent(new Event('change'));
    }

    fixture.detectChanges();
    expect(component.selectedFile).toBe(mockFile);

    const expectedFormValue = { ...component.profileForm.value };

    const saveBtn = fixture.nativeElement.querySelector(
      'button.btn-save',
    ) as HTMLButtonElement | null;
    saveBtn?.click();
    fixture.detectChanges();

    expect(userServiceSpy.deleteImage).toHaveBeenCalledWith('avatars/admin.png');
    expect(userServiceSpy.updateUserNewImage).toHaveBeenCalledWith(
      'admin-123',
      expectedFormValue,
      mockFile,
      component.UserRole,
    );
  });

  it('calls putUpdatePassword when passwordChangeForm is submitted with a password', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const passInput = fixture.nativeElement.querySelector(
      '.password-form input[formControlName="password"]',
    ) as HTMLInputElement | null;
    expect(passInput).not.toBeNull();

    if (passInput) {
      passInput.value = 'SecretPass123!';
      passInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }

    const passBtn = fixture.nativeElement.querySelector(
      'button.btn-pass',
    ) as HTMLButtonElement | null;
    passBtn?.click();
    fixture.detectChanges();

    expect(userServiceSpy.putUpdatePassword).toHaveBeenCalledWith(
      'SecretPass123!',
      'admin-123',
    );
  });
});

// npx ng test --include="**/*adminprofile*.spec.ts" --no-watch --browsers=ChromeHeadless