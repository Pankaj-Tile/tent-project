import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { AuthService } from '../../../services/auth.service';
import { ComplaintResponse } from '../../../models/complaint.model';
import { AdminUserResponse } from '../../../models/user.model';

@Component({
  selector: 'app-complaint-management',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, NavbarComponent],
  templateUrl: './complaint-management.component.html',
  styleUrl: './complaint-management.component.scss'
})
export class ComplaintManagementComponent implements OnInit {
  complaints: ComplaintResponse[] = [];
  staffList: AdminUserResponse[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  selectedComplaint: ComplaintResponse | null = null;
  selectedStaffId: number | null = null;
  showAssignModal: boolean = false;
  showPriorityModal: boolean = false;
  selectedPriority: string = '';
  priorityLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  showProfileMenu: boolean = false;

  constructor(
    private adminService: AdminService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadComplaints();
    this.loadStaffList();
  }

  loadComplaints(): void {
    this.loading = true;
    this.adminService.getAllComplaints().subscribe({
      next: (data) => {
        this.complaints = data;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load complaints.';
        this.loading = false;
      }
    });
  }

  loadStaffList(): void {
    this.adminService.getAllUsers(0, 100).subscribe({
      next: (response) => {
        this.staffList = response.content.filter((user: AdminUserResponse) => 
          user.role === 'STAFF' && user.status === 'ACTIVE'
        );
      },
      error: (error) => {
        console.error('Failed to load staff list', error);
      }
    });
  }

  openAssignModal(complaint: ComplaintResponse): void {
    this.selectedComplaint = complaint;
    this.selectedStaffId = null;
    this.showAssignModal = true;
  }

  closeAssignModal(): void {
    this.showAssignModal = false;
    this.selectedComplaint = null;
    this.selectedStaffId = null;
  }

  assignStaff(): void {
    if (this.selectedComplaint && this.selectedStaffId) {
      this.loading = true;
      this.adminService.assignStaffToComplaint(this.selectedComplaint.complaintId, this.selectedStaffId).subscribe({
        next: () => {
          this.successMessage = 'Staff assigned successfully';
          this.closeAssignModal();
          this.loadComplaints();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to assign staff';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
    }
  }

  getStatusClass(status: string): string {
    const statusMap: any = {
      'NEW': 'status-new',
      'OPEN': 'status-open',
      'IN_PROGRESS': 'status-progress',
      'RESOLVED': 'status-resolved',
      'CLOSED': 'status-closed'
    };
    return statusMap[status] || '';
  }

  openPriorityModal(complaint: ComplaintResponse): void {
    this.selectedComplaint = complaint;
    this.selectedPriority = complaint.priorityLevel || '';
    this.showPriorityModal = true;
  }

  closePriorityModal(): void {
    this.showPriorityModal = false;
    this.selectedComplaint = null;
    this.selectedPriority = '';
  }

  setPriority(): void {
    if (this.selectedComplaint && this.selectedPriority) {
      this.loading = true;
      this.adminService.setPriorityLevel(this.selectedComplaint.complaintId, this.selectedPriority).subscribe({
        next: () => {
          this.successMessage = 'Priority level set successfully';
          this.closePriorityModal();
          this.loadComplaints();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to set priority level';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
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
    return this.authService.getUsername() || 'Admin';
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
