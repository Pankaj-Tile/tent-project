import { BookingResponse } from './booking.model';

export interface InvoiceResponse {
  invoiceId: number;
  bookingResponse: BookingResponse;
  username: string;
  invoiceNumber: string;
  invoiceDate: Date;
  totalAmount: number;
  taxes: number;
  tentNumber: string;
}

export interface DashboardOverview {
  totalTents: number;
  availableTents: number;
  occupiedTents: number;
  totalBookings: number;
  totalBookingsToday: number;
  weeklyBookings: number;
  monthlyBookings: number;
  totalUsers: number;
  customerCount: number;
  staffCount: number;
  adminCount: number;
  activeUsers: number;
  inactiveUsers: number;
  totalRevenue: number;
  todayRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  openComplaints: number;
  resolvedComplaints: number;
  pendingComplaints: number;
}
