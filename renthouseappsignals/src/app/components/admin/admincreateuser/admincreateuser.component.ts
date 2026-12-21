import { Component, inject, signal, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../services/auth/auth.service';
import { RegisterPostData } from '../../../shared/interfaces/auth/auth';

@Component({
  selector: 'app-admincreateuser',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  providers: [ToastrService],
  templateUrl: './admincreateuser.component.html',
  styleUrl: './admincreateuser.component.css'
})
export class AdmincreateuserComponent {

// Setup reactive execution signals
  isSubmitting = signal<boolean>(false);
  imagePreview = signal<string | null>(null);
  selectedFile: File | null = null;

  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastrService);
  private readonly destroyRef = inject(DestroyRef);

  // Initialize form mapping constraints. Note: 'role' is omitted from UI fields 
  // and enforced programmatically as 'Admin' upon payload creation.
  public userForm: FormGroup = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    ide: ['', [Validators.required, Validators.pattern('^[a-zA-Z0-9_-]{5,15}$')]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    phoneNumber: ['', [Validators.required, Validators.pattern('^[0-9+\\s-]{7,15}$')]],
    image: ['', [Validators.required]] // Holds file verification validation state
  });

  /**
   * Catches visual input stream files to convert binary data paths into local memory tokens
   */
  public onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      
      // Enforce image asset protection constraints
      if (!file.type.startsWith('image/')) {
        this.toast.error('Invalid file format. Please upload a valid image element.');
        return;
      }

      this.selectedFile = file;
      this.userForm.patchValue({ image: file.name });
      this.userForm.get('image')?.updateValueAndValidity();

      // Generate local client preview layout block
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview.set(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  /**
   * Evaluates valid constraints and pipes multi-part payloads to the database interface.
   */
  public submitUserForm(): void {
    if (this.userForm.invalid || !this.selectedFile) {
      this.userForm.markAllAsTouched();
      this.toast.warning('Please resolve outstanding validation flags before database submission.');
      return;
    }

    this.isSubmitting.set(true);

    const postData: RegisterPostData = {
      fullName: this.userForm.get('fullName')?.value,
      email: this.userForm.get('email')?.value,
      ide: this.userForm.get('ide')?.value,
      password: this.userForm.get('password')?.value,
      phoneNumber: this.userForm.get('phoneNumber')?.value,
      role: 'Admin',
      image: this.selectedFile
    };

    this.authService.registerUser(postData, this.selectedFile)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.success('Admin System User document successfully recorded in MongoDB.');
          this.resetFormState();
        },
        error: (err) => {
          this.toast.error(err?.error?.message || 'Database execution exception encountered.');
          this.isSubmitting.set(false);
        },
        complete: () => this.isSubmitting.set(false)
      });
  }

  private resetFormState(): void {
    this.userForm.reset();
    this.imagePreview.set(null);
    this.selectedFile = null;
  }
}
