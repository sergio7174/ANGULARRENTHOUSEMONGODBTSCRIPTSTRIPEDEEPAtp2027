import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HouseService } from '../../../../services/house/house.service';
import { AuthService } from '../../../../services/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';


@Component({
  selector: 'app-ownercreatehouse',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  providers: [ToastrService, AuthService, HouseService],
  templateUrl: './ownercreatehouse.component.html',
  styleUrl: './ownercreatehouse.component.css'
})
export class OwnercreatehouseComponent implements OnInit {

// Declare the following property to inject the DestroyRef service:
private readonly destroyRef = inject(DestroyRef);

  public mainTitle: string = 'Create House Form';
  public houseForm!: FormGroup;
  
  public isSubmitting: boolean = false;
  public submitSuccess: boolean = false;
  public submitError: string | null = null;
  public OwnerId: any = "";
  public OwnerName: any = "";
  public OwnerEmail: any = "";


// var to handle messages from backend about the register process
mensajeBackend:any=[];
dataHouse:any=[];
newHouse:any=[];


  // Propiedades añadidas para capturar y renderizar metadatos del binario
  public selectedFile: File | null = null;
  public selectedFileName: string = '';

  public modernHouseDisplayImage: string = 'assets/images/modern-house-render.jpg';

  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  private readonly toast = inject (ToastrService);
  private readonly router = inject(Router);

  constructor(
    private fb: FormBuilder,
    private houseService: HouseService
  ) {}

  ngOnInit(): void {
                        this.initForm();
                        if (typeof window !== 'undefined') {
                          this.OwnerId = this.authService.userId();
                          this.OwnerEmail = this.authService.userEmail();
                          this.OwnerName = this.authService.userName();

      /*alert("Im at ownercreatehouse.component - line 64 - ngOnInit - this.OwnerId: " + this.OwnerId);
      alert("Im at ownercreatehouse.component - line 65 - ngOnInit - this.OwnerEmail: " + this.OwnerEmail);
     alert("Im at ownercreatehouse.component - line 66 - ngOnInit - this.OwnerName: " + this.OwnerName);*/
                        }
  
  }

  private initForm(): void {
    this.houseForm = this.fb.group({
      houseCode: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.maxLength(500)]],
      pincode: ['', [Validators.required, Validators.pattern('^[0-9]+$')]],
      state: ['', [Validators.required]],
      city: ['', [Validators.required]],
      street: ['', [Validators.required]],
      landmark: [''],
      totalRooms: [0, [Validators.required, Validators.min(1)]],
      legalDocuments: [''], 
      image: [null, [Validators.required]], // Inicializado en null para validar el binario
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
      this.houseForm.patchValue({ image: this.selectedFile });
      this.houseForm.get('image')?.updateValueAndValidity();
    }
  }

  /**
   * Envía la información construyendo un FormData compatible con Multer (multipart/form-data)
   */
  public onSubmit(): void {
    if (this.houseForm.invalid || !this.selectedFile) {
      this.markFormGroupTouched(this.houseForm);
      return;
    }

    const postData = { ...this.houseForm.value };
    this.isSubmitting = true;
    this.submitError = null;
    this.submitSuccess = false;

    

    //****************************my backend call block (begining)************************************/
    
    this.houseService.createHouse(postData,(this.selectedFile), this.OwnerId, this.OwnerEmail, this.OwnerName).pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
          
          this.dataHouse = response;
          this.mensajeBackend = this.dataHouse.message;
          this.newHouse = this.dataHouse.NewHouse;
  
          /*alert("Estoy en Class.component - line 124 - this.         mensajeBackend:  "+this.mensajeBackend);
          alert("Estoy en Class.component - line 125 - this.newClass:  "
             +this.newClass);*/
  
        if (!this.newHouse) {     
          if (this.mensajeBackend){
            this.toast.error(this.mensajeBackend);
          }}
  
   if (this.newHouse) {
        this.toast.success('create Class successfully');
        
        //window.location.reload();
  
        // reset form: ClassForm
        this.houseForm.reset();
  
        // go to /createClass page
        
        this.router.navigateByUrl('/ownerdashboard/listhouses', {skipLocationChange: true})// first I go to /home
        .then(() => this.router.navigate(['/ownerdashboard/createhouse'])); // then I go to /createClass page
  
        console.log(response);
      }},
      error: (err) => {
        console.log(err);
    
        this.toast.error('Something went wrong');
      },
    });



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