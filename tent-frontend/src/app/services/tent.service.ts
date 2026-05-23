import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { TentRequest, TentResponse, TentAvailabilityRequest, TentAvailability } from '../models/tent.model';

@Injectable({
  providedIn: 'root'
})
export class TentService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) { }

  // User endpoints
  getAllTentsPaginated(page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get(`${this.apiUrl}/user/paged`, { params });
  }

  getTentById(tentId: number): Observable<TentResponse> {
    return this.http.get<TentResponse>(`${this.apiUrl}/user/tents/${tentId}`);
  }

  getAvailableTents(page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get(`${this.apiUrl}/user/available`, { params });
  }

  getAvailableTentsByDate(request: TentAvailabilityRequest, page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.post(`${this.apiUrl}/user/tents/availability`, request, { params });
  }

  getAvailableTentsByFilter(request: TentAvailability, page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.post(`${this.apiUrl}/user/tents/availability/filter`, request, { params });
  }

  // Admin endpoints
  getAllTentsAdmin(): Observable<TentResponse[]> {
    return this.http.get<TentResponse[]>(`${this.apiUrl}/admin/tents`);
  }

  getAllTentsPaginatedAdmin(page: number = 0, size: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get(`${this.apiUrl}/admin/paged`, { params });
  }

  getTentByIdAdmin(tentId: number): Observable<TentResponse> {
    return this.http.get<TentResponse>(`${this.apiUrl}/admin/tents/${tentId}`);
  }

  getAvailableTentsAdmin(): Observable<TentResponse[]> {
    return this.http.get<TentResponse[]>(`${this.apiUrl}/admin/available`);
  }

  addTent(tent: TentRequest): Observable<TentResponse> {
    return this.http.post<TentResponse>(`${this.apiUrl}/admin/addtent`, tent);
  }

  uploadTentsFromCsv(file: File): Observable<TentResponse[]> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<TentResponse[]>(`${this.apiUrl}/admin/addtent/upload`, formData);
  }

  updateTent(tentId: number, tent: TentRequest): Observable<TentResponse> {
    return this.http.put<TentResponse>(`${this.apiUrl}/admin/tents/${tentId}`, tent);
  }

  deleteTent(tentId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/tents/${tentId}`);
  }

  isTentNumberAvailable(tentNumber: string): Observable<{ available: boolean }> {
    const params = new HttpParams().set('tentNumber', tentNumber);
    return this.http.get<{ available: boolean }>(`${this.apiUrl}/admin/check-tent-number`, { params });
  }

  searchAvailableTents(
    checkIn: Date,
    checkOut: Date,
    adults: number,
    children: number,
    pageable: any
  ): Observable<any> {
    const request = { checkIn, checkOut, adults, children };
    return this.getAvailableTentsByDate(request, pageable.page, pageable.size);
  }
}
