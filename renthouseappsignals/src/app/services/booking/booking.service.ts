// renthouseappsignals/src/app/services/booking/booking.service.ts
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../shared/environment/environments';
import { AuthService } from '../auth/auth.service';
import {
  BookingList,
  OwnerBookingsResponse,
} from '../../shared/interfaces/booking/booking';
import { MaintenanceRequestItem } from '../../shared/interfaces/maintenancereq/maintenance-request-item';

@Injectable({
  providedIn: 'root'
})
export class BookingService {

  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly myAppUrl = environment.endpoint;
  private readonly myApiUrl = '/api/booking';
  public OwnerId: any = "";

  createBooking(payload: any): Observable<any> {

    //alert("Im at bookingService - line 22 - OwnerId: "+ payload.ownerId);
    //alert("Im at houseService - line 23 - payload.rentPrice: "+ payload.RentPrice);
        
       // Inyección del archivo binario crítico. 
       // El primer parámetro ('image') DEBE coincidir con el campo de tu backend: upload.single('image')
       
       return this.http.post<any>(
      `${this.myAppUrl}${this.myApiUrl}/createbooking`,
       payload,
    );
  }

  // function to get Rented Houses By Tenant Id

  //method Service to List all Houses for tenant list Booked False

getRentedHousesByTenantId(id:any){ 

  //alert("Estoy en booking.service.ts - line 40 - getRentedHousesByTenantId ");
  /*alert ('Estoy en house.service -line 41 - ${this.myAppUrl}${this.myApiUrl}/listAll'
    +`${this.myAppUrl}${this.myApiUrl}/listAllHousesBookedFalse`)*/

  return this.http.get(
    `${this.myAppUrl}${this.myApiUrl}/listAllBookingsByTenantId/${id}`) }
  
  //End of the Block to method Service to List all houses booked by tenant id
//*************************************************************/

getRentedHousesByOwnerId(id: string): Observable<OwnerBookingsResponse> {

  //alert("Estoy en booking.service.ts - line 52 - getRentedHousesByOwnerId ");
  alert ('Estoy en booking.service -line 57 - ${this.myAppUrl}${this.myApiUrl}/listAll'
    +`${this.myAppUrl}${this.myApiUrl}/listAllBookingsByOwnerId/${id}`)

  return this.http.get<OwnerBookingsResponse>(
    `${this.myAppUrl}${this.myApiUrl}/listAllBookingsByOwnerId/${id}`) }
  
  //End of the Block to method Service to List all houses booked by tenant id

// function to update a booking document when the house its checked *************

ChangeHouseCheckedStatus(payload:any ): Observable<any> {
  const id = payload.houseId;
  //alert("Estoy en booking.service.ts - line 64 - id: "+ id);
  //alert("Estoy en booking.service.ts - line 65 - payload.OwnerChecked: "+ payload.OwnerChecked);
  //alert("Estoy en booking.service.ts - line 66 - payload.approvalStatus: "+ payload.approvalStatus);

  const formData = new FormData();
  // Inyección de pares clave/valor del texto ordinario
  formData.append('ownerChecked', payload.OwnerChecked );
  formData.append('approvalStatus', payload.approvalStatus );
  formData.append('RentPrice', payload.RentPrice );

  
      return this.http.put(`${this.myAppUrl}${this.myApiUrl}/updateBookinghousechecked/${id}`, formData);
}

// function to change maintenance request status - Owner Updating Bookind Document
putchangeMaintReqStatus(payload:any ): Observable<any> {
  const id = payload.houseId;
  //alert("Estoy en booking.service.ts - line 82 - id: "+ id);
  //alert("Estoy en booking.service.ts - line 83 - payload.OwnerChecked: "+ payload.OwnerChecked);
  //alert("Estoy en booking.service.ts - line 84 - payload.approvalStatus: "+ payload.approvalStatus);

  const formData = new FormData();
  formData.append('approvalStatus', payload.approvalStatus );

  return this.http.put(`${this.myAppUrl}${this.myApiUrl}/updateBookinghousechecked/${id}`, formData);
}

// function to update booking - create maintenance request  - Tenant Updating Bookind Document
putMaintenanceReqCreate(id:any,payload:any ): Observable<any> {
  
  //alert("Estoy en booking.service.ts - putMaintenanceReqCreate - line 95 - id: "+ id);
  //alert("Estoy en booking.service.ts - putMaintenanceReqCreate - line 96 - payload.maintenaceReques: "+ payload.maintenaceRequest);
  

  const formData = new FormData();
  formData.append('maintenaceRequest', payload.maintenaceRequest );

  return this.http.put(`${this.myAppUrl}${this.myApiUrl}/bookinghousecreatemaintreq/${id}`, formData);
}

//*************************************************************/
// function to get all bookings documents
getAllBookingsDocuments(): Observable<BookingList[]> {
  return this.http.get<{success: boolean, data: BookingList}>(
    `${this.myAppUrl}${this.myApiUrl}/listAllBookingsDocuments`
  ).pipe(
    map((response: any) => {
      const payload = Array.isArray(response)
        ? response
        : response?.data ?? response?.bookings ?? response?.results ?? [];

      return Array.isArray(payload) ? (payload as BookingList[]) : [];
    })
  );
}
  
  //End of the Block to method Service to List all bookings documents

// function to get all bookings documents
getAllBookingsMaintenanceRequest(): Observable<MaintenanceRequestItem[]> {
  return this.http.get<{success: boolean, data: MaintenanceRequestItem }>(
    `${this.myAppUrl}${this.myApiUrl}/listAllBookingsDocuments`
  ).pipe(
    map((response: any) => {
      const payload = Array.isArray(response)
        ? response
        : response?.data ?? response?.bookings ?? response?.results ?? [];

      return Array.isArray(payload) ? (payload as MaintenanceRequestItem[]) : [];
    })
  );
}

// function to update a booking document, erasing the maintenance request when Admin updates the booking *************

editbookingdeletemaintreq(id:any ): Observable<any> {

  const formData = new FormData();

  // Inyección de pares clave/valor del texto ordinario
  formData.append('maintenaceRequest', '');
  formData.append('maintenaceRequestStatus', 'None');
 
  
      return this.http.put(`${this.myAppUrl}${this.myApiUrl}/bookingupdatemaintreq/${id}`, formData);
}

//End of the Block to method OR FUNCTION to Edit a saved booking
//*************************************************************/


}




