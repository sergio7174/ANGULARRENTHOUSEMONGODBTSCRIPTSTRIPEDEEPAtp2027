// renthouseappsignals/src/app/services/house/house.service.ts
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../shared/environment/environments';
import { CreateHousePayload, House } from '../../shared/interfaces/house/house';
import { AuthService } from '../auth/auth.service';

export interface OwnerHousesResponse {
  message: string;
  total: number;
  availableHousesRaw: House[];
}

@Injectable({
  providedIn: 'root'
})
export class HouseService {

  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly myAppUrl = environment.endpoint;
  private readonly myApiUrl = '/api/house';
  public OwnerId: any = "";

  createHouse(payload: any, selectedFile:any, OwnerId:any, OwnerEmail: any, OwnerName:any): Observable<any> {
    
    //alert("Im at houseService - line 21 - OwnerId: "+ OwnerId);
    //alert("Im at houseService - line 22 - payload.rentPrice: "+ payload.RentPrice);
    /* ==========================================================================
       CONSTRUCCIÓN EXCLUSIVA PARA MULTER: Uso obligatorio de FormData
       ========================================================================== */
       const formData:any = new FormData();
    
       // Inyección de pares clave/valor del texto ordinario
       formData.append('houseCode', payload.houseCode);
       formData.append('ownerfullname', OwnerName);
       formData.append('owneremail', OwnerEmail );
       formData.append('ownerId', OwnerId );
       formData.append('description', payload.description);
       formData.append('booked', false);
       formData.append('pincode', payload.pincode);
       formData.append('state', payload.state);
       formData.append('city', payload.city);
       formData.append('street', payload.street);
       formData.append('landmark', payload.landmark);
       formData.append('totalRooms', String( payload.totalRooms));
       formData.append('RentPrice', String( payload.RentPrice));
       formData.append('legalDocuments', payload.legalDocuments);
       formData.append('image', selectedFile);
        
       // Inyección del archivo binario crítico. 
       // El primer parámetro ('image') DEBE coincidir con el campo de tu backend: upload.single('image')
       
       return this.http.post<any>(
      `${this.myAppUrl}${this.myApiUrl}/createhouse`,
       formData,selectedFile,
    );
  }

// function to edit a house document *************

edithouse(payload:any, selectedFile:any, id:any, OwnerId:any): Observable<any> {

  const formData = new FormData();

  // Inyección de pares clave/valor del texto ordinario
  formData.append('houseCode', payload.houseCode);
  formData.append('ownerId', OwnerId );
  formData.append('description', payload.description);
  formData.append('pincode', payload.pincode);
  formData.append('state', payload.state);
  formData.append('city', payload.city);
  formData.append('street', payload.street);
  formData.append('landmark', payload.landmark);
  formData.append('totalRooms', String( payload.totalRooms));
  formData.append('RentPrice', String( payload.RentPrice));
  formData.append('legalDocuments', payload.legalDocuments);
  formData.append('image', selectedFile);
  
      return this.http.put(`${this.myAppUrl}${this.myApiUrl}/update-house/${id}`, formData);
}

//End of the Block to method OR FUNCTION to Edit a saved house
//*************************************************************/

  // function to edit a house document keeping the old image*************

  edithouseOldImage(payload:any, id:any, OwnerId:any, Oldimage:any): Observable<any> {

    // YOU USE THIS WAY OF DATA INSTEAD OF const formData = new FormData(), CAUSE
    // YOU ARE NOT USING THE FILE IMAGE TO MULTER

    const houseData = {

    'houseCode': payload.houseCode,
    'ownerId': OwnerId,
    'description': payload.description,
    'booked': payload.booked,
    'pincode': payload.pincode,
    'state': payload.state,
    'city': payload.city,
    'street': payload.street,
    'landmark': payload.landmark,
    'totalRooms': payload.totalRooms,
    'RentPrice': payload.RentPrice,
    'legalDocuments': payload.legalDocuments,
    'image': Oldimage


    }
    
        return this.http.put(`${this.myAppUrl}${this.myApiUrl}/update-houseOLdImage/${id}`, houseData);
  }
  
