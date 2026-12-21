import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormGroup, 
         Validators, 
         FormControl, 
         ReactiveFormsModule, 
         FormBuilder } from '@angular/forms';
import { HouseService } from '../../../../services/house/house.service';
import { AuthService } from '../../../../services/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, } from '@angular/router';
import { environment } from '../../../../shared/environment/environments';

@Component({
  selector: 'app-owneredithouse',
  standalone: true,
  imports: [ CommonModule, 
             ReactiveFormsModule,
             CommonModule,
             ReactiveFormsModule,
            ],
  providers: [ToastrService, AuthService, HouseService],
  templateUrl: './owneredithouse.component.html',
  styleUrl: './owneredithouse.component.css'
})
export class OwneredithouseComponent implements OnInit {

// Data that I want to get from URL sended by ownerlisthouses.component
 ItemHouseId: string | null = null; 

 // Use it to show the image preview
 baseUrl = environment.endpointI;

// Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);

  public mainTitle: string = 'Edit House Form';
  public houseeditForm!: FormGroup; 
  public isSubmitting: boolean = false;
  public submitSuccess: boolean = false;
  public submitError: string | null = null;
  public OwnerId: any = "";

// var to handle messages from backend about the register process
id:any=[];
mensajeBackend:any=[];
dataHouse:any=[];
editedhouse:any=[];

// var to handle preview image
imagePreviewUrl: string = "";
imagePreviewUrlfb: string = "";

  // Propiedades añadidas para capturar y renderizar metadatos del binario
  public selectedFile: File | null = null;
  public selectedFileName: string = '';

  public modernHouseDisplayImage: string = 'assets/images/modern-house-render.jpg';

  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly routerParam = inject(ActivatedRoute);
  private readonly toast = inject (ToastrService);
  

  constructor(
    private fb: FormBuilder,
    private houseService: HouseService
  ) {}

  ngOnInit(): void {

        // get the id, sended by the URL, routerParam
        this.routerParam.paramMap.subscribe(params =>{this.ItemHouseId = params.get('id');});
        this.id= this.ItemHouseId;
        this.initForm();
            if (typeof window !== 'undefined') {
                this.OwnerId = this.authService.userId();
                //alert("Im at ownercreatehouse.component - line 73 - ngOnInit - this.OwnerId: " + this.OwnerId);
                        }
        //alert("Estoy en owneredithouse - line 75 - id - id: "+ id);
        this.gethouseData(this.id);
  }


  private initForm(): void {
      
    this.houseeditForm = this.fb.group({

      houseCode: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.maxLength(500)]],
      pincode: ['', [Validators.required, Validators.pattern('^[0-9]+$')]],
      state: ['', [Validators.required]],
      city: ['', [Validators.required]],
      street: ['', [Validators.required]],
      landmark: [''],
      totalRooms: [0, [Validators.required, Validators.min(1)]],
      legalDocuments: [''], 
      image: [null], // optional on edit — existing image is loaded from backend
      RentPrice: [0, [Validators.required, Validators.min(0)]]
    });
  }

  /**
   * Captura el evento de selección de archivo nativo y guarda el objeto binario
   */
  public onFileSelect(event: Event): void {
    const element = event.target as HTMLInputElement;
    if (element.files && element.files.length > 0) {
      this.selectedFile = element.files[0];
      this.selectedFileName = this.selectedFile.name;
      
      // Actualiza el valor interno del control reactivo con el binario del archivo
      this.houseeditForm.patchValue({ image: this.selectedFile });
      this.houseeditForm.get('image')?.updateValueAndValidity();

       // The FileReader API reads the file as a data URL, which is a string representation of the image data.
    const reader = new FileReader();
      reader.onload = (event:any) => {
        this.imagePreviewUrl = event.target.result as string; };
      reader.readAsDataURL(this.selectedFile);
    }

    

  }
 /**** function to get the house information from backend and display it in the form BEG ***/

