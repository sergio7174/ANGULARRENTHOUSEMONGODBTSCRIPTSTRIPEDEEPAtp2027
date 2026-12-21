import { Component } from '@angular/core';
import{ OwnercreatehouseComponent } from '../../../components/owner/house/ownercreatehouse/ownercreatehouse.component';

@Component({
  selector: 'app-createhouse',
  standalone: true,
  imports: [OwnercreatehouseComponent],
  templateUrl: './createhouse.component.html',
  styleUrl: './createhouse.component.css'
})
export class CreatehouseComponent {

}
