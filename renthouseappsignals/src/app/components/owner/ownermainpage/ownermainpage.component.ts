import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OwnermainpagesecleftComponent } from './ownermainpagesecleft/ownermainpagesecleft.component';
import { OwnermainpagesecrightComponent } from './ownermainpagesecright/ownermainpagesecright.component';




@Component({
  selector: 'app-ownermainpage',
  standalone: true,
  imports: [ OwnermainpagesecleftComponent, 
             OwnermainpagesecrightComponent],
  providers: [],
  templateUrl: './ownermainpage.component.html',
  styleUrl: './ownermainpage.component.css'
})
export class OwnermainpageComponent {

  // Titles required by specifications
  public mainDashboardTitle: string = 'Owner Dashboard';

  

}
