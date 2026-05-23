import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { AuthService } from '../../../services/auth.service';
import { TentService } from '../../../services/tent.service';
import { BookingResponse, BookingRequest } from '../../../models/booking.model';
import { TentResponse } from '../../../models/tent.model';
import { CustomDatepickerComponent } from '../../shared/custom-datepicker/custom-datepicker.component';

@Component({
  selector: 'app-booking-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule, CustomDatepickerComponent, NavbarComponent],
  templateUrl: './booking-management.component.html',
  styleUrl: './booking-management.component.scss'
})
export class BookingManagementComponent implements OnInit {
  bookings: BookingResponse[] = [];
  tents: TentResponse[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  currentPage: number = 0;
  totalPages: number = 0;
  showFilters: boolean = true;
  showEditModal: boolean = false;
  editingBooking: BookingResponse | null = null;
  editForm: FormGroup;
  minDate: string = '';
  maxDate: string = '';
  tentDisabledDatesCheckIn: string[] = [];
  tentDisabledDatesCheckOut: string[] = [];

  searchTerm: string = '';
  filterStatus: string = '';
  filterTentType: string = '';
  filterStartDate: string = '';
  filterEndDate: string = '';

  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  statuses = ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'];
  tentTypes = ['BASIC', 'FAMILY', 'LUXURY', 'GLAMPING'];
  showProfileMenu: boolean = false;
  showDeleteConfirmModal: boolean = false;
  bookingToDelete: number | null = null;
  showStatusConfirmModal: boolean = false;
  bookingToUpdateStatus: number | null = null;
  newStatus: string = '';

  constructor(
    private adminService: AdminService,
    private authService: AuthService,
    private tentService: TentService,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.editForm = this.fb.group({
      tentId: ['', Validators.required],
      checkIn: ['', Validators.required],
      checkOut: ['', Validators.required],
      adults: [1, [Validators.required, Validators.min(1)]],
      children: [0, [Validators.min(0)]]
    });

    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
    const maxDateObj = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());
    this.maxDate = maxDateObj.toISOString().split('T')[0];
  }

  ngOnInit(): void {
    this.loadBookings();
    this.loadTents();
  }

