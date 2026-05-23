import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { BookingRequest, BookingResponse } from '../models/booking.model';
import { InvoiceResponse } from '../models/payment.model';

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) { }

  // User endpoints
  bookTent(username: string, tentId: number, booking: BookingRequest): Observable<InvoiceResponse> {
    return this.http.post<InvoiceResponse>(`${this.apiUrl}/user/${username}/book/${tentId}`, booking);
  }

  getUserBookings(username: string, page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get(`${this.apiUrl}/user/${username}/bookings`, { params });
  }

  getBookingByIdForUser(username: string, bookingId: number): Observable<BookingResponse> {
    return this.http.get<BookingResponse>(`${this.apiUrl}/user/${username}/bookings/${bookingId}`);
  }

  cancelBooking(username: string, bookingId: number): Observable<string> {
    return this.http.put(`${this.apiUrl}/user/${username}/cancel/${bookingId}`, {}, { responseType: 'text' });
  }

  rescheduleBooking(username: string, bookingId: number, request: BookingRequest): Observable<BookingResponse> {
    return this.http.put<BookingResponse>(`${this.apiUrl}/user/${username}/reschedule/${bookingId}`, request);
  }

  confirmBookingAfterOtp(username: string, bookingId: number): Observable<BookingResponse> {
    return this.http.put<BookingResponse>(`${this.apiUrl}/user/${username}/confirm/${bookingId}`, {});
  }

  // Admin endpoints
  getAllBookings(page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get(`${this.apiUrl}/admin/bookings`, { params });
  }

  getBookingById(bookingId: number): Observable<BookingResponse> {
    return this.http.get<BookingResponse>(`${this.apiUrl}/admin/bookings/${bookingId}`);
  }

  addBookingByAdmin(username: string, tentId: number, request: BookingRequest): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(`${this.apiUrl}/admin/${username}/add/booking/${tentId}`, request);
  }

  updateBookingStatus(id: number, status: string): Observable<BookingResponse> {
    return this.http.put<BookingResponse>(`${this.apiUrl}/admin/bookings/${id}?status=${status}`, {});
  }

  cancelBookingByAdmin(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/bookings/${id}`);
  }

  // Get active bookings for complaint (CHECKED_IN, CHECKED_OUT, CANCELLED)
  getActiveBookingsForComplaint(username: string, page: number = 0, size: number = 100): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get(`${this.apiUrl}/user/${username}/bookings/active`, { params });
  }
}
