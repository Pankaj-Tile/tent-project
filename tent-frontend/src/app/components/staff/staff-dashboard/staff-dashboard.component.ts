import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { StaffService } from '../../../services/staff.service';
import { AuthService } from '../../../services/auth.service';
import { ComplaintResponse } from '../../../models/complaint.model';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-staff-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, NavbarComponent],
  templateUrl: './staff-dashboard.component.html',
  styleUrl: './staff-dashboard.component.scss'
})
export class StaffDashboardComponent implements OnInit {
  complaints: ComplaintResponse[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  currentPage: number = 0;
  totalPages: number = 0;
  pageSize: number = 10;
  staffUsername: string = '';
  
  // Modal state
  showResolveModal: boolean = false;
  selectedComplaint: ComplaintResponse | null = null;
  resolutionNotes: string = '';

  // Statistics
  totalAssigned: number = 0;
  newComplaints: number = 0;
  inProgressComplaints: number = 0;
  resolvedComplaints: number = 0;
  showProfileMenu: boolean = false;

  constructor(
    private staffService: StaffService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.staffUsername = this.authService.getUsername() || '';
    this.loadAssignedComplaints();
  }

  loadAssignedComplaints(): void {
    this.loading = true;
    this.staffService.getAssignedComplaints(this.staffUsername, this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.complaints = response.content;
        this.totalPages = response.totalPages;
        this.totalAssigned = response.totalElements;
        this.calculateStatistics();
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load assigned complaints.';
        this.loading = false;
      }
    });
  }

  calculateStatistics(): void {
    this.newComplaints = this.complaints.filter(c => c.status === 'NEW').length;
    this.inProgressComplaints = this.complaints.filter(c => c.status === 'IN_PROGRESS').length;
    this.resolvedComplaints = this.complaints.filter(c => c.status === 'RESOLVED').length;
  }

  openResolveModal(complaint: ComplaintResponse): void {
    this.selectedComplaint = complaint;
    this.resolutionNotes = complaint.resolutionNotes || '';
    this.showResolveModal = true;
  }

  closeResolveModal(): void {
    this.showResolveModal = false;
    this.selectedComplaint = null;
    this.resolutionNotes = '';
  }

  resolveComplaint(): void {
    if (this.selectedComplaint && this.resolutionNotes.trim()) {
      this.loading = true;
      this.staffService.resolveComplaint(this.selectedComplaint.complaintId, this.resolutionNotes).subscribe({
        next: () => {
          this.successMessage = 'Complaint resolved successfully';
          this.closeResolveModal();
          this.loadAssignedComplaints();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to resolve complaint';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
    }
  }

  getStatusClass(status: string): string {
    const statusMap: any = {
      'NEW': 'status-new',
      'IN_PROGRESS': 'status-progress',
      'RESOLVED': 'status-resolved'
    };
    return statusMap[status] || '';
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadAssignedComplaints();
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadAssignedComplaints();
    }
  }

  getPriorityClass(priority: string): string {
    const priorityMap: any = {
      'CRITICAL': 'priority-critical',
      'HIGH': 'priority-high',
      'MEDIUM': 'priority-medium',
      'LOW': 'priority-low'
    };
    return priorityMap[priority] || '';
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  getUsername(): string {
    return this.staffUsername || 'Staff';
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
