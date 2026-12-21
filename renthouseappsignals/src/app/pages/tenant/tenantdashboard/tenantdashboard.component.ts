import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AgentLauncherComponent } from '../../../components/agent/agent-launcher/agent-launcher/agent-launcher.component';

@Component({
  selector: 'app-tenantdashboard',
  standalone: true,
  imports: [ RouterOutlet,
             AgentLauncherComponent
  ],
  templateUrl: './tenantdashboard.component.html',
  styleUrl: './tenantdashboard.component.css'
})
export class TenantdashboardComponent {

}
