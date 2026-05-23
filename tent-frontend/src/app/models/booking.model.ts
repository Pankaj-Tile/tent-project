export interface BookingRequest {
  checkIn: Date | string;
  checkOut: Date | string;
  adults: number;
  children: number;
  roomId?: number; // Optional: used for admin booking edits (backend still expects roomId)
}

export interface BookingResponse {
  bookingId: number;
  username: string;
  tentId: number;
  tentNumber: string;
  tentType: string;
  tentLocation?: string;
  checkInDate: Date;
  checkOutDate: Date;
  adults: number;
  children: number;
  paymentMethod: string;
  paymentStatus: string;
  totalCost: number;
  status: string;
  invoiceId?: number; // Optional: may be null if invoice not yet generated
}
