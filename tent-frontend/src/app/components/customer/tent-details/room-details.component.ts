import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TentService } from '../../../services/tent.service';
import { AuthService } from '../../../services/auth.service';
import { TentResponse } from '../../../models/tent.model';
import { CustomDatepickerComponent } from '../../shared/custom-datepicker/custom-datepicker.component';

@Component({
  selector: 'app-room-details',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, CustomDatepickerComponent, NavbarComponent],
  templateUrl: './room-details.component.html',
  styleUrl: './room-details.component.scss'
})
export class RoomDetailsComponent implements OnInit {
  room: TentResponse | null = null;
  loading: boolean = false;
  errorMessage: string = '';
  selectedImageIndex: number = 0;
  priceCalculatorForm: FormGroup;
  calculatedPrice: number | null = null;
  numberOfNights: number = 0;
  minDate: string = '';
  
  tentImages: string[] = [
    'assets/images/tents/basic-1.jpg',
    'assets/images/tents/basic-2.jpg'
  ];

  constructor(
    private fb: FormBuilder,
    private roomService: TentService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.minDate = new Date().toISOString().split('T')[0];
    this.priceCalculatorForm = this.fb.group({
      checkIn: ['', Validators.required],
      checkOut: ['', Validators.required],
      adults: [2, [Validators.required, Validators.min(1)]],
      children: [0, [Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const tentId = params['id'];
      if (tentId) {
        this.loadRoomDetails(tentId);
      }
    });

    // Watch for form changes to reset calculated price and validate dates
    this.priceCalculatorForm.valueChanges.subscribe(() => {
      this.calculatedPrice = null;
      this.validateDates();
    });
  }

  validateDates(): void {
    const checkIn = this.priceCalculatorForm.get('checkIn')?.value;
    const checkOut = this.priceCalculatorForm.get('checkOut')?.value;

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
        this.priceCalculatorForm.setErrors({ datesOverlap: true });
      } else {
        if (this.errorMessage === 'Selected dates overlap with existing bookings. Please choose different dates.') {
          this.errorMessage = '';
        }
        if (this.priceCalculatorForm.hasError('datesOverlap')) {
          this.priceCalculatorForm.setErrors(null);
        }
      }
    }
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

  loadRoomDetails(tentId: number): void {
    this.loading = true;
    this.roomService.getTentById(tentId).subscribe({
      next: (room) => {
        this.room = room;
        this.loading = false;
        this.updateTentImages(room.tentType);
      },
      error: (error) => {
        this.errorMessage = 'Failed to load room details.';
        this.loading = false;
      }
    });
  }

  updateTentImages(tentType: string): void {
    const imageMap: { [key: string]: string[] } = {
      'BASIC': [
        'assets/images/tents/basic-1.jpg',
        'assets/images/tents/basic-2.jpg'
      ],
      'FAMILY': [
        'assets/images/tents/family-1.jpg',
        'assets/images/tents/family-2.jpg'
      ],
      'LUXURY': [
        'assets/images/tents/luxury-1.jpg',
        'assets/images/tents/luxury-2.jpg'
      ],
      'GLAMPING': [
        'assets/images/tents/glamping-1.jpg',
        'assets/images/tents/glamping-2.jpg'
      ]
    };
    this.tentImages = imageMap[tentType] || imageMap['BASIC'];
  }

  selectImage(index: number): void {
    this.selectedImageIndex = index;
  }

  calculatePrice(): void {
    if (this.priceCalculatorForm.valid && this.room) {
      const checkIn = new Date(this.priceCalculatorForm.get('checkIn')?.value);
      const checkOut = new Date(this.priceCalculatorForm.get('checkOut')?.value);
      
      if (checkOut <= checkIn) {
        this.errorMessage = 'Check-out date must be after check-in date';
        setTimeout(() => this.errorMessage = '', 3000);
        return;
      }

      // Validate dates don't overlap with booked dates
      this.validateDates();
      if (this.priceCalculatorForm.hasError('datesOverlap')) {
        return;
      }

      this.numberOfNights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      const basePrice = this.room.pricePerNight * this.numberOfNights;
      const gst = basePrice * 0.18;
      this.calculatedPrice = basePrice + gst;
    }
  }

  bookNow(): void {
    if (this.room) {
      // Validate dates before booking
      if (this.priceCalculatorForm.valid) {
        this.validateDates();
        if (this.priceCalculatorForm.hasError('datesOverlap')) {
          return;
        }
      }

      const queryParams: any = { tentId: this.room.tentId };
      
      // If price is calculated, pass the dates and guests
      if (this.priceCalculatorForm.valid) {
        queryParams.checkIn = this.priceCalculatorForm.get('checkIn')?.value;
        queryParams.checkOut = this.priceCalculatorForm.get('checkOut')?.value;
        queryParams.adults = this.priceCalculatorForm.get('adults')?.value;
        queryParams.children = this.priceCalculatorForm.get('children')?.value;
      }
      
      this.router.navigate(['/booking'], { queryParams });
    }
  }

  getAmenitiesList(amenities: string): string[] {
    return amenities ? amenities.split(',').map(a => a.trim()) : [];
  }

  // Generate a list of all booked dates
  getDisabledDates(): string[] {
    if (!this.room || !this.room.bookedDates) return [];
    
    const disabledDates: string[] = [];
    this.room.bookedDates.forEach(range => {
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

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}