gethouseData(id:any): void {

    alert("Estoy en owneredithouse - line 108 - gethouseData - id: "+ id);

    // get the data, to fill the form 
    this.houseService.getHouseById(id).pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe((data:any) => {

       alert("Estoy en editproduct - line 123 - data.house.housecode: "+data.house.houseCode
);

      this.houseeditForm.patchValue({
        houseCode: data.house.houseCode,
        booked: data.house.booked,
        RentPrice: data.house.RentPrice,
        state: data.house.state,
        city: data.house.city,
        street: data.house.street,
        pincode: data.house.pincode,
        landmark: data.house.landmark,
        totalRooms: data.house.totalRooms,
        legalDocuments: data.house.legalDocuments,
        description : data.house.description,
        image: data.house.image,
        
      });
    
     this.imagePreviewUrlfb = data.house.image;
    
  }); 
  } //

 /**** function to get the house information from backend and display it in the form END****/
  /**
   * Envía la información construyendo un FormData compatible con Multer (multipart/form-data)
   */
  public onSubmit(): void {

    this.isSubmitting = true;
    this.submitError = null;
    this.submitSuccess = false;

    /*if (this.houseeditForm.invalid) {
      this.markFormGroupTouched(this.houseeditForm);
      return;
    }*/
    alert("Estoy en owneredithouse.component - line 182 - onSubmit ");
    const postData = { ...this.houseeditForm.value };

    // WHEN YOU DON'T CHOOSE A NEW HOUSE IMAGE AND KEEP THE OLD ONE
    if (!this.selectedFile) {

      //alert("Estoy en owneredithouse.component - line 188 - Not selected Files ");
      const oldImage = this.imagePreviewUrlfb;

      this.houseService.edithouseOldImage(postData, this.id, this.OwnerId, oldImage).pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
          
          this.dataHouse = response;
          this.mensajeBackend = this.dataHouse.message;
          this.editedhouse = this.dataHouse.updatedHouse;
  
          //alert("Estoy en Class.component - line 199 - this.mensajeBackend:  "+this.mensajeBackend);
          /*alert("Estoy en Class.component - line 125 - this.newClass:  "
             +this.newClass);*/
  
        if (!this.editedhouse) {     
          if (this.mensajeBackend){
            this.toast.error(this.mensajeBackend);
          }}
  
   if (this.editedhouse) {
        this.toast.success('House Edited successfully');
  
        // reset form: ClassForm
        this.houseeditForm.reset();
  
        // go to /createClass page
        
        this.router.navigateByUrl('/ownerdashboard/Ownercreatehouse', {skipLocationChange: true})// first I go to /home
        .then(() => this.router.navigate(['/ownerdashboard/Ownerlisthouses'])); // then I go to /createClass page
  
        console.log(response);
      }},
      error: (err) => {
        console.log(err);
    
        this.toast.error('Something went wrong');
      },
    });

    }

    // WHEN YOU CHOOSE A NEW IMAGE TO EDIT HOUSE DOCUMENT
    if (this.selectedFile) {
    
    //****************************my backend call block (begining)************************************/
    

  // call the service to delete the image
  this.houseService.deleteImage(this.imagePreviewUrlfb).subscribe((data:any) => {

    alert("Im at OWNEREDITHOUSE.deleteImage - line 239 - Data from backend: " + data.message);});

    this.houseService.edithouse(postData,(this.selectedFile), this.id, this.OwnerId).pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
          
          this.dataHouse = response;
          this.mensajeBackend = this.dataHouse.message;
          this.editedhouse = this.dataHouse.updatedHouse;
  
          /*alert("Estoy en Class.component - line 244 - this.mensajeBackend:  "+this.mensajeBackend);
          alert("Estoy en Class.component - line 245 - this.newClass:  "
             +this.newClass);*/
  
        if (!this.editedhouse) {     
          if (this.mensajeBackend){
            this.toast.error(this.mensajeBackend);
          }}
  
   if (this.editedhouse) {
        this.toast.success('House Edited successfully');
        // reset form: ClassForm
        this.houseeditForm.reset();
        
        this.router.navigateByUrl('/ownerdashboard/Ownercreatehouse', {skipLocationChange: true})// first I go to /home
        .then(() => this.router.navigate(['/ownerdashboard/Ownerlisthouses'])); // then I go to /createClass page
  
        console.log(response);
      }},
      error: (err) => {
        console.log(err);
    
        this.toast.error('Something went wrong');
      },
    });

  }

    //****************************my backend call block (end)************************************/

    // Simulación del ciclo HTTP asíncrono
    
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if ((control as any).controls) {
        this.markFormGroupTouched(control as FormGroup);
      }
    });
  }
}
