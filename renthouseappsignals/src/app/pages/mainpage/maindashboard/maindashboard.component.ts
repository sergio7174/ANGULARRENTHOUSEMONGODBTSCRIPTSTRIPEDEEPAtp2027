import { Component } from '@angular/core';
import { MainpageComponent } from '../../../components/mainpage/mainpage/mainpage.component';
import { TopmainmenuComponent } from '../../../components/layouts/topmainmenu/topmainmenu.component';

@Component({
  selector: 'app-maindashboard',
  standalone: true,
  imports:  [MainpageComponent, TopmainmenuComponent],
  templateUrl: './maindashboard.component.html',
  styleUrl: './maindashboard.component.css'
})
export class MaindashboardComponent {

}
