// renthouseappsignals/src/app/services/auth/auth.service.ts
import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID, inject, signal, computed, effect } from '@angular/core';
import { Observable, of, throwError, catchError, map, } from 'rxjs';
import { environment } from '../../shared/environment/environments';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { User } from '../../shared/interfaces/auth/auth';
import {RegisterPostData} from '../../shared/interfaces/auth/auth';
import { LoginPostData } from '../../shared/interfaces/auth/auth';
import { ToastrService } from 'ngx-toastr';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  // 1. Initialize signals from localStorage or default 'guest'
  
  userRole = signal<string>(localStorage.getItem('userRole') || 'guest');
  userEmail = signal<string>(localStorage.getItem('userEmail') || 'None');
  userChoise = signal<string>(localStorage.getItem('userChoise') || 'None');
  userName = signal<string>(localStorage.getItem('userName') || 'None');
  userImage = signal<string>(localStorage.getItem('userImage') || 'None');
  userId = signal<string>(localStorage.getItem('userId') || 'None');


  UserName:string | null ='';
  IsAdmin:any ='';
  OptionSelected: any = '';
  
  private readonly myAppUrl: string;
  private readonly myApiUrl: string;
  private readonly authTokenKey = 'token'; // Usar el mismo nombre de clave en localStorage
  private readonly loggedInUserKey = 'loggedInUser';
  private readonly userRoleKey = 'userRole';
  private readonly userNameKey = 'userName';
  private readonly userEmailKey = 'userEmail';
  private readonly userIdKey = 'userId';
  private readonly toast =  inject(ToastrService);
  
  constructor( private readonly http: HttpClient,
               @Inject (PLATFORM_ID) private readonly platformId: Object,
               private readonly router: Router,
    ) {

     // 2. Effect: Automatically update localStorage when signal changes [2]
    effect(() => { localStorage.setItem('userRole', this.userRole()); });
    effect(() => { localStorage.setItem('userChoise', this.userChoise()); });
    effect(() => { localStorage.setItem('userName', this.userName()); });
    effect(() => { localStorage.setItem('userImage', this.userImage()); });
    effect(() => { localStorage.setItem('userId', this.userId()); });
    effect(() => { localStorage.setItem('userEmail', this.userEmail()); });


    this.myAppUrl = environment.endpoint;
    this.myApiUrl = '/api/auth';
    this.checkAuthentication();
  }

    // set role function to update the userRole signal and consequently localStorage
    setRole(role: string) { this.userRole.set(role);}
    // set Email function to update the userEmail signal and consequently localStorage
    setUserEmail(email: string) { this.userEmail.set(email);}
    // set choice function to update the userChoise signal and consequently localStorage
    setChoise(choise: string) { this.userChoise.set(choise);}
    // set username function to update the Username signal and consequently localStorage
    setUserName(userName: string) { this.userName.set(userName);}
    // set image function to update the UserImage signal and consequently localStorage
    setImage(image: string) { this.userImage.set(image);}
    // set userId function to update the UserId signal and consequently localStorage
    setUserId(userId: string) { this.userId.set(userId);}
    
    login(credentials: LoginPostData) {
      //alert ("Estoy en registerUser - authService - line 74");
      //alert ("Estoy en registerUser - authService - line 75 - {this.myAppUrl}${this.myApiUrl}:  "+`${this.myAppUrl}${this.myApiUrl}`);
      return this.http.post(`${this.myAppUrl}${this.myApiUrl}/login`, credentials)
   }


  setToken(token: string): void {
    //console.log('Saving token to local storage, token');
    localStorage.setItem(this.authTokenKey, token);
  }

  setLoggedInUser(user: User): void {
    //console.log('Saving authenticated user to local storage:', user);
    localStorage.setItem(this.loggedInUserKey, JSON.stringify(user));
  }


  isAuthenticated(): boolean {

    const authToken = this.getToken();
    
    //alert('Estoy en authServices isAuthenticated() -line 95 - Verifying authentication...authToken: '+ authToken);

    console.log('It is authenticated?', !!authToken);
    return !!authToken;
  
  }

