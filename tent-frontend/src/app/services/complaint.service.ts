import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ComplaintRequest, ComplaintResponse } from '../models/complaint.model';

@Injectable({
  providedIn: 'root'
})
export class ComplaintService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) { }

  // User endpoints
  submitComplaint(username: string, request: ComplaintRequest): Observable<ComplaintResponse> {
    return this.http.post<ComplaintResponse>(`${this.apiUrl}/user/${username}/submitcomplaint`, request);
  }

  getMyComplaints(username: string, page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/user/${username}/my/complaints?page=${page}&size=${size}&sort=submissionDate,desc`);
  }

  confirmResolution(complaintId: number, username: string): Observable<ComplaintResponse> {
    return this.http.put<ComplaintResponse>(`${this.apiUrl}/user/${username}/${complaintId}/confirm`, {});
  }

  reopenComplaint(complaintId: number, username: string): Observable<ComplaintResponse> {
    return this.http.put<ComplaintResponse>(`${this.apiUrl}/user/${username}/${complaintId}/reopen`, {});
  }

  // Admin endpoints
  getAllComplaints(): Observable<ComplaintResponse[]> {
    return this.http.get<ComplaintResponse[]>(`${this.apiUrl}/admin/complaints`);
  }

  assignStaff(complaintId: number, staffId: number): Observable<ComplaintResponse> {
    return this.http.put<ComplaintResponse>(`${this.apiUrl}/admin/complaints/${complaintId}/assign/${staffId}`, {});
  }

  // Staff endpoints
  getAssignedComplaints(staffUsername: string, page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/staff/complaints/${staffUsername}/assigned?page=${page}&size=${size}`);
  }

  resolveComplaint(complaintId: number, resolutionNotes: string): Observable<ComplaintResponse> {
    return this.http.put<ComplaintResponse>(`${this.apiUrl}/staff/complaints/${complaintId}/resolve`, resolutionNotes);
  }
}
