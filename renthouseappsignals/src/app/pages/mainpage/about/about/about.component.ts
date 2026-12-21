import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapClockFill,
         bootstrapSearch,
         bootstrapTags
   } from '@ng-icons/bootstrap-icons';


@Component({
  selector: 'app-about',
  standalone: true,
  providers: [provideIcons({  
                     bootstrapSearch, 
                     bootstrapTags,
                     bootstrapClockFill
                    })],
  imports: [ NgIcon ],
  templateUrl: './about.component.html',
  styleUrl: './about.component.css'
})
export class AboutComponent {

}
