import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { AuthService } from '../../../services/auth/auth.service';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { UserService } from '../../../services/user/user.service';
import { environment } from '../../../shared/environment/environments';
import { Router } from '@angular/router';

@Component({
  selector: 'app-tenantprofile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './tenantprofile.component.html',
  styleUrl: './tenantprofile.component.css'
})
export class TenantprofileComponent implements OnInit {

  profileForm: FormGroup;
  passwordChangeForm: FormGroup;
  userData: any;
  oldImagePreview: string | null = null;
  newImagePreview: string | null = null;
  UserId: any;
  UserRole: any;

// var to handle preview image
imagePreviewUrl: string = "";
imagePreviewUrlfb: string = "";

 // Use it to show the image preview
 baseUrl = environment.endpointI;

  // Propiedades añadidas para capturar y renderizar metadatos del binario
  public selectedFile: File | null = null;

  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private toast = inject(ToastrService);

  constructor( private readonly router: Router,) {
    
    this.profileForm = this.fb.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      ide: ['', Validators.required],
      phoneNumber: [''],
      image: [null], // optional on edit — existing image is loaded from backend
    });


    this.passwordChangeForm = this.fb.group({password: ['', Validators.required],});
  }

  ngOnInit() { 
    
        if (typeof window !== 'undefined') {
            this.UserId = this.authService.userId();
            this.UserRole = this.authService.userRole();

            //alert("Im at tenantprofile.component - line 62 - ngOnInit - this.UserId: " + this.UserId);
                        };
            this.loadProfile(); }

  loadProfile() {
    this.userService.getUserById(this.UserId).subscribe({
      next: (res: any) => {
        this.userData = res;
        this.oldImagePreview = res.image;
        this.profileForm.patchValue(res);
      }
    });
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    this.selectedFile = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => this.newImagePreview = e.target.result;
      reader.readAsDataURL(file);
    }
  }

  saveProfile() {
    // WHEN YOU DON'T CHOOSE A NEW HOUSE IMAGE AND KEEP THE OLD ONE
    if (!this.selectedFile) {
    if (this.profileForm.valid) {
      //alert("Estoy en tenantprofile.component - line 90 - Not selected Files image ");
      const oldImage = this.oldImagePreview;
      this.userService.updateUserOldImage(this.UserId, this.profileForm.value, oldImage, this.UserRole).subscribe({
        next: () => { this.toast.success('Profile updated successfully'),
                      // reset form: profileForm
                     this.profileForm.reset();},
        error: () => this.toast.error('Update failed .......')
      });
    }
  }
  // WHEN YOU CHOOSE A NEW IMAGE TO EDIT HOUSE DOCUMENT
    if (this.selectedFile) {
      //alert("Estoy en tenantprofile.component - line 102 - selected new File image ");
      if (this.profileForm.valid) {
      
      // call function to erase old image file  in backend
      this.userService.deleteImage(this.oldImagePreview).subscribe({
        
        next: () => { this.toast.success('Image deleted successfully')},
        error: () => this.toast.error('Image delete failed .......')
      });
   
      this.userService.updateUserNewImage(this.UserId,this.profileForm.value,  this.selectedFile, this.UserRole ).subscribe({
        next: () => { this.toast.success('Profile updated successfully')

                      // to reload page - I go to another page and later to the one that I want To go
       this.router.navigateByUrl('/tenantdashboard/', {skipLocationChange: true})// first I go to /admin
      .then(() => this.router.navigate(['/tenantdashboard/tenantprofile'])); // then I go to /furnitureList page

        },
        error: () => this.toast.error('Update failed .......')
      });
    }
    }
}

savePasswordChange(){

  const newPass = this.passwordChangeForm.get('password')?.value;
    //alert("Estoy en tenantprofile.component - line 129 - savePasswordChange - newPass: " + newPass);

   if (newPass) {

      this.userService.putUpdatePassword( newPass, this.UserId).subscribe({
        next: () => { this.toast.success('Profile updated successfully'),
                      // reset form: profileForm
                     this.profileForm.reset();},
        error: () => this.toast.error('Update failed .......')
      
      });
    }


}

  
}
