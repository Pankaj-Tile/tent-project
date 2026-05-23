import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DashboardOverview } from '../models/payment.model';
import { AdminUserResponse, RegisterRequest } from '../models/user.model';
import { TentResponse, TentRequest } from '../models/tent.model';
import { BookingResponse, BookingRequest } from '../models/booking.model';
import { ComplaintResponse } from '../models/complaint.model';
import { InvoiceResponse } from '../models/payment.model';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private apiUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) { }

  // ==================== DASHBOARD ====================
  getDashboardOverview(): Observable<DashboardOverview> {
    return this.http.get<DashboardOverview>(`${this.apiUrl}/dashboard`);
  }

  // ==================== TENT MANAGEMENT ====================
  getAllTents(): Observable<TentResponse[]> {
    return this.http.get<TentResponse[]>(`${this.apiUrl}/tents`);
  }

  getTentById(tentId: number): Observable<TentResponse> {
    return this.http.get<TentResponse>(`${this.apiUrl}/tents/${tentId}`);
  }

  getAllTentsPaginated(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/paged?page=${page}&size=${size}`);
  }

  searchAndFilterTents(
    search?: string,
    tentType?: string,
    location?: string,
    minPrice?: number,
    maxPrice?: number,
    availabilityStatus?: string,
    amenities?: string,
    maxOccupancy?: number,
    date?: string,
    page: number = 0,
    size: number = 10
  ): Observable<any> {
    let params = `page=${page}&size=${size}`;
    if (search) params += `&search=${encodeURIComponent(search)}`;
    if (tentType) params += `&tentType=${encodeURIComponent(tentType)}`;
    if (location) params += `&location=${encodeURIComponent(location)}`;
    if (minPrice !== undefined && minPrice !== null) params += `&minPrice=${minPrice}`;
    if (maxPrice !== undefined && maxPrice !== null) params += `&maxPrice=${maxPrice}`;
    if (availabilityStatus) params += `&availabilityStatus=${encodeURIComponent(availabilityStatus)}`;
    if (amenities) params += `&amenities=${encodeURIComponent(amenities)}`;
    if (maxOccupancy !== undefined && maxOccupancy !== null) params += `&maxOccupancy=${maxOccupancy}`;
    if (date) params += `&date=${date}`;
    return this.http.get(`${this.apiUrl}/tents/search?${params}`);
  }

  getAvailableTents(): Observable<TentResponse[]> {
    return this.http.get<TentResponse[]>(`${this.apiUrl}/available`);
  }

  addTent(tentRequest: TentRequest): Observable<TentResponse> {
    return this.http.post<TentResponse>(`${this.apiUrl}/addtent`, tentRequest);
  }

  uploadTentsFromCsv(file: File): Observable<TentResponse[]> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<TentResponse[]>(`${this.apiUrl}/addtent/upload`, formData);
  }

  updateTent(tentId: number, tentRequest: TentRequest): Observable<TentResponse> {
    return this.http.put<TentResponse>(`${this.apiUrl}/tents/${tentId}`, tentRequest);
  }

  deleteTent(tentId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/tents/${tentId}`);
  }

  checkTentNumberAvailability(tentNumber: string): Observable<{ available: boolean }> {
    return this.http.get<{ available: boolean }>(`${this.apiUrl}/check-tent-number`, {
      params: { tentNumber }
    });
  }

  // ==================== USER MANAGEMENT ====================
  getAllUsers(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/users?page=${page}&size=${size}`);
  }

  addUser(registerRequest: RegisterRequest): Observable<AdminUserResponse> {
    return this.http.post<AdminUserResponse>(`${this.apiUrl}/users`, registerRequest);
  }

  updateUser(userId: number, registerRequest: RegisterRequest): Observable<AdminUserResponse> {
    return this.http.put<AdminUserResponse>(`${this.apiUrl}/users/${userId}`, registerRequest);
  }

  updateUserStatus(userId: number, status: string): Observable<AdminUserResponse> {
    const body = { status: status };
    console.log('Updating user status:', userId, body);
    return this.http.patch<AdminUserResponse>(`${this.apiUrl}/users/${userId}/status`, body);
  }

  deleteUser(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/users/${userId}`);
  }

  // ==================== BOOKING MANAGEMENT ====================
  getAllBookings(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/bookings?page=${page}&size=${size}`);
  }

  searchAndFilterBookings(
    search?: string,
    status?: string,
    tentType?: string,
    startDate?: string,
    endDate?: string,
    page: number = 0,
    size: number = 10
  ): Observable<any> {
    let params = `page=${page}&size=${size}`;
    if (search) params += `&search=${encodeURIComponent(search)}`;
    if (status) params += `&status=${encodeURIComponent(status)}`;
    if (tentType) params += `&tentType=${encodeURIComponent(tentType)}`;
    if (startDate) params += `&startDate=${startDate}`;
    if (endDate) params += `&endDate=${endDate}`;
    return this.http.get(`${this.apiUrl}/bookings/search?${params}`);
  }

  getBookingById(bookingId: number): Observable<BookingResponse> {
    return this.http.get<BookingResponse>(`${this.apiUrl}/bookings/${bookingId}`);
  }

  addBookingByAdmin(username: string, tentId: number, request: BookingRequest): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(`${this.apiUrl}/${username}/add/booking/${tentId}`, request);
  }

  updateBookingStatus(bookingId: number, status: string): Observable<BookingResponse> {
    return this.http.put<BookingResponse>(`${this.apiUrl}/bookings/${bookingId}?status=${status}`, {});
  }

  updateBooking(bookingId: number, request: BookingRequest): Observable<BookingResponse> {
    return this.http.put<BookingResponse>(`${this.apiUrl}/bookings/${bookingId}/edit`, request);
  }

  cancelBooking(bookingId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/bookings/${bookingId}`);
  }

  deleteBooking(bookingId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/bookings/${bookingId}/delete`);
  }

  // ==================== INVOICE MANAGEMENT ====================
  getAllInvoices(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/invoices?page=${page}&size=${size}`);
  }

  searchInvoices(invoiceNumber?: string, username?: string, bookingId?: number, page: number = 0, size: number = 10): Observable<any> {
    let params = `page=${page}&size=${size}`;
    if (invoiceNumber) params += `&invoiceNumber=${invoiceNumber}`;
    if (username) params += `&username=${username}`;
    if (bookingId) params += `&bookingId=${bookingId}`;
    return this.http.get(`${this.apiUrl}/invoices/search?${params}`);
  }

  getInvoiceById(invoiceId: number): Observable<InvoiceResponse> {
    return this.http.get<InvoiceResponse>(`${this.apiUrl}/invoices/${invoiceId}`);
  }

  generateInvoiceForBooking(bookingId: number): Observable<InvoiceResponse> {
    return this.http.post<InvoiceResponse>(`${this.apiUrl}/invoices/generate/${bookingId}`, {});
  }

  updateInvoice(invoiceId: number, data: { totalAmount?: number, taxes?: number }): Observable<InvoiceResponse> {
    return this.http.put<InvoiceResponse>(`${this.apiUrl}/invoices/${invoiceId}`, data);
  }

  downloadInvoicePdf(bookingId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/invoices/${bookingId}/download`, {
      responseType: 'blob'
    });
  }

  // ==================== COMPLAINT MANAGEMENT ====================
  getAllComplaints(): Observable<ComplaintResponse[]> {
    return this.http.get<ComplaintResponse[]>(`${this.apiUrl}/complaints`);
  }

  assignStaffToComplaint(complaintId: number, staffId: number): Observable<ComplaintResponse> {
    return this.http.put<ComplaintResponse>(`${this.apiUrl}/complaints/${complaintId}/assign/${staffId}`, {});
  }

  setPriorityLevel(complaintId: number, priorityLevel: string): Observable<ComplaintResponse> {
    return this.http.put<ComplaintResponse>(`${this.apiUrl}/complaints/${complaintId}/priority`, priorityLevel, {
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}
