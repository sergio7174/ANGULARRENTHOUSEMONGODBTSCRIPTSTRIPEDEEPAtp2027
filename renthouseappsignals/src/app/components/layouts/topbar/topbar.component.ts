import { Component, inject, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapTwitter, 
         bootstrapFacebook, 
         bootstrapInstagram,
         bootstrapLinkedin,
         bootstrapEnvelope,
         bootstrapPhoneVibrateFill,
   } from '@ng-icons/bootstrap-icons';
import { AuthService } from '../../../services/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../shared/environment/environments';

@Component({
  selector: 'app-topbar',
  standalone: true,
  providers: [provideIcons({ 
                   bootstrapTwitter, 
                   bootstrapFacebook, 
                   bootstrapInstagram,
                   bootstrapLinkedin,
                   bootstrapEnvelope,
                   bootstrapPhoneVibrateFill }),ToastrService],
  imports: [ CommonModule,
             NgIcon,
            ],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.css'
})
export class TopbarComponent {
// Backend URL
  baseUrl = environment.endpoint;

 // I need the router lib to navigate to login in logout function
private readonly router = inject(Router);
private readonly authService = inject(AuthService);


 IsOwner: any = '';
 OwnerName: any = '';
 
 IsTenant: any = '';
 TenantName: any = '';

 IsAdmin: any = '';
 AdminName: any = '';

 image: any = '';
 photo: any = '';
 

 

ngOnInit(){

  if (typeof window !== 'undefined') {
    // Access sessionStorage here
    this.IsOwner = sessionStorage.getItem('IsOwner');
    this.OwnerName = sessionStorage.getItem('OwnerName');
    
    this.IsTenant = sessionStorage.getItem('IsTenant');
    this.TenantName = sessionStorage.getItem('TenantName');
    
    this.IsAdmin = sessionStorage.getItem('isAdmin');
    this.AdminName = sessionStorage.getItem('AdminName');

    this.image = sessionStorage.getItem('image');

    this.photo = this.baseUrl+"/"+this.image

    //alert("This image: "+this.image)
  }}


login(){ this.router.navigate(['login']);}
  

  logout(){
  
  alert("Estoy en topheader.component - line 69 - logout Func()")
  sessionStorage.clear();  
  this.authService.logout();
  this.router.navigateByUrl('/homeAdmin', {skipLocationChange: true})// first I go to /admin
      .then(() => this.router.navigate(['/mainpage'])); // then I go to /furnitureList page
  
  //window.location.reload();
  }

 
}

