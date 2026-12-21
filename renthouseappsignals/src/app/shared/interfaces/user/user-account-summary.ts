// Structured Interface representing the aggregated client item row
export interface UserAccountSummary {
  userId: string;
  fullName: string;
  email: string;
  role: 'Owner' | 'Tenant';
  houseCode: string;
  userImage: string;
  rentPrice: number;
  totalPropertiesCount: number;
  totalAccountAmount: number;
  rawBookingId: string;
}
