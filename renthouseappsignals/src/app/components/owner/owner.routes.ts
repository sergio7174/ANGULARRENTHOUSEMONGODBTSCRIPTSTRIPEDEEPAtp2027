import { Routes } from '@angular/router';
//import{ OwnercreatehouseComponent } from './ownercreatehouse/ownercreatehouse.component';
import { HouseslistComponent } from './house/houseslist/houseslist.component';
import{ CreatehouseComponent } from '../../pages/owner/createhouse/createhouse.component';


export const Ownerroutes: Routes = [
    { path: 'listhouses', component: HouseslistComponent },
    { path: 'createhouse', component: CreatehouseComponent },
];