import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { ComplaintService } from '../../../services/complaint.service';
import { BookingService } from '../../../services/booking.service';
import { AuthService } from '../../../services/auth.service';
import { ComplaintResponse, ComplaintRequest } from '../../../models/complaint.model';

@Component({
  selector: 'app-complaints',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, NavbarComponent],
  templateUrl: './complaints.component.html',
  styleUrl: './complaints.component.scss'
})
export class ComplaintsComponent implements OnInit {
  complaintForm: FormGroup;
  complaints: ComplaintResponse[] = [];
  myBookings: any[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  username: string = '';
  showForm: boolean = false;
  showProfileMenu: boolean = false;

  categories = ['Service', 'Cleanliness', 'Billing', 'Maintenance', 'Other'];

  constructor(
    private fb: FormBuilder,
    private complaintService: ComplaintService,
    private bookingService: BookingService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.complaintForm = this.fb.group({
      bookingId: ['', Validators.required],
      category: ['', Validators.required],
      title: ['', [Validators.required, Validators.minLength(10)]],
      description: ['', [Validators.required, Validators.minLength(20)]]
    });
  }

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    this.loadComplaints();
    this.loadMyBookings();
    
    // Check for bookingId query parameter
    this.route.queryParams.subscribe(params => {
      const bookingId = params['bookingId'];
      if (bookingId) {
        // Pre-select the booking and show the form
        this.complaintForm.patchValue({ bookingId: Number(bookingId) });
        this.showForm = true;
      }
    });
  }

  loadComplaints(): void {
    this.loading = true;
    this.complaintService.getMyComplaints(this.username, 0, 100).subscribe({
      next: (response) => {
        this.complaints = response.content;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load complaints.';
        this.loading = false;
      }
    });
  }

  loadMyBookings(): void {
    this.bookingService.getActiveBookingsForComplaint(this.username, 0, 100).subscribe({
      next: (response) => {
        this.myBookings = response.content;
        console.log('Loaded active bookings for complaint:', this.myBookings);
        if (this.myBookings.length === 0) {
          console.log('No active bookings found (CHECKED_IN, CHECKED_OUT, or CANCELLED)');
        }
      },
      error: (error) => {
        console.error('Failed to load bookings:', error);
        this.errorMessage = 'Failed to load bookings. Please try again.';
      }
    });
  }

  submitComplaint(): void {
    if (this.complaintForm.valid) {
      this.loading = true;
      const request: ComplaintRequest = this.complaintForm.value;

      this.complaintService.submitComplaint(this.username, request).subscribe({
        next: (response) => {
          this.successMessage = 'Complaint submitted successfully. Complaint ID: #' + response.complaintId;
          this.complaintForm.reset();
          this.showForm = false;
          this.loadComplaints();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 5000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to submit complaint.';
          this.loading = false;
        }
      });
    }
  }

  confirmResolution(complaintId: number): void {
    this.loading = true;
    this.complaintService.confirmResolution(complaintId, this.username).subscribe({
      next: () => {
        this.successMessage = 'Resolution confirmed successfully';
        this.loadComplaints();
        this.loading = false;
        setTimeout(() => this.successMessage = '', 5000);
      },
      error: (error) => {
        this.errorMessage = 'Failed to confirm resolution';
        this.loading = false;
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  reopenComplaint(complaintId: number): void {
    this.loading = true;
    this.complaintService.reopenComplaint(complaintId, this.username).subscribe({
      next: () => {
        this.successMessage = 'Complaint reopened successfully';
        this.loadComplaints();
        this.loading = false;
        setTimeout(() => this.successMessage = '', 5000);
      },
      error: (error) => {
        this.errorMessage = 'Failed to reopen complaint';
        this.loading = false;
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  getUsername(): string {
    return this.username || 'User';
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

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
