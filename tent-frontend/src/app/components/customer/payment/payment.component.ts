import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { BookingService } from '../../../services/booking.service';
import { PaymentService } from '../../../services/payment.service';
import { AuthService } from '../../../services/auth.service';
import { BookingResponse } from '../../../models/booking.model';
import { InvoiceResponse } from '../../../models/payment.model';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './payment.component.html',
  styleUrl: './payment.component.scss'
})
export class PaymentComponent implements OnInit {
  paymentForm: FormGroup;
  booking: BookingResponse | null = null;
  invoice: InvoiceResponse | null = null;
  loading: boolean = false;
  errorMessage: string = '';
  paymentSuccess: boolean = false;
  username: string = '';
  Math = Math;
  
  // Reschedule specific data
  action: string = 'booking'; // 'booking' or 'reschedule'
  rescheduleData: any = null;

  constructor(
    private fb: FormBuilder,
    private bookingService: BookingService,
    private paymentService: PaymentService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.paymentForm = this.fb.group({
      cardholderName: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z\s]+$/)]],
      cardNumber1: ['', [Validators.required, Validators.pattern(/^\d{4}$/)]],
      cardNumber2: ['', [Validators.required, Validators.pattern(/^\d{4}$/)]],
      cardNumber3: ['', [Validators.required, Validators.pattern(/^\d{4}$/)]],
      cardNumber4: ['', [Validators.required, Validators.pattern(/^\d{4}$/)]],
      expiryMonth: ['', [Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])$/)]],
      expiryYear: ['', [Validators.required, Validators.pattern(/^\d{2}$/)]],
      cvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]],
      billingAddress: ['']
    }, { validators: this.cardExpiryValidator });
  }

  // Custom validator to check if card is expired
  cardExpiryValidator(control: AbstractControl): ValidationErrors | null {
    const month = control.get('expiryMonth')?.value;
    const year = control.get('expiryYear')?.value;

    if (!month || !year) {
      return null; // Don't validate if fields are empty (required validator handles that)
    }

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100; // Get last 2 digits
    const currentMonth = currentDate.getMonth() + 1;

    const expiryMonth = parseInt(month);
    const expiryYear = parseInt(year);

    // Check if card is expired
    if (expiryYear < currentYear || (expiryYear === currentYear && expiryMonth < currentMonth)) {
      return { cardExpired: true };
    }

    return null;
  }

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    
    // Check if returning from OTP verification with success
    this.route.queryParams.subscribe(params => {
      this.action = params['action'] || 'booking';
      
      if (params['success'] === 'true') {
        // Show success screen
        const bookingId = params['bookingId'];
        if (bookingId) {
          // Load booking and invoice details for both booking and reschedule
          this.loadBookingDetails(bookingId);
          this.loadInvoiceDetails(bookingId);
          this.paymentSuccess = true;
        }
        return;
      }
      
      // Check if this is a new booking action
      if (this.action === 'newBooking') {
        const bookingDataStr = sessionStorage.getItem('pendingBookingData');
        if (bookingDataStr) {
          try {
            const bookingData = JSON.parse(bookingDataStr);
            // Create a mock booking object for display
            this.booking = {
              bookingId: 0, // Temporary ID
              username: this.username,
              tentId: bookingData.tentId,
              tentType: bookingData.tentType,
              tentNumber: bookingData.tentNumber,
              checkInDate: bookingData.bookingRequest.checkIn,
              checkOutDate: bookingData.bookingRequest.checkOut,
              adults: bookingData.bookingRequest.adults,
              children: bookingData.bookingRequest.children,
              totalCost: bookingData.totalCost,
              status: 'PENDING',
              paymentMethod: 'ONLINE',
              paymentStatus: 'PENDING',
              invoiceId: 0
            } as BookingResponse;
            console.log('Pending booking data loaded from session:', bookingData);
          } catch (error) {
            console.error('Error parsing pending booking data:', error);
            this.errorMessage = 'Failed to load booking information';
          }
        } else {
          this.errorMessage = 'Booking information not found';
        }
        return;
      }
      
      // Check if this is a reschedule action
      if (this.action === 'reschedule') {
        const rescheduleDataStr = sessionStorage.getItem('rescheduleData');
        if (rescheduleDataStr) {
          try {
            this.rescheduleData = JSON.parse(rescheduleDataStr);
            this.booking = this.rescheduleData.booking;
            console.log('Reschedule data loaded from session:', this.rescheduleData);
          } catch (error) {
            console.error('Error parsing reschedule data:', error);
            this.errorMessage = 'Failed to load reschedule information';
          }
        } else {
          this.errorMessage = 'Reschedule information not found';
        }
        return;
      }
      
      // Normal booking flow - load invoice data (legacy support)
      const invoiceDataStr = sessionStorage.getItem('invoiceData');
      if (invoiceDataStr) {
        try {
          this.invoice = JSON.parse(invoiceDataStr);
          if (this.invoice) {
            this.booking = this.invoice.bookingResponse;
            console.log('Invoice data loaded from session:', this.invoice);
            console.log('Booking data:', this.booking);
          }
          sessionStorage.removeItem('invoiceData'); // Clean up
        } catch (error) {
          console.error('Error parsing invoice data:', error);
          this.loadBookingFromParams();
        }
      } else {
        console.log('No invoice data in session, loading from API');
        this.loadBookingFromParams();
      }
    });
  }

  private loadBookingFromParams(): void {
    this.route.queryParams.subscribe(params => {
      const bookingId = params['bookingId'];
      if (bookingId) {
        this.loadBookingDetails(bookingId);
      }
    });
  }

  loadBookingDetails(bookingId: number): void {
    this.loading = true;
    this.bookingService.getBookingByIdForUser(this.username, bookingId).subscribe({
      next: (booking) => {
        this.booking = booking;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load booking details.';
        this.loading = false;
      }
    });
  }

  loadInvoiceDetails(bookingId: number): void {
    this.paymentService.getInvoice(this.username, bookingId).subscribe({
      next: (invoice) => {
        this.invoice = invoice;
      },
      error: (error) => {
        console.error('Failed to load invoice details:', error);
      }
    });
  }

  onSubmit(): void {
    // Mark all fields as touched to show validation errors
    Object.keys(this.paymentForm.controls).forEach(key => {
      this.paymentForm.get(key)?.markAsTouched();
    });

    // Check for card expiry error specifically
    if (this.paymentForm.hasError('cardExpired')) {
      this.errorMessage = 'Card has expired. Please use a valid card.';
      return;
    }

    // Check if form is valid
    if (!this.paymentForm.valid) {
      this.errorMessage = 'Please fill in all required fields correctly.';
      return;
    }

    // Check if booking exists
    if (!this.booking) {
      this.errorMessage = 'Booking information is missing.';
      return;
    }

    // Navigate to OTP verification page
    if (this.action === 'reschedule' && this.rescheduleData) {
      // For reschedule, pass reschedule data to OTP page
      this.router.navigate(['/otp-verification'], {
        queryParams: {
          bookingId: this.booking.bookingId,
          action: 'reschedule',
          checkIn: this.rescheduleData.checkIn,
          checkOut: this.rescheduleData.checkOut,
          adults: this.rescheduleData.adults,
          children: this.rescheduleData.children
        }
      });
    } else if (this.action === 'newBooking') {
      // New booking flow - pass to OTP without bookingId
      this.router.navigate(['/otp-verification'], {
        queryParams: {
          action: 'newBooking'
        }
      });
    } else {
      // Normal booking flow (legacy support)
      this.router.navigate(['/otp-verification'], {
        queryParams: {
          bookingId: this.booking.bookingId,
          invoiceId: this.booking.invoiceId || this.invoice?.invoiceId
        }
      });
    }
  }

  downloadInvoice(): void {
    if (this.booking) {
      this.paymentService.downloadInvoicePdf(this.username, this.booking.bookingId).subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `invoice-${this.booking!.bookingId}.pdf`;
          link.click();
        },
        error: (error) => {
          this.errorMessage = 'Failed to download invoice. Please try again.';
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  formatCardNumber(event: any): void {
    let value = event.target.value.replace(/\s/g, '');
    
    // Only allow digits
    value = value.replace(/\D/g, '');
    
    if (value.length > 16) {
      value = value.substring(0, 16);
    }
    
    // Format with spaces every 4 digits
    let formattedValue = '';
    for (let i = 0; i < value.length; i++) {
      if (i > 0 && i % 4 === 0) {
        formattedValue += ' ';
      }
      formattedValue += value[i];
    }
    
    event.target.value = formattedValue;
    this.paymentForm.patchValue({ cardNumber: value }, { emitEvent: false });
  }

  onCardNumberInput(event: any, fieldNumber: number): void {
    const value = event.target.value.replace(/\D/g, '');
    
    // Limit to 4 digits
    if (value.length > 4) {
      event.target.value = value.substring(0, 4);
      return;
    }
    
    event.target.value = value;
    
    // Auto-focus next field when 4 digits entered
    if (value.length === 4 && fieldNumber < 4) {
      const nextField = document.getElementById(`cardNumber${fieldNumber + 1}`) as HTMLInputElement;
      if (nextField) {
        nextField.focus();
      }
    }
  }

  onCardNumberKeydown(event: KeyboardEvent, fieldNumber: number): void {
    const input = event.target as HTMLInputElement;
    
    // Handle backspace on empty field to go to previous field
    if (event.key === 'Backspace' && input.value === '' && fieldNumber > 1) {
      const prevField = document.getElementById(`cardNumber${fieldNumber - 1}`) as HTMLInputElement;
      if (prevField) {
        prevField.focus();
        // Set cursor at end
        setTimeout(() => {
          prevField.setSelectionRange(prevField.value.length, prevField.value.length);
        }, 0);
      }
    }
  }

  getCardNumberError(): string {
    const control1 = this.paymentForm.get('cardNumber1');
    const control2 = this.paymentForm.get('cardNumber2');
    const control3 = this.paymentForm.get('cardNumber3');
    const control4 = this.paymentForm.get('cardNumber4');
    
    if ((control1?.hasError('required') || control2?.hasError('required') || 
         control3?.hasError('required') || control4?.hasError('required')) && 
        (control1?.touched || control2?.touched || control3?.touched || control4?.touched)) {
      return 'Card number is required';
    }
    if ((control1?.hasError('pattern') || control2?.hasError('pattern') || 
         control3?.hasError('pattern') || control4?.hasError('pattern')) && 
        (control1?.touched || control2?.touched || control3?.touched || control4?.touched)) {
      return 'Each field must be 4 digits';
    }
    return '';
  }

  getCardholderNameError(): string {
    const control = this.paymentForm.get('cardholderName');
    if (control?.hasError('required') && control?.touched) {
      return 'Cardholder name is required';
    }
    if (control?.hasError('minlength') && control?.touched) {
      return 'Name must be at least 3 characters';
    }
    if (control?.hasError('pattern') && control?.touched) {
      return 'Name can only contain letters and spaces';
    }
    return '';
  }

  getExpiryError(): string {
    const monthControl = this.paymentForm.get('expiryMonth');
    const yearControl = this.paymentForm.get('expiryYear');
    
    if (monthControl?.hasError('required') && monthControl?.touched) {
      return 'Month is required';
    }
    if (monthControl?.hasError('pattern') && monthControl?.touched) {
      return 'Invalid month (01-12)';
    }
    if (yearControl?.hasError('required') && yearControl?.touched) {
      return 'Year is required';
    }
    if (yearControl?.hasError('pattern') && yearControl?.touched) {
      return 'Invalid year format';
    }
    if (this.paymentForm.hasError('cardExpired') && (monthControl?.touched || yearControl?.touched)) {
      return 'Card has expired';
    }
    return '';
  }

  getCvvError(): string {
    const control = this.paymentForm.get('cvv');
    if (control?.hasError('required') && control?.touched) {
      return 'CVV is required';
    }
    if (control?.hasError('pattern') && control?.touched) {
      return 'CVV must be 3 or 4 digits';
    }
    return '';
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }

  formatLocalDate(dateString: string): string {
    if (!dateString) return '';
    // Parse as local date to avoid timezone issues
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day); // month is 0-indexed
    const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
    return date.toLocaleDateString('en-GB', options);
  }
}
