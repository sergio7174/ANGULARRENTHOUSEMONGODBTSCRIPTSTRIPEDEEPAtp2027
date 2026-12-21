export interface CreateHousePayload {
  houseCode: string;
  description: string;
  booked: boolean;
  pincode: string;
  state: string;
  city: string;
  street: string;
  landmark?: string;
  totalRooms: number;
  legalDocuments: string[];
  image: string;
  RentPrice: number;
}

export interface House extends CreateHousePayload {
  _id: string;
  createdAt?: string;
  updatedAt?: string;
}