  loadBookings(): void {
    this.loading = true;
    this.errorMessage = '';

    const hasFilters = this.searchTerm || this.filterStatus || this.filterTentType ||
                       this.filterStartDate || this.filterEndDate;

    if (hasFilters) {
      this.adminService.searchAndFilterBookings(
        this.searchTerm || undefined,
        this.filterStatus || undefined,
        this.filterTentType || undefined,
        this.filterStartDate || undefined,
        this.filterEndDate || undefined,
        this.currentPage,
        10
      ).subscribe({
        next: (response: any) => {
          this.bookings = response.content;
          this.applySorting();
          this.totalPages = response.totalPages;
          this.loading = false;
          if (this.bookings.length === 0) {
            this.errorMessage = 'No bookings found matching your filters.';
            setTimeout(() => this.errorMessage = '', 5000);
          }
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to load bookings.';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    } else {
      this.adminService.getAllBookings(this.currentPage, 10).subscribe({
        next: (response: any) => {
          this.bookings = response.content;
          this.applySorting();
          this.totalPages = response.totalPages;
          this.loading = false;
        },
        error: (error: any) => {
          this.errorMessage = 'Failed to load bookings.';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  loadTents(): void {
    this.adminService.getAllTents().subscribe({
      next: (tents) => {
        this.tents = tents;
      },
      error: () => {
        console.error('Failed to load tents');
      }
    });
  }

  applyFilters(): void {
    if (this.filterStartDate && this.filterEndDate) {
      const startDate = new Date(this.filterStartDate);
      const endDate = new Date(this.filterEndDate);
      
      if (startDate >= endDate) {
        this.errorMessage = 'Check-out date must be after check-in date. Please select correct dates.';
        setTimeout(() => this.errorMessage = '', 5000);
        return;
      }
    }
    
    this.currentPage = 0;
    this.loadBookings();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.filterStatus = '';
    this.filterTentType = '';
    this.filterStartDate = '';
    this.filterEndDate = '';
    this.sortColumn = '';
    this.sortDirection = 'asc';
    this.currentPage = 0;
    this.loadBookings();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applySorting();
  }

  applySorting(): void {
    if (!this.sortColumn) return;

    this.bookings.sort((a: any, b: any) => {
      let aVal = a[this.sortColumn];
      let bVal = b[this.sortColumn];

      if (this.sortColumn === 'totalCost') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      }

      if (this.sortColumn === 'checkInDate' || this.sortColumn === 'checkOutDate') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '⇅';
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  openEditModal(booking: BookingResponse): void {
    this.editingBooking = booking;
    
    const checkInDate = new Date(booking.checkInDate);
    const checkOutDate = new Date(booking.checkOutDate);
    
    this.editForm.patchValue({
      tentId: booking.tentId,
      checkIn: checkInDate.toISOString().split('T')[0],
      checkOut: checkOutDate.toISOString().split('T')[0],
      adults: booking.adults,
      children: booking.children
    });
    
    this.tentService.getTentByIdAdmin(booking.tentId).subscribe({
      next: (tentDetails) => {
        const disabledDates = this.getDisabledDatesForTent(tentDetails.bookedDates, booking.bookingId);
        this.tentDisabledDatesCheckIn = disabledDates.checkIn;
        this.tentDisabledDatesCheckOut = disabledDates.checkOut;
        this.showEditModal = true;
      },
      error: () => {
        this.tentDisabledDatesCheckIn = [];
        this.tentDisabledDatesCheckOut = [];
        this.showEditModal = true;
      }
    });
  }

  getDisabledDatesForTent(bookedDates: any[], excludeBookingId: number): { checkIn: string[], checkOut: string[] } {
    if (!bookedDates) return { checkIn: [], checkOut: [] };
    
    const disabledCheckInDates: string[] = [];
    const disabledCheckOutDates: string[] = [];
    
    const otherBookings = bookedDates.filter((range: any) => range.bookingId !== excludeBookingId);
    
    otherBookings.forEach((range: any) => {
      const start = new Date(range.checkInDate);
      const end = new Date(range.checkOutDate);
      
      let dayIndex = 0;
      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        
        disabledCheckInDates.push(dateStr);
        
        if (dayIndex > 0) {
          disabledCheckOutDates.push(dateStr);
        }
        
        dayIndex++;
      }
    });
    
    return { checkIn: disabledCheckInDates, checkOut: disabledCheckOutDates };
  }

  onTentChange(): void {
    const tentId = this.editForm.get('tentId')?.value;
    if (tentId && this.editingBooking) {
      this.tentService.getTentByIdAdmin(tentId).subscribe({
        next: (tentDetails) => {
          const disabledDates = this.getDisabledDatesForTent(tentDetails.bookedDates, this.editingBooking!.bookingId);
          this.tentDisabledDatesCheckIn = disabledDates.checkIn;
          this.tentDisabledDatesCheckOut = disabledDates.checkOut;
        },
        error: () => {
          this.tentDisabledDatesCheckIn = [];
          this.tentDisabledDatesCheckOut = [];
        }
      });
    }
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.editingBooking = null;
    this.editForm.reset();
    this.tentDisabledDatesCheckIn = [];
    this.tentDisabledDatesCheckOut = [];
  }

  saveBooking(): void {
    if (this.editForm.valid && this.editingBooking) {
      this.loading = true;
      const formValue = this.editForm.value;

      const bookingRequest: BookingRequest = {
        roomId: formValue.tentId,
        checkIn: formValue.checkIn,
        checkOut: formValue.checkOut,
        adults: formValue.adults,
        children: formValue.children
      };

      this.adminService.updateBooking(this.editingBooking.bookingId, bookingRequest).subscribe({
        next: () => {
          this.successMessage = 'Booking updated successfully';
          this.closeEditModal();
          this.loadBookings();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 5000);
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to update booking.';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  updateStatus(bookingId: number, status: string): void {
    this.bookingToUpdateStatus = bookingId;
    this.newStatus = status;
    this.showStatusConfirmModal = true;
  }

  confirmStatusUpdate(): void {
    if (this.bookingToUpdateStatus && this.newStatus) {
      this.adminService.updateBookingStatus(this.bookingToUpdateStatus, this.newStatus).subscribe({
        next: () => {
          this.successMessage = 'Booking status updated successfully';
          this.loadBookings();
          this.closeStatusConfirmModal();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to update booking status.';
          this.closeStatusConfirmModal();
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  closeStatusConfirmModal(): void {
    this.showStatusConfirmModal = false;
    this.bookingToUpdateStatus = null;
    this.newStatus = '';
    this.loadBookings();
  }

  cancelBooking(bookingId: number, status: string): void {
    if (status === 'CHECKED_IN') {
      this.errorMessage = 'Cannot cancel a booking that is currently checked-in';
      setTimeout(() => this.errorMessage = '', 5000);
      return;
    }

    if (status === 'CHECKED_OUT') {
      this.errorMessage = 'Cannot cancel a completed booking';
      setTimeout(() => this.errorMessage = '', 5000);
      return;
    }

    if (status === 'CANCELLED') {
      this.errorMessage = 'Booking is already cancelled';
      setTimeout(() => this.errorMessage = '', 5000);
      return;
    }

    if (confirm('Are you sure you want to cancel this booking? This action cannot be undone.')) {
      this.adminService.cancelBooking(bookingId).subscribe({
        next: () => {
          this.successMessage = 'Booking cancelled successfully';
          this.loadBookings();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to cancel booking.';
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  getStatusClass(status: string): string {
    const statusMap: any = {
      'CONFIRMED': 'status-confirmed',
      'CHECKED_IN': 'status-checkedin',
      'CHECKED_OUT': 'status-checkedout',
      'CANCELLED': 'status-cancelled'
    };
    return statusMap[status] || '';
  }

  canEdit(booking: BookingResponse): boolean {
    return booking.status !== 'CANCELLED' && booking.status !== 'CHECKED_OUT';
  }

  canCancel(booking: BookingResponse): boolean {
    return booking.status !== 'CANCELLED' && booking.status !== 'CHECKED_IN' && booking.status !== 'CHECKED_OUT';
  }

  canDelete(booking: BookingResponse): boolean {
    return booking.status === 'CHECKED_OUT' || booking.status === 'CANCELLED';
  }

  deleteBooking(bookingId: number): void {
    this.bookingToDelete = bookingId;
    this.showDeleteConfirmModal = true;
  }

  confirmDelete(): void {
    if (this.bookingToDelete !== null) {
      this.loading = true;
      this.adminService.deleteBooking(this.bookingToDelete).subscribe({
        next: () => {
          this.successMessage = 'Booking deleted successfully';
          this.loadBookings();
          this.loading = false;
          this.closeDeleteConfirmModal();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to delete booking';
          this.loading = false;
          this.closeDeleteConfirmModal();
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  closeDeleteConfirmModal(): void {
    this.showDeleteConfirmModal = false;
    this.bookingToDelete = null;
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  getUsername(): string {
    return this.authService.getUsername() || 'Admin';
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
}
