import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID, inject, signal, computed, effect } from '@angular/core';
import { Observable, of, throwError, catchError, map, } from 'rxjs';
import { environment } from '../../shared/environment/environments';
import { Router } from '@angular/router';
import { User } from '../../shared/interfaces/auth/auth';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private readonly myAppUrl: string;
  private readonly myApiUrl: string;
  private readonly userRoleKey = 'userRole';
 

  constructor( private readonly http: HttpClient,
    @Inject (PLATFORM_ID) private readonly platformId: Object,
    private readonly router: Router,
) {

  this.myAppUrl = environment.endpoint;
  this.myApiUrl = '/api/user';
}

// function to update user profile with new image

updateUserNewImage(userId: any,postData: any, selectedFile: any,UserRole:any) {
  //alert ("Estoy en updateUserNewImage - userService - line 29");
  
const uploadData = new FormData();

//alert("Im at registerUser - authService - line 33 - selectedFile: "+ selectedFile);

uploadData.append("fullName", postData.fullName);
uploadData.append("email", postData.email);
uploadData.append("password", postData.password);
uploadData.append("ide", postData.ide);
uploadData.append("role", UserRole);
uploadData.append("phoneNumber", postData.phoneNumber);
uploadData.append("image", selectedFile);

  return this.http.put(`${this.myAppUrl}${this.myApiUrl}/updateuserNewImage/${userId}`, uploadData, selectedFile);
}

// function to update user profile without change the old image

updateUserOldImage(userId: any,postData: any, Oldimage: any, UserRole:any) {
  
  //alert ("Estoy en updateUserOldImage - userService - line 50 - Oldimage: " + Oldimage);
  
const userData = {

"fullName":postData.fullName,
"email":postData.email,
"password":postData.password,
"ide":postData.ide,
"role":UserRole,
"phoneNumber":postData.phoneNumber,
"image":Oldimage,

}
  return this.http.put(`${this.myAppUrl}${this.myApiUrl}/updateuser/${userId}`, userData);
}


//method Service to get a user By id
getUserById(id:any){ 

  //alert("Estoy en user.service.ts - getUserById line 70, id:"+id);
  
  return this.http.get(`${this.myAppUrl}${this.myApiUrl}/getuserbyid/${id}`)}

//End of the Block to method Service get an user By id
//*************************************************************/

//method Service to delete an user image in backend server

deleteImage(image:any){

  //alert("Estoy en user.service.ts - delete Image line 81, image:"+image);
  const uploadData = {image};
  //alert("Estoy en user.service.ts - delete Image line 83, image:"+ uploadData);  

    // first I will Erase The image in Uploads dir in BackEnd
  return this.http.post(`${this.myAppUrl}${this.myApiUrl}/delete-image`,uploadData);

}

// function to update user profile with new password
putUpdatePassword(password:any, id:any){

  //alert("Im at user.service - line 93 - password: " + password);
  //alert("Im at user.service - line 94 - id: " + id);

  const userData = { "password":password }
  return this.http.put(`${this.myAppUrl}${this.myApiUrl}/updatepassword/${id}`, userData);
}

//*************************************************************/

// function to delete an User

deleteUser(id:any){ 

  
  //alert("Estoy en user.service.ts - deleteuser line 107, id:"+id);

  return this.http.delete( `${this.myAppUrl}${this.myApiUrl}/delete-user/${id}`,)
}
//End of the Block to method Service to delete a member
//*************************************************************/

// function to get the latest maintenance requests
getallusers(): Observable<User[]> {
  return this.http.get<{ success: boolean; data: User[] }>(`${this.myAppUrl}${this.myApiUrl}/getallusers`).pipe(
    map(res => res.data)
  );
}




}
