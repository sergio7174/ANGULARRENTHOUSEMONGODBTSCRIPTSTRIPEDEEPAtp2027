export interface HouseItem {
  _id: any;
  houseCode: string;
  city: string;
  state: string;
  totalRooms: number;
  RentPrice: number;
  booked: boolean;
  image?: string;
}