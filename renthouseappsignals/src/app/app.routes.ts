// app.routes.ts
import { Routes } from '@angular/router';
import{ MaindashboardComponent } from './pages/mainpage/maindashboard/maindashboard.component';
import { OwnerdashboardComponent } from './pages/owner/ownerdashboard/ownerdashboard.component';
import { OwnermainpageComponent } from './components/owner/ownermainpage/ownermainpage.component';
import { OwnerlisthousesComponent } from './components/owner/house/ownerlisthouses/ownerlisthouses.component';
import { OwneredithouseComponent } from './components/owner/house/owneredithouse/owneredithouse.component';
import { OwnercreatehouseComponent } from './components/owner/house/ownercreatehouse/ownercreatehouse.component';
import { OwneraccountmaintpageComponent } from './components/owner/owneraccountmaintpage/owneraccountmaintpage/owneraccountmaintpage.component';
import { OwnerprofileComponent } from './components/owner/ownerprofile/ownerprofile.component';
import { TenantdashboardComponent } from './pages/tenant/tenantdashboard/tenantdashboard.component';
import { TenantmainpageComponent } from './components/tenant/tenantmainpage/tenantmainpage.component';
import { TenantaccountmaintpageComponent } from './components/tenant/tenantaccountmaintpage/tenantaccountmaintpage.component';
import { TenantprofileComponent } from './components/tenant/tenantprofile/tenantprofile.component';
import { AdmindashboardComponent } from './pages/admin/admindashboard/admindashboard.component';
import { MainpageadminComponent } from './components/admin/mainpageadmin/mainpageadmin.component';
import { AdminlistbookingsComponent } from './components/admin/adminlistbookings/adminlistbookings.component';
import { AdminlistHousesComponent } from './components/admin/adminlist-houses/adminlist-houses.component';
import { AdminmaintenancereqlistComponent } from './components/admin/adminmaintenancereqlist/adminmaintenancereqlist.component';
import { AdminlistusersAccountComponent } from './components/admin/adminlistusers-account/adminlistusers-account.component';
import { AdmincreateuserComponent } from './components/admin/admincreateuser/admincreateuser.component';
import { AdminuserslistComponent } from './components/admin/adminuserslist/adminuserslist.component';
import { AdminprofileComponent } from './components/admin/adminprofile/adminprofile.component';
import { LoginComponent } from './components/auth/Login/login.component';
import { RegisterComponent } from './components/auth/Register/register.component';
import { authGuard } from './guards/auth.guard';
import { UserRole } from './shared/interfaces/user/user-role';
import { BookingSuccessComponent } from './pages/booking-success/booking-success.component';
import { BookingCancelComponent } from './pages/booking-cancel/booking-cancel.component';
import { RenderMode, ServerRoute } from '@angular/ssr';


export const routes: Routes = [

  { path: '', component: MaindashboardComponent, canActivate: [authGuard], data: { public: true } },
  { path: 'login', component: LoginComponent, canActivate: [authGuard], data: { public: true } },
  { path: 'register', component: RegisterComponent, canActivate: [authGuard], data: { public: true } },
  {
    path: 'ownerdashboard',
    component: OwnerdashboardComponent,
    canActivate: [authGuard],
    data: { roles: [UserRole.Owner] },
    children: [
      { path: '', component: OwnermainpageComponent },
      { path: 'Ownercreatehouse', component: OwnercreatehouseComponent },
      { path: 'Ownerlisthouses', component: OwnerlisthousesComponent },
      { path: 'owneredithouse/:id', component: OwneredithouseComponent },
      { path: 'owneraccountmaintpage', component: OwneraccountmaintpageComponent },
      { path: 'ownerprofile', component: OwnerprofileComponent },
    ],
  },
  {
    path: 'tenantdashboard',
    component: TenantdashboardComponent,
    canActivate: [authGuard],
    data: { roles: [UserRole.Tenant] },
    children: [
      { path: '', component: TenantmainpageComponent },
      { path: 'tenantaccountmaintpage', component: TenantaccountmaintpageComponent },
      { path: 'tenantprofile', component: TenantprofileComponent },
    ],
  },
  {
    path: 'admindashboard',
    component: AdmindashboardComponent,
    //canActivate: [authGuard],
    data: { roles: [UserRole.Admin] },
    children: [
      { path: '', component: MainpageadminComponent },
      { path: 'adminlistBookings', component: AdminlistbookingsComponent },
      { path: 'adminlistHouses', component: AdminlistHousesComponent },
      { path: 'adminmaintenancereqlist', component: AdminmaintenancereqlistComponent },
      { path: 'adminlistusersAccount', component: AdminlistusersAccountComponent },
      { path: 'admincreateuser', component: AdmincreateuserComponent },
      { path: 'adminuserslist', component: AdminuserslistComponent },
      { path: 'adminprofile/:id', component: AdminprofileComponent },
      
    ],
  },

  { path: 'booking/success', component: BookingSuccessComponent },
  { path: 'booking/cancel', component: BookingCancelComponent },
  
];
