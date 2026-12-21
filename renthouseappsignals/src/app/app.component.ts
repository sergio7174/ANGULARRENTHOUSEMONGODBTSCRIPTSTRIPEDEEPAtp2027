import { Component, inject, OnInit} from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { ToastModule } from 'primeng/toast';
import { FooterComponent } from './components/layouts/footer/footer.component';
import { AboutComponent } from './pages/mainpage/about/about/about.component';
import { AuthService } from './services/auth/auth.service';
import { TopownermenuComponent } from './components/layouts/topownermenu/topownermenu.component';
import { TopadminmenuComponent } from './components/layouts/topadminmenu/topadminmenu.component';
import { ToptenantmenuComponent } from './components/layouts/toptenantmenu/toptenantmenu.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    FooterComponent,
    AboutComponent,
    TopownermenuComponent,
    TopadminmenuComponent,
    ToptenantmenuComponent
   
],
providers: [provideAnimations(), ToastModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit{
 
  title = 'renthouseapp';
  OptionSelected: any = 'None';
  isAuthenticated: any = false;
  showFirstBar: boolean = false;
  showOwnerMenu = false;
  showTenantMenu = false;
  showAdminMenu = false;

private readonly authService = inject(AuthService);
private readonly router =  inject(Router);

ngOnInit(){

  if (typeof window !== 'undefined') {

    //alert("Estoy en app.component.ts - line 45 - this.authService.userRole(): "+this.authService.userRole());
    
    if (this.authService.userRole()==='guest'){ 
      this.showFirstBar = true;}
    
    if (this.authService.userRole()){
    this.OptionSelected = this.authService.userChoise();
  }

    this.isAuthenticated = this.authService.isAuthenticated();
    this.showOwnerMenu = this.isAuthenticated && (this.OptionSelected === 'Owner' || this.authService.userRole() === 'Owner');
    this.showTenantMenu = this.isAuthenticated && (this.OptionSelected === 'Tenant' || this.authService.userRole() === 'Tenant');
    this.showAdminMenu = this.isAuthenticated && (this.OptionSelected === 'Admin' || this.authService.userRole() === 'Admin');
  }}

} 


