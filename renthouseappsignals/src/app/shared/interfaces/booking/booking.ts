export interface CreateBookingPayload {

  ownerId: string;
  tenantId: string;
  houseId: string;
  houseCode: string;
  state: string;
  city: string;
  street: string;
  image: string;
  bookedAt: string;
  ownerChecked: boolean;
  approvalStatus: 'notApplied' | 'approved' | 'rejected';
  leftdays: number;
  ContractInitDay: string;
  RentPrice: number;
  initialAmountToPayStatus: 'Paid' | 'Not Paid';
  contract: boolean;
  maintenaceRequestStatus: string;
  maintenaceRequest: string;
  }    
  
  
  export interface Booking extends CreateBookingPayload {
    _id: string;
    createdAt?: string;
    updatedAt?: string;
  }

  export interface BookingList {
    _id?: string;
    houseCode: string;
    booked: boolean;
    state: string;
    city: string;
    totalRooms: number;
    image: string;
    RentPrice: number;
    ownerChecked: boolean;
    approvalStatus: string;
  }

  export interface OwnerBooking {
    _id: string;
    houseCode?: string;
    state?: string;
    city?: string;
    street?: string;
    image?: string;
    tenantfullname?: string;
    tenantemail?: string;
    bookedAt?: string;
    ownerChecked?: boolean;
    approvalStatus?: string;
    RentPrice?: number;
    leftdays?: number;
    initialAmountToPay?: number;
    lastPaymentDate?: string;
    lastPaymentStatus?: string;
    maintenaceRequest?: string;
  }

  export interface OwnerBookingsResponse {
    message: string;
    total: number;
    ownerbooking: OwnerBooking[];
  }