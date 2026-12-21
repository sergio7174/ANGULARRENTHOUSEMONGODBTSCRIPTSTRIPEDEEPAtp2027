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
  selector: 'app-toptenantmenu',
  standalone: true,
  imports: [CommonModule,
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
  templateUrl: './toptenantmenu.component.html',
  styleUrl: './toptenantmenu.component.css'
})
export class ToptenantmenuComponent implements OnInit {

 baseUrl = environment.endpoint;

  TenantImage: string | null ='';
  TenantName:string | null ='';
  role:string | null ='';
  isAuthenticated: boolean | void = false;


  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toast =  inject(ToastrService);

  
      ngOnInit(){

        if (typeof window !== 'undefined') {
          // Access sessionStorage here
          //this.TenantName = sessionStorage.getItem('Tenantname');
                    this.TenantName = this.authService.userName();
                    this.TenantImage = this.authService.userImage();

                    //this.TenantName = sessionStorage.getItem('Username');
                    //this.role = this.authService.userRole();
                    //alert("Im at topTenantmenu.component - line 50 - ngOnInit - this.TenantName: " + this.TenantName);
                    //alert("Im at topTenantmenu.component - line 51 - ngOnInit - this.role: " + this.role);
        }}

logout(){
  
  alert("Estoy en topTenantmenu.component - line 64 - logout Func()")
  sessionStorage.clear();
  localStorage.clear();  
  this.authService.logout();
  this.router.navigateByUrl('/login', {skipLocationChange: true})// first I go to /admin
      .then(() => this.router.navigate([''])); // then I go to /furnitureList page
  
  }



}