  //End of the Block to method OR FUNCTION to Edit a saved house
  //*************************************************************/
//method Service to List all Houses for tenant list Booked False

getAllHouses(): Observable<House[]> {

  //alert("Estoy en house.service.ts - getAllHouses- line 115");
  /*alert ('Estoy en house.service -line 116 - ${this.myAppUrl}${this.myApiUrl}/listAll'
    +`${this.myAppUrl}${this.myApiUrl}/listAllHouses`)*/

  return this.http.get<{ success: boolean, data: House[] }>(`${this.myAppUrl}${this.myApiUrl}/listAllHouses`).pipe(
    map((response: any) => {
      const payload = Array.isArray(response)
        ? response
        : response?.data ?? response?.houses ?? response?.results ?? [];

      return Array.isArray(payload) ? (payload as House[]) : [];
    })
  );
}
  //End of the Block to method Service to List all Houses
//*************************************************************/
//method Service to List all Houses for tenant list Booked False

getAvailableHousesBookedFalse(){ 

  //alert("Estoy en house.service.ts - getAvailableHousesBookedFalse- line 135");
  /*alert ('Estoy en house.service -line 136 - ${this.myAppUrl}${this.myApiUrl}/listAll'
    +`${this.myAppUrl}${this.myApiUrl}/listAllHousesBookedFalse`)*/

  return this.http.get(
    `${this.myAppUrl}${this.myApiUrl}/listAllHousesBookedFalse`) }
  
  //End of the Block to method Service to List all Houses Booked False
//*************************************************************/
//method Service to List all Houses

getAvailableHouses(){ 
  alert("Estoy en house.service.ts - getAvailableHouses- line 147");
  /*alert ('Estoy en house.service -line 148 - ${this.myAppUrl}${this.myApiUrl}/listAll'
    +`${this.myAppUrl}${this.myApiUrl}/listAllHousesBookedFalse`)*/
  return this.http.get(
    `${this.myAppUrl}${this.myApiUrl}/listAllHouses`) }
  //End of the Block to method Service to List all houses
//*************************************************************/

  // function to get all houses by Owner booking false *************
  getHousesByOwnerBfalse(ownerId: string): Observable<OwnerHousesResponse> {

    //alert ("Estoy en houseService - line 158 - getHouses - ownerId: " + ownerId);
    
    return this.http.get<OwnerHousesResponse>(
      `${this.myAppUrl}${this.myApiUrl}/listAllbyOwnerBfalse/${ownerId}`,
      { headers: this.getAuthHeaders(), 
        //params: { ownerId }      
      }
    );
  }

// function to get all houses by Owner booking true *************
getHousesByOwnerBtrue(ownerId:any): Observable<any[]> {
  //alert ("Estoy en houseService - line 170 - getHouses - ownerId: " + ownerId);
  return this.http.get<any[]>(
    `${this.myAppUrl}${this.myApiUrl}/listAllbyOwnerBtrue/${ownerId}`,
    { headers: this.getAuthHeaders(), 
      //params: { ownerId }
    }
  );
}

// function to get all houses by Owner Id *************
getHousesByOwnerId(ownerId:any): Observable<any[]> {
  //alert ("Estoy en houseService - line 181 - getHouses - ownerId: " + ownerId);
  return this.http.get<any[]>(
    `${this.myAppUrl}${this.myApiUrl}/GetListAllHousesByOwnerId/${ownerId}`,
    { headers: this.getAuthHeaders(), 
      //params: { ownerId }
    }
  );
}

// function to get all houses by Owner  *************
getHousesByOwner(ownerId:any): Observable<any[]> {
  //alert ("Estoy en houseService - line 192 - getHouses - ownerId: " + ownerId);
  return this.http.get<any[]>(
    `${this.myAppUrl}${this.myApiUrl}/GetListAllHousesByOwner/${ownerId}`,
    { headers: this.getAuthHeaders(), 
      //params: { ownerId }
    }
  );
}
  // function to get house by id *************
  getHouseById(id: string): Observable<House> {
    //alert ("Estoy en houseService - line 202 - getHouseById - Id: " + id);
    return this.http.get<House>(
      `${this.myAppUrl}${this.myApiUrl}/get-single-House/${id}`,
      { headers: this.getAuthHeaders() }
    );
  }
  // function to get AuthHeaders *************
  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

//*************************************************************/
//method Service to delete a house image in backend server
deleteImage(image:any){
  //alert("Estoy en house.service.ts - delete Image line 219, image:"+image);
  const uploadData = {image};
  //alert("Estoy en house.service.ts - delete Image line 221, image:"+ uploadData);  
    // first I will Erase The image in Uploads dir in BackEnd
  return this.http.post(`${this.myAppUrl}${this.myApiUrl}/delete-image`,uploadData);
}

deleteHouse(id:any){ 
  //alert("Estoy en house.service.ts - deleteHuouse line 227, id:" + id);
  return this.http.delete( `${this.myAppUrl}${this.myApiUrl}/delete-house/${id}`,)
}

// function to update a house document when the house its booked *************

edithouseupdatebooked(payload: { booked: boolean }, id: string): Observable<any> {
  return this.http.put(
    `${this.myAppUrl}${this.myApiUrl}/update-housebooked/${id}`,
    { booked: payload.booked },
  );
}
//End of the Block to method OR FUNCTION to Edit a saved house
//*************************************************************/
}


