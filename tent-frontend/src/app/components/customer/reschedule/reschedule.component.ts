import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { BookingService } from '../../../services/booking.service';
import { TentService } from '../../../services/tent.service';
import { AuthService } from '../../../services/auth.service';
import { BookingResponse, BookingRequest } from '../../../models/booking.model';
import { CustomDatepickerComponent } from '../../shared/custom-datepicker/custom-datepicker.component';

@Component({
  selector: 'app-reschedule',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, CustomDatepickerComponent, NavbarComponent],
  templateUrl: './reschedule.component.html',
  styleUrl: './reschedule.component.scss'
})
export class RescheduleComponent implements OnInit {
  rescheduleForm: FormGroup;
  booking: BookingResponse | null = null;
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  username: string = '';
  bookingId: number = 0;
  minDate: string = '';
  maxDate: string = '';
  roomDisabledDatesCheckIn: string[] = [];
  roomDisabledDatesCheckOut: string[] = [];
  
  // Pricing details
  oldCost: number = 0;
  newCost: number = 0;
  extraAmount: number = 0;
  nights: number = 0;
  oldNights: number = 0;
  extraNights: number = 0;
  pricePerNight: number = 0;
  showPricingDetails: boolean = false;
  
  // Expose Math for template
  Math = Math;

  // Tent type images mapping
  tentImages: { [key: string]: string } = {
    'BASIC': 'assets/images/tents/basic-1.jpg',
    'FAMILY': 'assets/images/tents/family-1.jpg',
    'LUXURY': 'assets/images/tents/luxury-1.jpg',
    'GLAMPING': 'assets/images/tents/glamping-1.jpg'
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private bookingService: BookingService,
    private roomService: TentService,
    private authService: AuthService
  ) {
    this.minDate = new Date().toISOString().split('T')[0];
    
    // Set max date to 3 months from today
    const today = new Date();
    const maxDateObj = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());
    this.maxDate = maxDateObj.toISOString().split('T')[0];
    