getToken(): string | null {
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem(this.authTokenKey);
      //console.log('Getting token from local storage:', token);
      return token;
    }
    return null;
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.authTokenKey); // Remove token from localStorage
      localStorage.removeItem(this.loggedInUserKey); // Remove user data from localStorage
      localStorage.removeItem(this.userRoleKey); // Remove userRole data from localStorage
      localStorage.removeItem(this.userIdKey); // Remove userId data from localStorage
      localStorage.removeItem(this.userNameKey); // Remove userName data from localStorage
      localStorage.removeItem(this.userEmailKey); // Remove userEmail data from localStorage
    }
    this.router.navigate(['/home']);
  }

  isLoggedIn(): boolean {
    return this.isAuthenticated();
  }

  getLoggedInUserData(): Observable<User> {
    if (isPlatformBrowser(this.platformId)) {
      // loggedInUserKey comes from login.component.ts - line 264: this.setLoggedInUser(user);
      const userData = localStorage.getItem(this.loggedInUserKey);
      if (userData) {
        const user: User = JSON.parse(userData);
        console.log('Authenticated user data:', user);
        return of(user);
      } else {
        console.error('No user data found in local storage');
        return throwError(() => 'No user data found in local storage');
      }
    } else {
      console.error('The localStorage object is not defined in this environment.');
      //return throwError();
      return throwError(() => 'The localStorage object is not defined in this environment.');
    }
  }
  getUserId(): Observable<any> {
    if (isPlatformBrowser(this.platformId)) {
      const userData = localStorage.getItem(this.loggedInUserKey);
      if (userData) {
        const user: User = JSON.parse(userData);
        return of(user._id);
      } else {    
        console.error('No se encontraron datos del usuario en el almacenamiento local.');
        //return throwError();
        return throwError(() => 'No se encontraron datos del usuario en el almacenamiento local.');
        
      }
    } else {
      console.error('The localStorage object is not defined in this environment.'); 
      return throwError(() => 'The localStorage object is not defined in this environment.');
    }
  }

  registerUser(postData: RegisterPostData, selectedFile: any) {
    /*alert ("Estoy en registerUser - authService - line 164");
    alert ("Estoy en registerUser - authService - line 165 - {this.myAppUrl}${this.myApiUrl}:  "+`${this.myAppUrl}${this.myApiUrl}`);*/
  // Access sessionStorage here
    this.OptionSelected = this.userChoise();
    //alert("Im at registerUser - authService - line 168 - this.OptionSelected: "+ this.OptionSelected);
    //createmember( member:any): Observable<any> {
  const uploadData = new FormData();

  //alert("Im at registerUser - authService - line 172 - selectedFile: "+ selectedFile);

  uploadData.append("fullName", postData.fullName);
  uploadData.append("email", postData.email);
  uploadData.append("password", postData.password);
  uploadData.append("ide", postData.ide);
  uploadData.append("phoneNumber", postData.phoneNumber);
  uploadData.append("role", this.OptionSelected);
  uploadData.append("image", selectedFile);

    return this.http.post(`${this.myAppUrl}${this.myApiUrl}/signUp`, uploadData, selectedFile);
 }

 getOneAdmin(){
  //alert ("Estoy en registerUser - authService - line 186");
  return this.http.get(`${this.myAppUrl}${this.myApiUrl}/getoneadmin`)
 }

 checkAuthentication(): void {
  if (!this.isAuthenticated() && isPlatformBrowser(this.platformId)) {
   // console.log('It is not authenticated. Redirecting to login.');
   //this.toast.error('Usuario No autenticado', '¡Please Log In!');
    //alert('Estoy en authServices checkAuthentication -line 194 - Not authenticatited');

    setTimeout(() => {
      this.router.navigate(['/']);
    }, 0);
  } else {
    //console.log('It is authenticated.');
    //alert('Estoy en authServices checkAuthentication -line 201 - authenticatited: ');
    //this.toast.success('User authenticated successfully ', '¡Welcome Again!');
  }
}

 
}



  
