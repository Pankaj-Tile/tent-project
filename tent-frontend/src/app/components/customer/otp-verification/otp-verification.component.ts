import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { BookingService } from '../../../services/booking.service';
import { AuthService } from '../../../services/auth.service';
import { BookingRequest } from '../../../models/booking.model';

@Component({
  selector: 'app-otp-verification',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './otp-verification.component.html',
  styleUrl: './otp-verification.component.scss'
})
export class OtpVerificationComponent implements OnInit {
  otpForm: FormGroup;
  loading: boolean = false;
  errorMessage: string = '';
  bookingId: number | null = null;
  invoiceId: number | null = null;
  action: string = 'booking'; // 'booking' or 'reschedule'
  
  // Reschedule data
  rescheduleData: BookingRequest | null = null;
  username: string = '';
  
  // Hardcoded valid OTPs
  private validOtps = ['0000', '1111', '2222'];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private bookingService: BookingService,
    private authService: AuthService
  ) {
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern(/^\d{4}$/), Validators.minLength(4), Validators.maxLength(4)]]
    });
  }

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    
    // Get parameters from query params
    this.route.queryParams.subscribe(params => {
      this.bookingId = params['bookingId'] ? +params['bookingId'] : null;
      this.invoiceId = params['invoiceId'] ? +params['invoiceId'] : null;
      this.action = params['action'] || 'booking';
      
      // If reschedule action, get the reschedule data
      if (this.action === 'reschedule') {
        this.rescheduleData = {
          checkIn: params['checkIn'],
          checkOut: params['checkOut'],
          adults: +params['adults'],
          children: +params['children']
        };
      }
      
      // Only validate bookingId for non-newBooking actions
      if (this.action !== 'newBooking' && !this.bookingId) {
        this.errorMessage = 'Invalid booking information';
      }
    });
  }

  onOtpInput(event: any): void {
    // Only allow digits
    const value = event.target.value.replace(/\D/g, '');
    event.target.value = value;
    this.otpForm.patchValue({ otp: value }, { emitEvent: false });
  }

  verifyOtp(): void {
    if (this.otpForm.invalid) {
      this.errorMessage = 'Please enter a valid 4-digit OTP';
      return;
    }

    const enteredOtp = this.otpForm.get('otp')?.value;
    
    // Check if OTP is valid (hardcoded verification on frontend)
    if (!this.validOtps.includes(enteredOtp)) {
      this.errorMessage = 'Invalid OTP. Please try again.';
      this.otpForm.reset();
      return;
    }

    // OTP is valid - now process based on action
    this.loading = true;
    this.errorMessage = '';

    // If reschedule action, complete the reschedule
    if (this.action === 'reschedule' && this.rescheduleData && this.bookingId) {
      this.completeReschedule();
    } else if (this.action === 'newBooking') {
      // New booking flow - create booking now after OTP verification
      this.createNewBooking();
    } else {
      // Legacy flow - confirm existing booking
      this.confirmBooking();
    }
  }

  createNewBooking(): void {
    const bookingDataStr = sessionStorage.getItem('pendingBookingData');
    if (!bookingDataStr) {
      this.errorMessage = 'Booking information not found';
      this.loading = false;
      return;
    }

    try {
      const bookingData = JSON.parse(bookingDataStr);
      
      this.bookingService.bookTent(this.username, bookingData.tentId, bookingData.bookingRequest).subscribe({
        next: (invoice) => {
          this.loading = false;
          // Clear pending booking data
          sessionStorage.removeItem('pendingBookingData');
          // Navigate to payment page with success flag
          this.router.navigate(['/payment'], {
            queryParams: {
              success: 'true',
              bookingId: invoice.bookingResponse.bookingId,
              invoiceId: invoice.invoiceId
            }
          });
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Failed to create booking';
          this.loading = false;
        }
      });
    } catch (error) {
      this.errorMessage = 'Failed to process booking data';
      this.loading = false;
    }
  }

  confirmBooking(): void {
    if (!this.bookingId) {
      this.errorMessage = 'Invalid booking information';
      this.loading = false;
      return;
    }

    this.bookingService.confirmBookingAfterOtp(this.username, this.bookingId).subscribe({
      next: () => {
        this.loading = false;
        // Navigate to payment page with success flag
        this.router.navigate(['/payment'], {
          queryParams: {
            success: 'true',
            bookingId: this.bookingId,
            invoiceId: this.invoiceId
          }
        });
      },
      error: (error: any) => {
        this.errorMessage = error.error?.message || 'Failed to confirm booking';
        this.loading = false;
      }
    });
  }

  completeReschedule(): void {
    if (!this.bookingId || !this.rescheduleData) return;

    this.bookingService.rescheduleBooking(this.username, this.bookingId, this.rescheduleData).subscribe({
      next: () => {
        this.loading = false;
        // Navigate to payment page with success flag to show invoice
        this.router.navigate(['/payment'], {
          queryParams: {
            success: 'true',
            bookingId: this.bookingId,
            action: 'reschedule'
          }
        });
      },
      error: (error: any) => {
        this.errorMessage = error.error?.message || 'Failed to reschedule booking';
        this.loading = false;
      }
    });
  }

  goBack(): void {
    if (this.action === 'reschedule') {
      this.router.navigate(['/reschedule', this.bookingId]);
    } else {
      this.router.navigate(['/payment'], {
        queryParams: {
          bookingId: this.bookingId,
          invoiceId: this.invoiceId
        }
      });
    }
  }
}
