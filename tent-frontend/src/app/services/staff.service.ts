import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ComplaintResponse } from '../models/complaint.model';

@Injectable({
  providedIn: 'root'
})
export class StaffService {
  private apiUrl = `${environment.apiUrl}/staff/complaints`;

  constructor(private http: HttpClient) { }

  // Get complaints assigned to staff member (paginated, sorted by latest first)
  getAssignedComplaints(staffUsername: string, page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/${staffUsername}/assigned?page=${page}&size=${size}&sort=submissionDate,desc`);
  }

  // Resolve a complaint
  resolveComplaint(complaintId: number, resolutionNotes: string): Observable<ComplaintResponse> {
    return this.http.put<ComplaintResponse>(`${this.apiUrl}/${complaintId}/resolve`, resolutionNotes, {
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}
