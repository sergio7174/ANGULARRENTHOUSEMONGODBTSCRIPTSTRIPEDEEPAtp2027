import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AgentLauncherComponent } from '../../../components/agent/agent-launcher/agent-launcher/agent-launcher.component';


@Component({
  selector: 'app-ownerdashboard',
  standalone: true,
  imports: [ RouterOutlet,
             AgentLauncherComponent ],
  templateUrl: './ownerdashboard.component.html',
  styleUrl: './ownerdashboard.component.css'
})
export class OwnerdashboardComponent {

}
