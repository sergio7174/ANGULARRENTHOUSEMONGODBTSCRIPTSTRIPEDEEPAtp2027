export interface MaintenanceRequest {
  _id: string;
  houseCode: string;
  state: string;
  city: string;
  street: string;
  image: string;
  maintenaceRequest: string; // The text issue description
  maintenaceRequestStatus: 'In Progress' | 'Completed' | 'Rejected' | 'Pending' | 'None';
  updatedAt?: string;
}

