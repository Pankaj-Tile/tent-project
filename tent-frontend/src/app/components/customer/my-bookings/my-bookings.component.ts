import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { BookingService } from '../../../services/booking.service';
import { PaymentService } from '../../../services/payment.service';
import { AuthService } from '../../../services/auth.service';
import { TentService } from '../../../services/tent.service';
import { BookingResponse, BookingRequest } from '../../../models/booking.model';
import { CustomDatepickerComponent } from '../../shared/custom-datepicker/custom-datepicker.component';

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, CustomDatepickerComponent, NavbarComponent],
  templateUrl: './my-bookings.component.html',
  styleUrl: './my-bookings.component.scss'
})
export class MyBookingsComponent implements OnInit {
  bookings: BookingResponse[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  currentPage: number = 0;
  totalPages: number = 0;
  pageSize: number = 10;
  username: string = '';
  showRescheduleModal: boolean = false;
  showCancelModal: boolean = false;
  rescheduleForm: FormGroup;
  selectedBooking: BookingResponse | null = null;
  bookingToCancel: number | null = null;
  minDate: string = '';
  roomDisabledDates: string[] = [];

  // Tent type images mapping
  tentImages: { [key: string]: string } = {
    'BASIC': 'assets/images/tents/basic-1.jpg',
    'FAMILY': 'assets/images/tents/family-1.jpg',
    'LUXURY': 'assets/images/tents/luxury-1.jpg',
    'GLAMPING': 'assets/images/tents/glamping-1.jpg'
  };

  constructor(
    private fb: FormBuilder,
    private bookingService: BookingService,
    private paymentService: PaymentService,
    private authService: AuthService,
    private roomService: TentService,
    private router: Router
  ) {
    this.minDate = new Date().toISOString().split('T')[0];
    this.rescheduleForm = this.fb.group({
      checkIn: ['', Validators.required],
      checkOut: ['', Validators.required],
      adults: [2, [Validators.required, Validators.min(1)]],
      children: [0, [Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    
    // Check for reschedule success message
    this.router.routerState.root.queryParams.subscribe(params => {
      if (params['rescheduleSuccess'] === 'true') {
        this.successMessage = 'Booking rescheduled successfully!';
        setTimeout(() => this.successMessage = '', 5000);
        // Clear the query param
        this.router.navigate([], {
          queryParams: {},
          queryParamsHandling: 'merge'
        });
      }
    });
    
    this.loadBookings();
  }

  loadBookings(): void {
    this.loading = true;
    this.bookingService.getUserBookings(this.username, this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.bookings = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load bookings.';
        this.loading = false;
      }
    });
  }

  openCancelModal(bookingId: number): void {
    this.bookingToCancel = bookingId;
    this.showCancelModal = true;
  }

  closeCancelModal(): void {
    this.showCancelModal = false;
    this.bookingToCancel = null;
  }

  confirmCancelBooking(): void {
    if (this.bookingToCancel) {
      this.bookingService.cancelBooking(this.username, this.bookingToCancel).subscribe({
        next: () => {
          this.successMessage = 'Booking cancelled successfully';
          this.closeCancelModal();
          this.loadBookings();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to cancel booking';
          this.closeCancelModal();
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
    }
  }

  openRescheduleModal(booking: BookingResponse): void {
    // Navigate to reschedule page instead of modal
    this.router.navigate(['/reschedule', booking.bookingId]);
  }

  getDisabledDatesForRoom(bookedDates: any[], currentBookingId: number): string[] {
    if (!bookedDates) return [];
    
    const disabledDates: string[] = [];
    
    // Filter out the current booking's dates (allow rescheduling to same dates)
    const otherBookings = bookedDates.filter((range: any) => {
      // We don't have bookingId in BookedDateRange, so we include all booked dates
      // The backend will validate if the new dates conflict
      return true;
    });
    
    otherBookings.forEach((range: any) => {
      const start = new Date(range.checkInDate);
      const end = new Date(range.checkOutDate);
      
      // Add all dates in the range (excluding checkout date)
      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        disabledDates.push(`${year}-${month}-${day}`);
      }
    });
    
    return disabledDates;
  }

  closeRescheduleModal(): void {
    this.showRescheduleModal = false;
    this.selectedBooking = null;
    this.rescheduleForm.reset();
  }

  rescheduleBooking(): void {
    if (this.rescheduleForm.valid && this.selectedBooking) {
      // Double-check 24-hour restriction
      if (!this.canReschedule(this.selectedBooking)) {
        this.errorMessage = 'Reschedule is unavailable for this booking';
        setTimeout(() => this.errorMessage = '', 5000);
        return;
      }

      this.loading = true;
      
      // Get date values and format as YYYY-MM-DD strings
      const checkInValue = this.rescheduleForm.get('checkIn')?.value;
      const checkOutValue = this.rescheduleForm.get('checkOut')?.value;
      
      // Ensure dates are in YYYY-MM-DD format
      const checkInStr = typeof checkInValue === 'string' ? checkInValue : new Date(checkInValue).toISOString().split('T')[0];
      const checkOutStr = typeof checkOutValue === 'string' ? checkOutValue : new Date(checkOutValue).toISOString().split('T')[0];

      const request: BookingRequest = {
        checkIn: checkInStr as any,
        checkOut: checkOutStr as any,
        adults: this.rescheduleForm.get('adults')?.value,
        children: this.rescheduleForm.get('children')?.value
      };

      this.bookingService.rescheduleBooking(this.username, this.selectedBooking.bookingId, request).subscribe({
        next: () => {
          this.successMessage = 'Booking rescheduled successfully';
          this.closeRescheduleModal();
          this.loadBookings();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 5000);
        },
        error: (error) => {
          console.error('Reschedule error:', error);
          this.errorMessage = error.error?.message || error.message || 'Failed to reschedule booking';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  downloadInvoice(bookingId: number): void {
    this.paymentService.downloadInvoicePdf(this.username, bookingId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `invoice-${bookingId}.pdf`;
        link.click();
      },
      error: (error) => {
        this.errorMessage = 'Failed to download invoice. Please try again.';
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  fileComplaint(bookingId: number): void {
    // Navigate to complaints page with bookingId as query parameter
    this.router.navigate(['/complaints'], {
      queryParams: { bookingId: bookingId }
    });
  }

  getStatusClass(status: string): string {
    const statusMap: any = {
      'PENDING': 'status-pending',
      'CONFIRMED': 'status-confirmed',
      'CHECKED_IN': 'status-checkedin',
      'CHECKED_OUT': 'status-checkedout',
      'CANCELLED': 'status-cancelled'
    };
    return statusMap[status] || '';
  }

  getTentImage(tentType: string): string {
    return this.tentImages[tentType] || this.tentImages['BASIC'];
  }

  canReschedule(booking: BookingResponse): boolean {
    const checkInDate = new Date(booking.checkInDate);
    const now = new Date();
    const hoursUntilCheckIn = (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    return hoursUntilCheckIn >= 24;
  }

  getHoursUntilCheckIn(booking: BookingResponse): number {
    const checkInDate = new Date(booking.checkInDate);
    const now = new Date();
    return Math.floor((checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60));
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadBookings();
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadBookings();
    }
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }

  showProfileMenu: boolean = false;

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  getUsername(): string {
    return this.username || 'User';
  }
}
