import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { AuthService } from '../../../services/auth.service';
import { TentService } from '../../../services/tent.service';
import { TentResponse, TentRequest } from '../../../models/tent.model';
import { BookingRequest } from '../../../models/booking.model';
import { CustomDatepickerComponent } from '../../shared/custom-datepicker/custom-datepicker.component';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-tent-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule, CustomDatepickerComponent, NavbarComponent],
  templateUrl: './room-management.component.html',
  styleUrl: './room-management.component.scss'
})
export class RoomManagementComponent implements OnInit {
  tents: TentResponse[] = [];
  users: any[] = [];
  filteredUsers: any[] = [];
  userSearchTerm: string = '';
  showUserDropdown: boolean = false;
  tentForm: FormGroup;
  bookingForm: FormGroup;
  loading: boolean = false;
  loadingUsers: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  showModal: boolean = false;
  showBookingModal: boolean = false;
  showFilters: boolean = false;
  editingTent: TentResponse | null = null;
  selectedTent: TentResponse | null = null;
  currentPage: number = 0;
  totalPages: number = 0;
  selectedFile: File | null = null;
  uploadingCsv: boolean = false;
  minDate: string = '';
  maxDate: string = '';
  tentDisabledDatesCheckIn: string[] = [];
  tentDisabledDatesCheckOut: string[] = [];

  // Filter properties
  searchTerm: string = '';
  filterTentType: string = '';
  filterMinPrice: number | null = null;
  filterMaxPrice: number | null = null;
  filterAvailabilityStatus: string = '';
  filterAmenities: string = '';
  filterMaxOccupancy: number | null = null;
  filterDate: string = '';
  
  // Sorting
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  tentTypes = ['BASIC', 'FAMILY', 'LUXURY', 'GLAMPING'];
  availabilityStatuses = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'];
  
