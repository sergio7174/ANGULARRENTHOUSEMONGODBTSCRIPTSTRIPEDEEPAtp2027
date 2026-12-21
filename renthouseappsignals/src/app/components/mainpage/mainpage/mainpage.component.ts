import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth/auth.service';
import { SeoService } from '../../../services/seo/seo.service';

@Component({
  selector: 'app-mainpage',
  imports: [],
  templateUrl: './mainpage.component.html',
  styleUrl: './mainpage.component.css'
})
export class MainpageComponent implements OnInit{

  OptionSelected: any ='None';
 
 
   private readonly router = inject(Router);
   private readonly auth = inject(AuthService);
   private readonly seo = inject(SeoService);
 
 
 ngOnInit(){
 
   if (typeof window !== 'undefined') {
     // Access sessionStorage here
     this.OptionSelected = sessionStorage.getItem('optionSelected');
     //alert("Im at mainpage.component - line 28 - ngOnInit - OptionSelected: " + this.OptionSelected);
     // SEO FOR THE SYSTEM
     this.seo.generateTags({
      title: 'Sergio Rent Houses | Home & Membership Plans',
      description: 'Join Sergio Houses Rental App, Gestión Inmobiliaria de Próxima Generación. Adición de casas, renta,visualización de propiedades para los dueños, control de costos, seguimiento de reparaciones, area personal de trabajo, control del dinero, reparaciones, deudas ....',
      keywords: 'Houses, rent, workout, sergio, Owner, Admin, Tenant',
      image: 'https://yourdomain.com/assets/images/renthouses.jpg',
      url: 'https://yourdomain.com/'
    });
  
   }}
 
 
   goToTenantMainPage(): void { 
     
     this.auth.setChoise('Tenant')
     this.router.navigate(['login']);
    
    }
 
   goToOwnerMainPage(): void { 
     
    
     this.auth.setChoise('Owner');
     this.router.navigate(['login']);
    }
 
   goToAdminMainPage(): void { 
     this.auth.setChoise('Admin');
     this.router.navigate(['login']);
     
    }
 
 }
 
