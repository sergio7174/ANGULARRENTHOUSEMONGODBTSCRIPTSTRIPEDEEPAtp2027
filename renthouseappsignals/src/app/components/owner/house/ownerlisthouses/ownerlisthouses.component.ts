import { Component, inject, OnInit, DestroyRef, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HouseService } from '../../../../services/house/house.service';
import { AuthService } from '../../../../services/auth/auth.service';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../../shared/environment/environments';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms'; // Import FormsModule for ngModel

export interface HouseDocument {
  _id: string;
  houseCode: string;
  booked: boolean;
  state: string;
  city: string;
  totalRooms: number;
  image: string;
  RentPrice: number;
}

@Component({
  selector: 'app-ownerlisthouses',
  standalone: true,
  imports: [  FormsModule,
              CommonModule],
  providers: [ToastrService, AuthService, HouseService],
  templateUrl: './ownerlisthouses.component.html',
  styleUrl: './ownerlisthouses.component.css'
})
export class OwnerlisthousesComponent implements OnInit{


  public sectionTitle: string = 'List Owner Houses';
  public allHouses: HouseDocument[] = [];
  public displayedHouses: HouseDocument[] = [];
  public ownerId: any = "";

  baseUrl = environment.endpointI;
  messageclass:any="";
  Datahouse:any = [];
  Data:any = [];

  /*** vars to handle search ******************/

  items: any = [];
  filteredItems: any = [];
  searchTerm: string = '';


  // Paginator tracking controls
  public currentPage: number = 1;
  public itemsPerPage: number = 6; // Balances grids in clean multiples of 3 across lines
  public totalPages: number = 1;
  public isLoading: boolean = false;

  // Declare the following property to inject the DestroyRef service:
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast =  inject(ToastrService);
  // Im injecting the AuthService and ToastrService services, cause Im out of the constructor
  private readonly authService = inject(AuthService);
  private readonly houseService = inject(HouseService);
 

  constructor(private router: Router) {}

  ngOnInit(): void {
   
    if (typeof window !== 'undefined') {
      this.ownerId = this.authService.userId();
      this.fetchHousesByOwner();
    //alert("Im at ownercreatehouse.component - line 55 - ngOnInit - this.OwnerId: " + this.OwnerId);
    }

}

  /**
   * Performs simulated async data-fetching matching specific OwnerId criteria from MongoDB
   */
  public fetchHousesByOwner(): void {
    this.isLoading = true;
    

    /******** block to get the data from backend (Begining) **************************************************/

    //alert("Estoy en listclass-component - line 74 - getDatahouse");
    
    this.houseService.getHousesByOwnerId(this.ownerId).pipe(
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.Datahouse = response;
        this.items = this.Datahouse.houses ?? [];
        this.filteredItems = [...this.items];
        this.allHouses = this.items;
        this.messageclass = this.Datahouse.err;

        if (this.messageclass) {
          this.toast.error(this.messageclass);
        }

        this.calculatePaginationGrid();
        this.isLoading = false;
      },
      error: () => {
        this.toast.error('Failed to load houses.');
        this.isLoading = false;
      }
    });


    /******** block to get the data from backend (end) *******************************************************/

  }

  private calculatePaginationGrid(): void {
    this.totalPages = Math.ceil(this.allHouses.length / this.itemsPerPage) || 1;
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.displayedHouses = this.allHouses.slice(startIndex, endIndex);
  }

  public goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.calculatePaginationGrid();
    }
  }

  /**
   * Action link firing navigational workflow mapping to owneredithoues component
   */
  public onEditHouse(houseId: string): void {
    console.log(`Routing out directly to Edit workflow parameters for Mongoose ID: ${houseId}`);
    this.router.navigate(['/ownerdashboard/owneredithouse/', houseId]);
  }

  /**
   * Dispatches target delete request instructions down toward the backend pipeline
   */
  public onDeleteHouse(Data:any,event:any,index:any): void {
    event.preventDefault();

    if (confirm('Are you certain you wish to delete this house entry from the database?')) {
     
      // *********** block to delete the data from backend (Begining) **************************************************/
       // function to delete house image
    
  alert("EStoy en ownerlisthouses - line 148 - Data.image: " + Data.image);
  // call the service to delete the image
  this.houseService.deleteImage(Data.image).subscribe((data:any) => {

        alert("Im at this.houseService.deleteImage - line 152 - Data from backend: " + data.message);
  });


  this.houseService.deleteHouse(Data._id).subscribe((data) => {
    this.Data.splice(index, 1);

    // to reload page - I go to another page and later to the one that I want To go
    this.router.navigateByUrl('/ownerdashboard/Ownercreatehouse', {skipLocationChange: true})// first I go to /admin
      .then(() => this.router.navigate(['ownerdashboard/Ownerlisthouses'])); // then I go to /furnitureList page

})
      // *********** block to delete the data from backend (end) *******************************************************/
      this.calculatePaginationGrid();
    }
  }

// function to handle search in class list *************

get filteredhouse(): any[] {
  return this.items.filter((item:any) => 
   
    item.houseCode.toLowerCase().includes(this.searchTerm.toLowerCase())
  );
}

}