  // Tent number availability check
  tentNumberCheckLoading: boolean = false;
  tentNumberAvailable: boolean | null = null;
  tentNumberErrorMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private adminService: AdminService,
    private authService: AuthService,
    private tentService: TentService,
    private router: Router,
    private elementRef: ElementRef
  ) {
    this.tentForm = this.fb.group({
      tentNumber: ['', Validators.required],
      tentType: ['BASIC', Validators.required],
      pricePerNight: ['', [Validators.required, Validators.min(0)]],
      location: ['Main Area', Validators.required],
      availabilityStatus: ['AVAILABLE', Validators.required],
      maxOccupancy: ['', [Validators.required, Validators.min(1)]],
      amenities: ['', Validators.required]
    });

    this.bookingForm = this.fb.group({
      username: ['', Validators.required],
      checkIn: ['', Validators.required],
      checkOut: ['', Validators.required],
      adults: [1, [Validators.required, Validators.min(1)]],
      children: [0, [Validators.min(0)]]
    });

    // Set minimum date to today
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
    
    // Set max date to 3 months from today
    const maxDateObj = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());
    this.maxDate = maxDateObj.toISOString().split('T')[0];
  }

  ngOnInit(): void {
    this.loadTents();
    
    // Listen to tent number changes for real-time availability check with debounce
    this.tentForm.get('tentNumber')?.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe(tentNumber => {
        // Clear previous state
        this.tentNumberAvailable = null;
        this.tentNumberErrorMessage = '';
        
        if (tentNumber && tentNumber.trim().length > 0 && !this.editingTent) {
          this.checkTentNumberAvailability(tentNumber.trim());
        }
      });
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const clickedInside = this.elementRef.nativeElement.contains(target);
    
    if (!clickedInside && this.showUserDropdown) {
      this.showUserDropdown = false;
    }
  }

  loadTents(): void {
    this.loading = true;
    this.errorMessage = '';
    
    // Check if any filters are active
    const hasFilters = this.searchTerm || this.filterTentType || 
                       this.filterMinPrice !== null || this.filterMaxPrice !== null ||
                       this.filterAvailabilityStatus || this.filterAmenities ||
                       this.filterMaxOccupancy !== null || this.filterDate;
    
    console.log('Loading tents with filters:', {
      searchTerm: this.searchTerm,
      filterTentType: this.filterTentType,
      filterMinPrice: this.filterMinPrice,
      filterMaxPrice: this.filterMaxPrice,
      filterAvailabilityStatus: this.filterAvailabilityStatus,
      filterAmenities: this.filterAmenities,
      filterMaxOccupancy: this.filterMaxOccupancy,
      filterDate: this.filterDate,
      hasFilters: hasFilters
    });
    
    if (hasFilters) {
      // Use search/filter endpoint
      this.adminService.searchAndFilterTents(
        this.searchTerm || undefined,
        this.filterTentType || undefined,
        undefined, // location
        this.filterMinPrice !== null ? this.filterMinPrice : undefined,
        this.filterMaxPrice !== null ? this.filterMaxPrice : undefined,
        this.filterAvailabilityStatus || undefined,
        this.filterAmenities || undefined,
        this.filterMaxOccupancy !== null ? this.filterMaxOccupancy : undefined,
        this.filterDate || undefined,
        this.currentPage,
        10
      ).subscribe({
        next: (response: any) => {
          console.log('Filter response:', response);
          this.tents = response.content;
          this.applySorting();
          this.totalPages = response.totalPages;
          this.loading = false;
          if (this.tents.length === 0) {
            this.errorMessage = 'No tents found matching your filters.';
            setTimeout(() => this.errorMessage = '', 5000);
          }
        },
        error: (error: any) => {
          console.error('Filter error:', error);
          this.errorMessage = error.error?.message || 'Failed to load tents.';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    } else {
      // Use regular paginated endpoint
      this.adminService.getAllTentsPaginated(this.currentPage, 10).subscribe({
        next: (response: any) => {
          console.log('Regular response:', response);
          this.tents = response.content;
          this.applySorting();
          this.totalPages = response.totalPages;
          this.loading = false;
        },
        error: (error: any) => {
          console.error('Load error:', error);
          this.errorMessage = 'Failed to load tents.';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  applyFilters(): void {
    this.currentPage = 0; // Reset to first page when filtering
    this.loadTents();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.filterTentType = '';
    this.filterMinPrice = null;
    this.filterMaxPrice = null;
    this.filterAvailabilityStatus = '';
    this.filterAmenities = '';
    this.filterMaxOccupancy = null;
    this.filterDate = '';
    this.sortColumn = '';
    this.sortDirection = 'asc';
    this.currentPage = 0;
    this.loadTents();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      // Toggle direction if same column
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // New column, default to ascending
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applySorting();
  }

  applySorting(): void {
    if (!this.sortColumn) return;

    this.tents.sort((a: any, b: any) => {
      let aVal = a[this.sortColumn];
      let bVal = b[this.sortColumn];

      // Handle numeric values
      if (this.sortColumn === 'pricePerNight' || this.sortColumn === 'maxOccupancy') {
        aVal = Number(aVal);
        bVal = Number(bVal);
      }

      // Handle string values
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

  openAddModal(): void {
    this.editingTent = null;
    this.tentForm.reset({ 
      tentType: 'BASIC',
      location: 'Main Area',
      availabilityStatus: 'AVAILABLE' 
    });
    this.tentNumberAvailable = null;
    this.tentNumberErrorMessage = '';
    this.showModal = true;
  }

  openEditModal(tent: TentResponse): void {
    this.editingTent = tent;
    this.tentNumberAvailable = null;
    this.tentNumberErrorMessage = '';
    this.tentForm.patchValue({
      tentNumber: tent.tentNumber,
      tentType: tent.tentType,
      pricePerNight: tent.pricePerNight,
      location: tent.location || 'Main Area',
      availabilityStatus: tent.availabilityStatus,
      maxOccupancy: tent.maxOccupancy,
      amenities: tent.amenities
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.tentForm.reset();
    this.editingTent = null;
  }

  saveTent(): void {
    if (this.tentForm.valid) {
      this.loading = true;
      const tentData: TentRequest = this.tentForm.value;

      if (this.editingTent) {
        this.adminService.updateTent(this.editingTent.tentId, tentData).subscribe({
          next: () => {
            this.successMessage = 'Tent updated successfully';
            this.closeModal();
            this.loadTents();
            this.loading = false;
            setTimeout(() => this.successMessage = '', 5000);
          },
          error: (error: any) => {
            this.errorMessage = 'Failed to update tent.';
            this.loading = false;
            setTimeout(() => this.errorMessage = '', 5000);
          }
        });
      } else {
        this.adminService.addTent(tentData).subscribe({
          next: () => {
            this.successMessage = 'Tent added successfully';
            this.closeModal();
            this.loadTents();
            this.loading = false;
            setTimeout(() => this.successMessage = '', 5000);
          },
          error: (error: any) => {
            this.errorMessage = error.error?.message || 'Failed to add tent.';
            this.loading = false;
            setTimeout(() => this.errorMessage = '', 5000);
          }
        });
      }
    }
  }

  checkTentNumberAvailability(tentNumber: string): void {
    console.log('Checking tent number availability:', tentNumber);
    this.tentNumberCheckLoading = true;
    this.tentNumberAvailable = null;
    this.tentNumberErrorMessage = '';

    this.adminService.checkTentNumberAvailability(tentNumber).subscribe({
      next: (response) => {
        console.log('Tent availability response:', response);
        this.tentNumberCheckLoading = false;
        this.tentNumberAvailable = response.available;
        if (!response.available) {
          this.tentNumberErrorMessage = 'Tent number already exists';
          console.log('Tent number already exists');
        } else {
          console.log('Tent number is available');
        }
      },
      error: (error) => {
        console.error('Error checking tent availability:', error);
        this.tentNumberCheckLoading = false;
        this.tentNumberAvailable = null;
      }
    });
  }

  deleteTent(tentId: number): void {
    this.tentToDelete = tentId;
    this.showDeleteConfirmModal = true;
  }

  confirmDeleteTent(): void {
    if (this.tentToDelete !== null) {
      this.loading = true;
      this.adminService.deleteTent(this.tentToDelete).subscribe({
        next: () => {
          this.successMessage = 'Tent deleted successfully';
          this.loadTents();
          this.loading = false;
          this.closeDeleteConfirmModal();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || error.message || 'Failed to delete tent. The tent may have active bookings.';
          this.loading = false;
          this.closeDeleteConfirmModal();
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  closeDeleteConfirmModal(): void {
    this.showDeleteConfirmModal = false;
    this.tentToDelete = null;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        this.selectedFile = file;
      } else {
        this.errorMessage = 'Please select a valid CSV file.';
        event.target.value = '';
        setTimeout(() => this.errorMessage = '', 5000);
      }
    }
  }

  uploadCsv(): void {
    if (this.selectedFile) {
      this.uploadingCsv = true;
      this.adminService.uploadTentsFromCsv(this.selectedFile).subscribe({
        next: (tents: TentResponse[]) => {
          this.successMessage = `Successfully uploaded ${tents.length} tents from CSV`;
          this.selectedFile = null;
          this.loadTents();
          this.uploadingCsv = false;
          setTimeout(() => this.successMessage = '', 5000);
          // Reset file input
          const fileInput = document.getElementById('csvFile') as HTMLInputElement;
          if (fileInput) fileInput.value = '';
        },
        error: (error: any) => {
          this.errorMessage = 'Failed to upload CSV. Please check the file format.';
          this.uploadingCsv = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  getStatusClass(status: string): string {
    const statusMap: any = {
      'AVAILABLE': 'status-available',
      'OCCUPIED': 'status-occupied',
      'MAINTENANCE': 'status-maintenance'
    };
    return statusMap[status] || '';
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }

  showProfileMenu: boolean = false;
  showDeleteConfirmModal: boolean = false;
  tentToDelete: number | null = null;

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  getUsername(): string {
    return this.authService.getUsername() || 'Admin';
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadTents();
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadTents();
    }
  }

  downloadCsvTemplate(): void {
    const csvContent = `tentNumber,tentType,pricePerNight,maxOccupancy,amenities,availabilityStatus,location
T101,FAMILY,3500,3,"AC, WiFi, TV",AVAILABLE,"North Wing"
T102,BASIC,2000,2,"AC, WiFi",AVAILABLE,"South Wing"
T103,LUXURY,5000,4,"AC, WiFi, TV, Mini Bar, Balcony",AVAILABLE,"East Wing"
T104,GLAMPING,7500,6,"AC, WiFi, TV, Mini Bar, Balcony, Jacuzzi, Kitchen",AVAILABLE,"West Wing"`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', 'tent_upload_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  openBookingModal(tent: TentResponse): void {
    this.selectedTent = tent;
    this.bookingForm.reset({
      username: '',
      checkIn: '',
      checkOut: '',
      adults: 1,
      children: 0
    });
    
    console.log('Opening booking modal for tent:', tent.tentId);
    
    // Load tent details to get booked dates - use admin endpoint
    this.tentService.getTentByIdAdmin(tent.tentId).subscribe({
      next: (tentDetails) => {
        console.log('Tent details received:', tentDetails);
        console.log('Booked dates:', tentDetails.bookedDates);
        const disabledDates = this.getDisabledDatesForTent(tentDetails.bookedDates);
        this.tentDisabledDatesCheckIn = disabledDates.checkIn;
        this.tentDisabledDatesCheckOut = disabledDates.checkOut;
        console.log('Disabled check-in dates:', this.tentDisabledDatesCheckIn);
        console.log('Disabled check-out dates:', this.tentDisabledDatesCheckOut);
        this.showBookingModal = true;
        this.loadUsers();
      },
      error: (err) => {
        console.error('Error loading tent details:', err);
        this.tentDisabledDatesCheckIn = [];
        this.tentDisabledDatesCheckOut = [];
        this.showBookingModal = true;
        this.loadUsers();
      }
    });
  }

  getDisabledDatesForTent(bookedDates: any[]): { checkIn: string[], checkOut: string[] } {
    if (!bookedDates) {
      console.log('No booked dates provided');
      return { checkIn: [], checkOut: [] };
    }
    
    console.log('Processing booked dates:', bookedDates);
    const disabledCheckInDates: string[] = [];
    const disabledCheckOutDates: string[] = [];
    
    bookedDates.forEach((range: any) => {
      const start = new Date(range.checkInDate);
      const end = new Date(range.checkOutDate);
      
      console.log(`Processing range: ${start.toISOString()} to ${end.toISOString()}`);
      
      let dayIndex = 0;
      // Add all dates in the range (excluding checkout date)
      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        
        // For check-in: Disable all occupied dates
        disabledCheckInDates.push(dateStr);
        console.log('Check-in disabled:', dateStr);
        
        // For check-out: Skip the first date (check-in date) to allow same-day checkout/check-in
        if (dayIndex > 0) {
          disabledCheckOutDates.push(dateStr);
          console.log('Check-out disabled:', dateStr);
        } else {
          console.log('Check-out ALLOWED:', dateStr, '(next guest check-in)');
        }
        
        dayIndex++;
      }
    });
    
    console.log('Final disabled check-in dates:', disabledCheckInDates);
    console.log('Final disabled check-out dates:', disabledCheckOutDates);
    return { checkIn: disabledCheckInDates, checkOut: disabledCheckOutDates };
  }

  loadUsers(): void {
    this.loadingUsers = true;
    this.adminService.getAllUsers(0, 1000).subscribe({
      next: (response: any) => {
        // Filter only active users with USER role
        this.users = response.content.filter((user: any) => 
          user.status === 'ACTIVE' && user.role === 'USER'
        );
        this.filteredUsers = [...this.users]; // Initialize filtered list
        this.loadingUsers = false;
      },
      error: (error: any) => {
        console.error('Failed to load users:', error);
        this.loadingUsers = false;
      }
    });
  }

  filterUsers(): void {
    this.showUserDropdown = true;
    
    if (!this.userSearchTerm || this.userSearchTerm.trim() === '') {
      this.filteredUsers = [...this.users];
      return;
    }

    const searchLower = this.userSearchTerm.toLowerCase().trim();
    this.filteredUsers = this.users.filter(user => 
      user.name?.toLowerCase().includes(searchLower) ||
      user.username?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower)
    );
  }

  selectUser(user: any): void {
    this.bookingForm.patchValue({ username: user.username });
    this.userSearchTerm = `${user.name} (${user.username})`;
    this.showUserDropdown = false;
  }

  closeBookingModal(): void {
    this.showBookingModal = false;
    this.selectedTent = null;
    this.bookingForm.reset();
    this.userSearchTerm = '';
    this.showUserDropdown = false;
    this.filteredUsers = [...this.users];
  }

  bookTentForUser(): void {
    if (this.bookingForm.valid && this.selectedTent) {
      this.loading = true;
      const formValue = this.bookingForm.value;
      
      // Get date values and format as YYYY-MM-DD strings
      const checkInValue = formValue.checkIn;
      const checkOutValue = formValue.checkOut;
      
      // Ensure dates are in YYYY-MM-DD format
      const checkInStr = typeof checkInValue === 'string' ? checkInValue : new Date(checkInValue).toISOString().split('T')[0];
      const checkOutStr = typeof checkOutValue === 'string' ? checkOutValue : new Date(checkOutValue).toISOString().split('T')[0];
      
      const bookingRequest: BookingRequest = {
        checkIn: checkInStr,
        checkOut: checkOutStr,
        adults: formValue.adults,
        children: formValue.children
      };

      this.adminService.addBookingByAdmin(formValue.username, this.selectedTent.tentId, bookingRequest).subscribe({
        next: () => {
          this.successMessage = `Tent booked successfully for user ${formValue.username}`;
          this.closeBookingModal();
          this.loadTents();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 5000);
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to book tent. Please check if the user exists and dates are valid.';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }
}
