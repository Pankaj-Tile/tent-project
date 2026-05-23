export interface TentRequest {
  tentNumber: string;
  tentType: string;
  pricePerNight: number;
  availabilityStatus: string;
  maxOccupancy: number;
  amenities: string;
  location: string;
}

export interface BookedDateRange {
  bookingId: number;
  checkInDate: Date;
  checkOutDate: Date;
}

export interface TentResponse {
  tentId: number;
  tentNumber: string;
  tentType: string;
  pricePerNight: number;
  maxOccupancy: number;
  amenities: string;
  availabilityStatus: string;
  location: string;
  bookedDates: BookedDateRange[];
}

export interface TentAvailabilityRequest {
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
}

export interface TentAvailability {
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
  tentNumber?: string;
  tentType?: string;
  minPrice?: number;
  maxPrice?: number;
  maxOccupancy?: number;
  amenities?: string;
  location?: string;
  sortDirection?: string;
}
