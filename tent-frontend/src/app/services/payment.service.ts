import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { InvoiceResponse } from '../models/payment.model';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) { }

  // User endpoints
  getInvoice(username: string, bookingId: number): Observable<InvoiceResponse> {
    return this.http.get<InvoiceResponse>(`${this.apiUrl}/user/${username}/invoice/${bookingId}`);
  }

  downloadInvoicePdf(username: string, bookingId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/user/${username}/invoice/${bookingId}/download`, {
      responseType: 'blob'
    });
  }

  // Admin endpoints
  getAllInvoices(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/invoices?page=${page}&size=${size}`);
  }
}
