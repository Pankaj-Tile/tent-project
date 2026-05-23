import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserResponse, RegisterRequest, AdminUserResponse, UpdateUserStatusRequest } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) { }

  // User endpoints
  getProfile(username: string): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.apiUrl}/user/${username}/profile`);
  }

  updateProfile(username: string, request: RegisterRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.apiUrl}/user/${username}/profile`, request);
  }

  // Admin profile endpoints
  getAdminProfile(username: string): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.apiUrl}/admin/${username}/profile`);
  }

  updateAdminProfile(username: string, request: RegisterRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.apiUrl}/admin/${username}/profile`, request);
  }

  // Admin endpoints
  getAllUsers(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/users?page=${page}&size=${size}`);
  }

  getAllUsersPaginated(page: number = 0, size: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/user/all?page=${page}&size=${size}`);
  }

  addUser(request: RegisterRequest): Observable<AdminUserResponse> {
    return this.http.post<AdminUserResponse>(`${this.apiUrl}/admin/users`, request);
  }

  updateUser(userId: number, request: RegisterRequest): Observable<AdminUserResponse> {
    return this.http.put<AdminUserResponse>(`${this.apiUrl}/admin/users/${userId}`, request);
  }

  updateUserProfile(username: string, request: any): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.apiUrl}/user/${username}`, request);
  }

  updateUserStatus(userId: number, request: UpdateUserStatusRequest): Observable<AdminUserResponse> {
    return this.http.patch<AdminUserResponse>(`${this.apiUrl}/admin/users/${userId}/status`, request);
  }

  toggleUserStatus(username: string): Observable<string> {
    return this.http.put(`${this.apiUrl}/user/${username}/toggle-status`, {}, { responseType: 'text' });
  }

  deleteUser(username: string): Observable<string> {
    return this.http.delete(`${this.apiUrl}/user/${username}`, { responseType: 'text' });
  }
}
