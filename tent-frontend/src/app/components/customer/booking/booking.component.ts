import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TentService } from '../../../services/tent.service';
import { BookingService } from '../../../services/booking.service';
import { AuthService } from '../../../services/auth.service';
import { TentResponse } from '../../../models/tent.model';
import { BookingRequest } from '../../../models/booking.model';
import { CustomDatepickerComponent } from '../../shared/custom-datepicker/custom-datepicker.component';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, CustomDatepickerComponent, NavbarComponent],
  templateUrl: './booking.component.html',
  styleUrl: './booking.component.scss'
})
export class BookingComponent implements OnInit {
  bookingForm: FormGroup;
  room: TentResponse | null = null;
  loading: boolean = false;
  errorMessage: string = '';
  totalCost: number = 0;
  numberOfNights: number = 0;
  username: string = '';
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
    private bookingService: BookingService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.minDate = new Date().toISOString().split('T')[0];
    
    // Set max date to 3 months from today
    const today = new Date();
    const maxDateObj = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());
    this.maxDate = maxDateObj.toISOString().split('T')[0];
    
    this.bookingForm = this.fb.group({
      checkIn: ['', Validators.required],
      checkOut: ['', Validators.required],
      adults: [2, [Validators.required, Validators.min(1)]],
      children: [0, [Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    
    this.route.queryParams.subscribe(params => {
      const tentId = params['tentId'];
      
      if (tentId) {
        this.loadRoomDetails(tentId);
        
        if (params['checkIn']) {
          this.bookingForm.patchValue({
            checkIn: params['checkIn'],
            checkOut: params['checkOut'],
            adults: params['adults'] || 2,
            children: params['children'] || 0
          });
          this.calculateCost();
        }
      }
    });

    this.bookingForm.valueChanges.subscribe(() => {
      this.calculateCost();
      this.validateDates();
      this.validateGuestCount();
    });
  }

  validateGuestCount(): void {
    if (!this.room) return;
    
    const adults = this.bookingForm.get('adults')?.value || 0;
    const children = this.bookingForm.get('children')?.value || 0;
    const totalGuests = (+adults) + (+children);
    
    if (totalGuests > this.room.maxOccupancy) {
      this.errorMessage = `Total guests (${totalGuests}) exceeds room capacity (${this.room.maxOccupancy}). Please reduce the number of guests.`;
      this.bookingForm.setErrors({ guestCountExceeded: true });
    } else {
      // Clear the error if guest count is valid
      if (this.errorMessage.includes('exceeds room capacity')) {
        this.errorMessage = '';
      }
      if (this.bookingForm.hasError('guestCountExceeded')) {
        this.bookingForm.setErrors(null);
      }
    }
  }

  validateDates(): void {
    const checkIn = this.bookingForm.get('checkIn')?.value;
    const checkOut = this.bookingForm.get('checkOut')?.value;

    if (checkIn && checkOut && this.room && this.room.bookedDates) {
      const selectedCheckIn = new Date(checkIn);
      const selectedCheckOut = new Date(checkOut);

      // Check if selected dates overlap with any booked dates
      const hasOverlap = this.room.bookedDates.some(bookedRange => {
        const bookedCheckIn = new Date(bookedRange.checkInDate);
        const bookedCheckOut = new Date(bookedRange.checkOutDate);
        
        // Check for overlap: selected range overlaps if it starts before booked ends AND ends after booked starts
        return selectedCheckIn < bookedCheckOut && selectedCheckOut > bookedCheckIn;
      });

      if (hasOverlap) {
        this.errorMessage = 'Selected dates overlap with existing bookings. Please choose different dates.';
        this.bookingForm.setErrors({ datesOverlap: true });
      } else {
        if (this.errorMessage === 'Selected dates overlap with existing bookings. Please choose different dates.') {
          this.errorMessage = '';
        }
        if (this.bookingForm.hasError('datesOverlap')) {
          this.bookingForm.setErrors(null);
        }
      }
    }
  }

  isDateDisabled(dateString: string): boolean {
    if (!this.room || !this.room.bookedDates || !dateString) {
      return false;
    }

    const date = new Date(dateString);
    
    // Check if date falls within any booked range
    return this.room.bookedDates.some(bookedRange => {
      const checkIn = new Date(bookedRange.checkInDate);
      const checkOut = new Date(bookedRange.checkOutDate);
      // Date is disabled if it's between check-in (inclusive) and check-out (exclusive)
      return date >= checkIn && date < checkOut;
    });
  }

  getBookedDatesMessage(): string {
    if (!this.room || !this.room.bookedDates || this.room.bookedDates.length === 0) {
      return '';
    }

    const dateRanges = this.room.bookedDates
      .map(range => {
        const checkIn = new Date(range.checkInDate).toLocaleDateString();
        const checkOut = new Date(range.checkOutDate).toLocaleDateString();
        return `${checkIn} to ${checkOut}`;
      })
      .join(', ');

    return `Already booked: ${dateRanges}`;
  }

  // Generate a list of all booked dates for check-in calendar
  getDisabledDatesCheckIn(): string[] {
    if (!this.room || !this.room.bookedDates) return [];
    
    const disabledDates: string[] = [];
    this.room.bookedDates.forEach(range => {
      const start = new Date(range.checkInDate);
      const end = new Date(range.checkOutDate);
      
      // For check-in: Disable all dates in the range (excluding checkout date)
      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        disabledDates.push(`${year}-${month}-${day}`);
      }
    });
    
    return disabledDates;
  }

  // Generate a list of all booked dates for check-out calendar
  getDisabledDatesCheckOut(): string[] {
    if (!this.room || !this.room.bookedDates) return [];
    
    const disabledDates: string[] = [];
    this.room.bookedDates.forEach(range => {
      const start = new Date(range.checkInDate);
      const end = new Date(range.checkOutDate);
      
      // For check-out: Skip the first date (check-in date) to allow checkout on same day as next guest's check-in
      let dayIndex = 0;
      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        if (dayIndex > 0) {
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          disabledDates.push(`${year}-${month}-${day}`);
        }
        dayIndex++;
      }
    });
    
    return disabledDates;
  }

  // Legacy method - kept for backward compatibility
  getDisabledDates(): string[] {
    return this.getDisabledDatesCheckIn();
  }

  // Check if a date should be disabled
  isDateDisabledForInput(dateString: string): boolean {
    const disabledDates = this.getDisabledDates();
    return disabledDates.includes(dateString);
  }

  loadRoomDetails(tentId: number): void {
    this.roomService.getTentById(tentId).subscribe({
      next: (room) => {
        this.room = room;
        this.calculateCost();
      },
      error: (error) => {
        this.errorMessage = 'Failed to load room details.';
      }
    });
  }

  calculateCost(): void {
    const checkIn = this.bookingForm.get('checkIn')?.value;
    const checkOut = this.bookingForm.get('checkOut')?.value;

    if (checkIn && checkOut && this.room) {
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      this.numberOfNights = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      
      if (this.numberOfNights > 0) {
        const basePrice = this.room.pricePerNight * this.numberOfNights;
        const tax = basePrice * 0.18; // 18% GST
        this.totalCost = basePrice + tax;
      }
    }
  }

  onSubmit(): void {
    if (this.bookingForm.valid && this.room) {
      this.loading = true;
      this.errorMessage = '';

      // Get date values and format as YYYY-MM-DD strings
      const checkInValue = this.bookingForm.get('checkIn')?.value;
      const checkOutValue = this.bookingForm.get('checkOut')?.value;
      
      // Ensure dates are in YYYY-MM-DD format
      const checkInStr = typeof checkInValue === 'string' ? checkInValue : new Date(checkInValue).toISOString().split('T')[0];
      const checkOutStr = typeof checkOutValue === 'string' ? checkOutValue : new Date(checkOutValue).toISOString().split('T')[0];

      const bookingRequest: BookingRequest = {
        checkIn: checkInStr,
        checkOut: checkOutStr,
        adults: this.bookingForm.get('adults')?.value,
        children: this.bookingForm.get('children')?.value
      };

      // Store booking data in session storage (don't create booking yet)
      const bookingData = {
        tentId: this.room.tentId,
        tentType: this.room.tentType,
        tentNumber: this.room.tentNumber,
        pricePerNight: this.room.pricePerNight,
        bookingRequest: bookingRequest,
        totalCost: this.totalCost,
        numberOfNights: this.numberOfNights
      };
      
      sessionStorage.setItem('pendingBookingData', JSON.stringify(bookingData));
      
      this.loading = false;
      
      // Navigate directly to payment page (no booking created yet)
      this.router.navigate(['/payment'], {
        queryParams: { 
          action: 'newBooking'
        }
      });
    }
  }

  getAmenitiesList(amenities: string): string[] {
    return amenities ? amenities.split(',').map(a => a.trim()) : [];
  }

  getTentImage(tentType: string): string {
    return this.tentImages[tentType] || this.tentImages['BASIC'];
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
