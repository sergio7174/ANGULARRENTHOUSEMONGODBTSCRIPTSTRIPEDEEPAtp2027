
// renthouseappsignals/src/app/components/auth/login/login.component.ts
import { Component, inject , DestroyRef, PLATFORM_ID, Inject, OnInit } from '@angular/core';
// to handle the subscribe method to the service, I have to use it to unsubscribe to the subscribe service call
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../services/auth/auth.service';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { NgIcon, provideIcons} from '@ng-icons/core';
import { PasswordModule } from 'primeng/password';
import { CommonModule } from '@angular/common';
import { bootstrapMailbox2Flag,
         bootstrapKeyFill,
 } from '@ng-icons/bootstrap-icons';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ CommonModule,
             ReactiveFormsModule,
             NgIcon,
             RouterLink,
             PasswordModule,
],
providers: [provideIcons({ bootstrapMailbox2Flag, bootstrapKeyFill })],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {

// var to handle subscription and unsubscription to service  
private readonly destroyRef = inject(DestroyRef);
private readonly authTokenKey = 'token'; // Usar el mismo nombre de clave en localStorage
private readonly loggedInUserKey = 'loggedInUser';

form: FormGroup;
hidePassword: boolean = true;

/*** vars to handle login req user data */

mensajeBackend:any='';
dataUser:any=[];
token: any = '';
userRole:any | null ='';
userEmail:any | null ='';
userNameLogin:any | null ='';
user:string | undefined ='';
userId:any | null ='';
image:any | null ='';

// Access sessionStorage here
OptionSelected: any = "";
haveAdmin: string ="";


private readonly authService= inject(AuthService);
private readonly router = inject(Router);
private readonly fb =  inject (FormBuilder);
private readonly toast = inject (ToastrService);

constructor( @Inject (PLATFORM_ID) private readonly platformId: Object,
   ) {

  this.form = this.fb.group({
    email: ['', [
      Validators.required,
      Validators.pattern(/[a-z0-9\._%\+\-]+@[a-z0-9\.\-]+\.[a-z]{2,}$/),
    ]],
    password: ['', [Validators.required]],
  });
}

ngOnInit(): void {

   this.OptionSelected = this.authService.userChoise();
       //alert("Im at login.component - line 78 - ngOnInit - OptionSelected: " + this.OptionSelected);
     if (this.OptionSelected == 'Admin') {
       // To call this function is for allowing the register option the first time
       // that the system runs to create the admin user, who will handle the admin section
       //alert("Im at login.component - line 82 - ngOnInit - OptionSelected === Admin:  " + this.OptionSelected);
      this.getThereIsAdmin(); 
    }
   if (this.OptionSelected != 'Admin') {
     this.haveAdmin = 'NoAdmin';
     //alert("Im at login.component - line 90 - ngOnInit - this.OptionSelected != 'Admin'- this.haveAdmin: " + this.haveAdmin);
    }
  }

 /*** Function to check if there is an Admin in database */
getThereIsAdmin() {
  this.authService.getOneAdmin().pipe(
    takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ( response:any ) => {
       const haveAdmin = response.haveAdmin;
       const adminExists =
         haveAdmin === 'Admin' ||
         haveAdmin === true ||
         haveAdmin === 'true';

       this.haveAdmin = adminExists ? 'YesAdmin' : 'NoAdmin';
       //alert("Estoy en login.component - line 115 - this.haveAdmin:  "+this.haveAdmin);
    },
    error: () => {
      this.toast.error('Error to get Admin Data.');
      this.haveAdmin = 'NoAdmin'; // show register if API fails on first setup
    }
      },
  );
}

login() {
if (this.form.invalid) {
  this.toast.error('Error','Por favor, completa todos los campos requeridos.');
  return;
}
//alert ("EStoy en login() - login component - line 117");
this.authService.login(this.form.value).pipe(
  takeUntilDestroyed(this.destroyRef)).subscribe({
    next: ( response:any ) => {
    // Manejo de respuesta exitosa
      this.dataUser = response;
      this.mensajeBackend = this.dataUser.message;
      this.image = this.dataUser.user.image;
      //alert ("EStoy en login() - login component - line 125: - this.dataUser.user._id :" + this.dataUser.user._id);
      if (this.dataUser.token){
      this.token = this.dataUser.token;
      //alert("Estoy en login.component login() - line 128: this.token: "+this.token);
      // saving the token in local storage to use it in the app and to check if the user is authenticated or not
      this.setToken(this.token);
      }
      if (this.dataUser.user){
      this.user = this.dataUser.user;
      this.userNameLogin = this.dataUser.user.fullName;
      this.userRole = this.dataUser.user.role;
      this.userEmail = this.dataUser.user.email;
      this.setLoggedInUser(this.user); // save user data in local storage to use it in the app and 
                                       // to check if the user is authenticated or not
      this.userId = this.dataUser.user._id;
      //alert("Estoy en login.component login() - line 119: this.user: "+this.user);
      } else {
        //alert("Estoy en login.component login() - line 121: this.user: No user")
        this.toast.error(this.mensajeBackend);
      }
    // Obtener los datos del usuario autenticado y redirigir
    this.authService.getLoggedInUserData().pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ( user:any ) => {
        if (user) {

          //alert('Im at login.component -line 146 - this.userNameLogin:'+ this.userNameLogin);
          //alert('Im at login.component -line 147 - role:'+ this.userRole);
          //alert ("Estoy en login() - line 148 - userId: "+ this.userId);

              localStorage.setItem('Username', this.userNameLogin);
              localStorage.setItem('role', this.userRole);
              localStorage.setItem('image', this.image);
              localStorage.setItem('userId', this.userId);
              localStorage.setItem('userEmail', this.userEmail);
  
              this.authService.setUserName(this.userNameLogin);
              this.authService.setRole(this.userRole);
              this.authService.setImage(this.image);
              this.authService.setUserId(this.userId);
              this.authService.setUserEmail(this.userEmail);
      
          /*** if user its an admin block  ************/

          if (this.userRole=='Admin') {   
          //alert("EStoy en login.component - line 164 - antes de router.navigate to admindashboard:" +this.userRole);   
              this.toast.success(this.mensajeBackend);
              this.router.navigate(['/admindashboard']); 
         
            } 
          /*** if user its an Owner  ***********************/
          if (this.userRole=='Owner') { 
            //alert("EStoy en login.component - line 138 - this.userRole: "+this.userRole);
            this.toast.success(this.mensajeBackend);
            this.router.navigate(['/ownerdashboard']);
           
          }
          /*** if user its an Tenat  ***********************/
           if (this.userRole=='Tenant') {
            //alert("EStoy en login.component - line 174 - this.userRole: "+this.userRole);
            this.toast.success(this.mensajeBackend);
            this.router.navigateByUrl('/tenantdashboard');  
          }
      } else {
      
        //alert('Im at login.component - line 184 - Error al obtener datos del usuario autenticado:');
        // Redirigir a la página de inicio si no se pueden obtener los datos del usuario
        this.router.navigate(['']); 

      }
    }});
  
  }},
  
);
}

setToken(token: string): void {
//alert('Saving token at Local Storage:'+token);
localStorage.setItem(this.authTokenKey, token);
}

setLoggedInUser(user: any): void {
console.log('Saving authenticated user in local storage:', user);
localStorage.setItem(this.loggedInUserKey, JSON.stringify(user));
}
}


