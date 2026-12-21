import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { CopyrightDirective } from '../../../directives/copyright.directive';
import { bootstrapTwitter, 
         bootstrapFacebook, 
         bootstrapInstagram,
         bootstrapLinkedin,
         bootstrapEnvelope,
         bootstrapPhoneVibrateFill,
   } from '@ng-icons/bootstrap-icons';

@Component({
  selector: 'app-footer',
  standalone: true,
    providers: [provideIcons({ bootstrapTwitter, 
                     bootstrapFacebook, 
                     bootstrapInstagram,
                     bootstrapLinkedin,
                     bootstrapEnvelope,
                     bootstrapPhoneVibrateFill })],
    imports: [ 
               NgIcon,
               CopyrightDirective,
              ],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent {

}