    this.rescheduleForm = this.fb.group({
      checkIn: ['', Validators.required],
      checkOut: ['', Validators.required],
      adults: [2, [Validators.required, Validators.min(1)]],
      children: [0, [Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    this.bookingId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadBookingDetails();

    // Listen to form changes to calculate pricing
    this.rescheduleForm.valueChanges.subscribe(() => {
      this.calculatePricing();
    });
  }

  loadBookingDetails(): void {
    this.loading = true;
    this.bookingService.getBookingByIdForUser(this.username, this.bookingId).subscribe({
      next: (booking) => {
        this.booking = booking;
        this.oldCost = booking.totalCost;
        
        // Calculate old nights
        const oldCheckIn = new Date(booking.checkInDate);
        const oldCheckOut = new Date(booking.checkOutDate);
        this.oldNights = this.calculateNights(oldCheckIn, oldCheckOut);
        
        // Calculate price per night from old cost (remove GST first)
        const oldBasePrice = this.oldCost / 1.18; // Remove 18% GST
        this.pricePerNight = oldBasePrice / this.oldNights;
        
        // Parse dates as local dates to avoid timezone issues
        const checkInDate = new Date(booking.checkInDate);
        const checkOutDate = new Date(booking.checkOutDate);
        
        this.rescheduleForm.patchValue({
          checkIn: this.formatDateToString(checkInDate),
          checkOut: this.formatDateToString(checkOutDate),
          adults: booking.adults,
          children: booking.children
        });
        
        this.loadRoomAvailability();
        this.calculatePricing();
        this.loading = false;
      },
      error: (error: any) => {
        this.errorMessage = 'Failed to load booking details';
        this.loading = false;
      }
    });
  }

  formatDateToString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadRoomAvailability(): void {
    if (!this.booking) return;
    
    this.roomService.getTentById(this.booking.tentId).subscribe({
      next: (room) => {
        // Filter out current booking's dates
        const disabledDates = this.getDisabledDatesExcludingCurrent(
          room.bookedDates,
          this.bookingId
        );
        this.roomDisabledDatesCheckIn = disabledDates.checkIn;
        this.roomDisabledDatesCheckOut = disabledDates.checkOut;
      },
      error: () => {
        this.roomDisabledDatesCheckIn = [];
        this.roomDisabledDatesCheckOut = [];
      }
    });
  }

  getDisabledDatesExcludingCurrent(bookedDates: any[], currentBookingId: number): { checkIn: string[], checkOut: string[] } {
    if (!bookedDates) return { checkIn: [], checkOut: [] };
    
    const disabledCheckInDates: string[] = [];
    const disabledCheckOutDates: string[] = [];
    
    // Filter out the current booking's dates
    const otherBookings = bookedDates.filter((range: any) => {
      return range.bookingId !== currentBookingId;
    });
    
    console.log('Current Booking ID:', currentBookingId);
    console.log('All booked dates:', bookedDates);
    console.log('Other bookings (excluding current):', otherBookings);
    
    otherBookings.forEach((range: any) => {
      const start = new Date(range.checkInDate);
      const end = new Date(range.checkOutDate);
      
      const startStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      const endStr = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
      console.log(`Processing booking ${range.bookingId}: ${startStr} to ${endStr}`);
      
      // Add all dates in the range (excluding checkout date)
      let dayIndex = 0;
      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        
        // For check-in: Disable all occupied dates
        disabledCheckInDates.push(dateStr);
        console.log(`  Check-in disabled: ${dateStr}`);
        
        // For check-out: Skip the first date (check-in date of other booking)
        if (dayIndex > 0) {
          disabledCheckOutDates.push(dateStr);
          console.log(`  Check-out disabled: ${dateStr}`);
        } else {
          console.log(`  Check-out ALLOWED: ${dateStr} (next guest's check-in)`);
        }
        
        dayIndex++;
      }
    });
    
    console.log('Final disabled check-in dates:', disabledCheckInDates);
    console.log('Final disabled check-out dates:', disabledCheckOutDates);
    return { checkIn: disabledCheckInDates, checkOut: disabledCheckOutDates };
  }

  calculatePricing(): void {
    if (!this.rescheduleForm.valid || !this.booking) {
      this.showPricingDetails = false;
      return;
    }
    
    // Parse dates as local dates to avoid timezone issues
    const checkInStr = this.rescheduleForm.get('checkIn')?.value;
    const checkOutStr = this.rescheduleForm.get('checkOut')?.value;
    
    if (!checkInStr || !checkOutStr) {
      this.showPricingDetails = false;
      return;
    }
    
    const [checkInYear, checkInMonth, checkInDay] = checkInStr.split('-').map(Number);
    const [checkOutYear, checkOutMonth, checkOutDay] = checkOutStr.split('-').map(Number);
    
    const checkIn = new Date(checkInYear, checkInMonth - 1, checkInDay);
    const checkOut = new Date(checkOutYear, checkOutMonth - 1, checkOutDay);
    
    if (checkOut <= checkIn) {
      this.showPricingDetails = false;
      return;
    }
    
    // Calculate old nights
    const oldCheckIn = new Date(this.booking.checkInDate);
    const oldCheckOut = new Date(this.booking.checkOutDate);
    this.oldNights = this.calculateNights(oldCheckIn, oldCheckOut);
    
    // Calculate new nights
    this.nights = this.calculateNights(checkIn, checkOut);
    
    if (this.nights > this.oldNights) {
      // Case A: Increased days - Calculate extra amount only
      this.extraNights = this.nights - this.oldNights;
      const extraBasePrice = this.extraNights * this.pricePerNight;
      const extraTax = extraBasePrice * 0.18; // 18% GST
      this.extraAmount = extraBasePrice + extraTax;
      this.newCost = this.oldCost + this.extraAmount;
    } else {
      // Case B: Reduced or same days
      this.extraNights = 0;
      const basePrice = this.nights * this.pricePerNight;
      const tax = basePrice * 0.18;
      this.newCost = basePrice + tax;
      this.extraAmount = this.newCost - this.oldCost; // Will be negative or zero
    }
    
    this.showPricingDetails = true;
  }

  calculateNights(checkIn: Date, checkOut: Date): number {
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  onSubmit(): void {
    if (!this.rescheduleForm.valid || !this.booking) return;
    
    // Get date values as strings (YYYY-MM-DD format)
    const checkInValue = this.rescheduleForm.get('checkIn')?.value;
    const checkOutValue = this.rescheduleForm.get('checkOut')?.value;
    
    // Frontend validation: Check for date overlapping
    if (this.hasDateOverlap(checkInValue, checkOutValue)) {
      this.errorMessage = 'The selected dates overlap with another booking. Please choose different dates.';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        this.errorMessage = '';
      }, 5000);
      return;
    }
    
    // Check if extra payment is required
    if (this.extraAmount > 0) {
      // Case A: Increased days - Extra payment required, go through Payment → OTP flow
      const rescheduleData = {
        bookingId: this.bookingId,
        checkIn: checkInValue, // Already in YYYY-MM-DD format
        checkOut: checkOutValue, // Already in YYYY-MM-DD format
        adults: this.rescheduleForm.get('adults')?.value,
        children: this.rescheduleForm.get('children')?.value,
        oldCost: this.oldCost,
        newCost: this.newCost,
        extraAmount: this.extraAmount,
        nights: this.nights,
        pricePerNight: this.pricePerNight,
        booking: this.booking
      };
      
      sessionStorage.setItem('rescheduleData', JSON.stringify(rescheduleData));
      
      // Navigate to payment page with reschedule action
      this.router.navigate(['/payment'], {
        queryParams: {
          bookingId: this.bookingId,
          action: 'reschedule'
        }
      });
    } else {
      // Case B: Reduced or same days - No payment required, directly reschedule
      this.loading = true;
      
      const request: BookingRequest = {
        checkIn: checkInValue,
        checkOut: checkOutValue,
        adults: this.rescheduleForm.get('adults')?.value,
        children: this.rescheduleForm.get('children')?.value
      };

      this.bookingService.rescheduleBooking(this.username, this.bookingId, request).subscribe({
        next: () => {
          this.loading = false;
          // Navigate to my-bookings with success message
          this.router.navigate(['/my-bookings'], {
            queryParams: { rescheduleSuccess: 'true' }
          });
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to reschedule booking';
          this.loading = false;
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(() => {
            this.errorMessage = '';
          }, 5000);
        }
      });
    }
  }

  hasDateOverlap(checkInStr: string, checkOutStr: string): boolean {
    if (!checkInStr || !checkOutStr || this.roomDisabledDatesCheckIn.length === 0) {
      return false;
    }
    
    console.log('Checking overlap for:', checkInStr, 'to', checkOutStr);
    console.log('Disabled check-in dates:', this.roomDisabledDatesCheckIn);
    
    // Parse dates directly as strings to avoid timezone issues
    const checkIn = new Date(checkInStr + 'T00:00:00');
    const checkOut = new Date(checkOutStr + 'T00:00:00');
    
    // Check each date in the selected range
    const current = new Date(checkIn);
    while (current < checkOut) {
      const year = current.getFullYear();
      const month = String(current.getMonth() + 1).padStart(2, '0');
      const day = String(current.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      console.log('Checking date:', dateStr, 'Is disabled?', this.roomDisabledDatesCheckIn.includes(dateStr));
      if (this.roomDisabledDatesCheckIn.includes(dateStr)) {
        console.log('OVERLAP FOUND at date:', dateStr);
        return true; // Overlap found
      }
      
      current.setDate(current.getDate() + 1);
    }
    
    console.log('No overlap found');
    return false; // No overlap
  }

  getTentImage(tentType: string): string {
    return this.tentImages[tentType] || this.tentImages['BASIC'];
  }

  cancel(): void {
    this.router.navigate(['/my-bookings']);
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
