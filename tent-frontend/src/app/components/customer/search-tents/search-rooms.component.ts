import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TentService } from '../../../services/tent.service';
import { AuthService } from '../../../services/auth.service';
import { TentResponse, TentAvailability } from '../../../models/tent.model';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-search-rooms',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, NavbarComponent],
  templateUrl: './search-rooms.component.html',
  styleUrl: './search-rooms.component.scss'
})
export class SearchRoomsComponent implements OnInit {
  rooms: TentResponse[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  filterForm: FormGroup;
  currentPage: number = 0;
  totalPages: number = 0;
  pageSize: number = 10;
  minDate: string = '';
  maxDate: string = '';

  // Tent type images mapping
  tentImages: { [key: string]: string } = {
    'BASIC': 'assets/images/tents/basic-1.jpg',
    'FAMILY': 'assets/images/tents/family-1.jpg',
    'LUXURY': 'assets/images/tents/luxury-1.jpg',
    'GLAMPING': 'assets/images/tents/glamping-1.jpg'
  };

  constructor(
    private fb: FormBuilder,
    private roomService: TentService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.minDate = new Date().toISOString().split('T')[0];
    
    // Set max date to 3 months from today
    const today = new Date();
    const maxDateObj = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());
    this.maxDate = maxDateObj.toISOString().split('T')[0];
    
    this.filterForm = this.fb.group({
      checkIn: [''],
      checkOut: [''],
      adults: [2],
      children: [0],
      tentType: [''],
      minPrice: [''],
      maxPrice: [''],
      amenities: [''],
      sortDirection: ['ASC']
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['checkIn']) {
        this.filterForm.patchValue({
          checkIn: params['checkIn'],
          checkOut: params['checkOut'],
          adults: params['adults'] || 2,
          children: params['children'] || 0,
          tentType: params['tentType'] || ''
        });
        this.searchRooms();
      } else {
        this.loadAvailableRooms();
      }
    });
  }

  searchRooms(): void {
    this.loading = true;
    this.errorMessage = '';

    const filterValues = this.filterForm.value;
    
    // Validate dates if both are provided
    if (filterValues.checkIn && filterValues.checkOut) {
      const checkInDate = new Date(filterValues.checkIn);
      const checkOutDate = new Date(filterValues.checkOut);
      
      if (checkInDate >= checkOutDate) {
        this.errorMessage = 'Check-out date must be after check-in date. Please select correct dates.';
        this.loading = false;
        setTimeout(() => this.errorMessage = '', 5000);
        return;
      }
    }

    const request: TentAvailability = {
      checkIn: filterValues.checkIn ? new Date(filterValues.checkIn) : new Date(),
      checkOut: filterValues.checkOut ? new Date(filterValues.checkOut) : new Date(),
      adults: filterValues.adults,
      children: filterValues.children,
      tentType: filterValues.tentType,
      minPrice: filterValues.minPrice,
      maxPrice: filterValues.maxPrice,
      amenities: filterValues.amenities,
      location: filterValues.location,
      sortDirection: filterValues.sortDirection
    };

    this.roomService.getAvailableTentsByFilter(request, this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.rooms = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load rooms. Please try again.';
        this.loading = false;
      }
    });
  }

  loadAvailableRooms(): void {
    this.loading = true;
    this.roomService.getAvailableTents(this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.rooms = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load rooms.';
        this.loading = false;
      }
    });
  }

  viewTentDetails(tentId: number): void {
    this.router.navigate(['/tent-details', tentId]);
  }

  bookTent(tentId: number): void {
    const checkIn = this.filterForm.get('checkIn')?.value;
    const checkOut = this.filterForm.get('checkOut')?.value;
    const adults = this.filterForm.get('adults')?.value;
    const children = this.filterForm.get('children')?.value;

    // Validate dates before booking
    if (checkIn && checkOut) {
      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);
      
      if (checkInDate >= checkOutDate) {
        this.errorMessage = 'Check-out date must be after check-in date. Please select correct dates.';
        setTimeout(() => this.errorMessage = '', 5000);
        return;
      }
    }

    this.router.navigate(['/booking'], {
      queryParams: { tentId, checkIn, checkOut, adults, children }
    });
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.searchRooms();
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.searchRooms();
    }
  }

  getAmenitiesList(amenities: string): string[] {
    return amenities ? amenities.split(',').map(a => a.trim()) : [];
  }

  getBookedDatesInfo(room: TentResponse): string {
    if (!room.bookedDates || room.bookedDates.length === 0) {
      return 'No bookings';
    }
    
    if (room.bookedDates.length === 1) {
      const range = room.bookedDates[0];
      const checkIn = new Date(range.checkInDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const checkOut = new Date(range.checkOutDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `Booked: ${checkIn} - ${checkOut}`;
    }
    
    return `${room.bookedDates.length} bookings`;
  }

  // Check if a specific date is booked for a room
  isDateBooked(room: TentResponse, dateString: string): boolean {
    if (!room.bookedDates || !dateString) return false;
    
    const date = new Date(dateString);
    return room.bookedDates.some(range => {
      const checkIn = new Date(range.checkInDate);
      const checkOut = new Date(range.checkOutDate);
      return date >= checkIn && date < checkOut;
    });
  }

  getTentImage(tentType: string): string {
    return this.tentImages[tentType] || this.tentImages['BASIC'];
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
    return this.authService.getUsername() || 'User';
  }
}
