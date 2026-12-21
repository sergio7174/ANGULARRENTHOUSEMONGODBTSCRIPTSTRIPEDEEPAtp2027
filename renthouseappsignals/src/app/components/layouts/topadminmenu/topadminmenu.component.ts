import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapHouseAddFill,
         bootstrapBook,
         bootstrapGearWideConnected,
         bootstrapPersonPlusFill,
         bootstrapCurrencyDollar,        
 } from '@ng-icons/bootstrap-icons';

import { AuthService } from '../../../services/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { environment } from '../../../shared/environment/environments';

@Component({
  selector: 'app-topadminmenu',
  standalone: true,
  imports: [CommonModule,
            RouterLink,
            NgIcon],
  providers: [provideIcons({ 
                            bootstrapHouseAddFill,
                            bootstrapBook,
                            bootstrapGearWideConnected,
                            bootstrapCurrencyDollar,
                            bootstrapPersonPlusFill,
                            }),
  ],
  templateUrl: './topadminmenu.component.html',
  styleUrl: './topadminmenu.component.css'
})
export class TopadminmenuComponent implements OnInit{

  baseUrl = environment.endpoint;

  AdminImage: string | null ='';
  AdminName:string | null ='';
  role:string | null ='';
  isAuthenticated: boolean | void = false;


  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toast =  inject(ToastrService);

  
      ngOnInit(){

        if (typeof window !== 'undefined') {
          // Access sessionStorage here
          //this.AdminName = sessionStorage.getItem('Adminname');
                    this.AdminName = this.authService.userName();
                    this.AdminImage = this.authService.userImage();

                    //this.AdminName = sessionStorage.getItem('Username');
                    //this.role = this.authService.userRole();
                    //alert("Im at topAdminmenu.component - line 50 - ngOnInit - this.AdminName: " + this.AdminName);
                    //alert("Im at topAdminmenu.component - line 51 - ngOnInit - this.role: " + this.role);
        }}

logout(){
  
  alert("Estoy en topAdminmenu.component - line 64 - logout Func()")
  sessionStorage.clear();
  localStorage.clear();  
  this.authService.logout();
  this.router.navigateByUrl('/login', {skipLocationChange: true})// first I go to /admin
      .then(() => this.router.navigate([''])); // then I go to /furnitureList page
  
  }



}

