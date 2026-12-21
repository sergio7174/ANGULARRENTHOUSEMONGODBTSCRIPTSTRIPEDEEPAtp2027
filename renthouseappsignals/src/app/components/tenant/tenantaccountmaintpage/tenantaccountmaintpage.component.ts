import { Component } from '@angular/core';
import { TenantaccountpageComponent } from './tenantaccountpage/tenantaccountpage.component';


@Component({
  selector: 'app-tenantaccountmaintpage',
  imports: [ TenantaccountpageComponent],
  templateUrl: './tenantaccountmaintpage.component.html',
  styleUrl: './tenantaccountmaintpage.component.css'
})
export class TenantaccountmaintpageComponent {

  // Titles required by specifications
  public mainDashboardTitle: string = 'Tenant Dashboard / (Account / Maintenance)';

}
