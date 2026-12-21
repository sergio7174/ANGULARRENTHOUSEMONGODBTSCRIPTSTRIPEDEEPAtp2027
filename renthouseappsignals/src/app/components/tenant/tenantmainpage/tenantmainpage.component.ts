import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { TenantmainpagesecleftComponent } from '../tenantmainpagesecleft/tenantmainpagesecleft.component';
import { TenantmainpagesecrightComponent } from '../tenantmainpagesecright/tenantmainpagesecright.component';





@Component({
  selector: 'app-tenantmainpage',
  standalone: true,
  imports: [ TenantmainpagesecleftComponent, 
             TenantmainpagesecrightComponent],
  providers: [],
  templateUrl: './tenantmainpage.component.html',
  styleUrl: './tenantmainpage.component.css'
})
export class TenantmainpageComponent  {
  // Titles required by specifications
  public mainDashboardTitle: string = 'Tenant Dashboard';
  

  
}