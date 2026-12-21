import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapHouseAddFill,
         bootstrapBook,
         bootstrapCardList,
         bootstrapCurrencyDollar,
         bootstrapPersonFillGear,        
 } from '@ng-icons/bootstrap-icons';

import { AuthService } from '../../../services/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { environment } from '../../../shared/environment/environments';

@Component({
  selector: 'app-topownermenu',
  standalone: true,
  imports: [
            CommonModule,
            RouterLink,
            NgIcon],
  providers: [provideIcons({ 
                            bootstrapHouseAddFill,
                            bootstrapBook,
                            bootstrapCardList,
                            bootstrapPersonFillGear,
                            bootstrapCurrencyDollar,
                            }),
  ],
  templateUrl: './topownermenu.component.html',
  styleUrl: './topownermenu.component.css'
})
export class TopownermenuComponent implements OnInit{

  baseUrl = environment.endpoint;

  OwnerImage: string | null ='';
  OwnerName:string | null ='';
  role:string | null ='';
  isAuthenticated: boolean | void = false;


  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toast =  inject(ToastrService);

  
      ngOnInit(){

        if (typeof window !== 'undefined') {
          // Access sessionStorage here
          //this.OwnerName = sessionStorage.getItem('Ownername');
                    this.OwnerName = this.authService.userName();
                    this.OwnerImage = this.authService.userImage();

                    //this.OwnerName = sessionStorage.getItem('Username');
                    //this.role = this.authService.userRole();
                    //alert("Im at topownermenu.component - line 50 - ngOnInit - this.OwnerName: " + this.OwnerName);
                    //alert("Im at topownermenu.component - line 51 - ngOnInit - this.role: " + this.role);
        }}

logout(){
  
  alert("Estoy en topownermenu.component - line 59 - logout Func()")
  sessionStorage.clear();
  localStorage.clear();  
  this.authService.logout();
  this.router.navigateByUrl('/login', {skipLocationChange: true})// first I go to /admin
      .then(() => this.router.navigate([''])); // then I go to /furnitureList page
  
  //window.location.reload();
  }



}

