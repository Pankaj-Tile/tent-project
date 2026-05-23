import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { strongPasswordValidator, getPasswordErrors } from '../../../validators/password.validator';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss'
})
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  errorMessage: string = '';
  loading: boolean = false;
  registrationSuccess: boolean = false;
  generatedUserId: string = '';
  usernameCheckLoading: boolean = false;
  usernameAvailable: boolean | null = null;
  usernameErrorMessage: string = '';

  countryCodes = [
    { code: '+91', country: 'India' },
    { code: '+1', country: 'USA/Canada' },
    { code: '+44', country: 'UK' },
    { code: '+61', country: 'Australia' },
    { code: '+86', country: 'China' },
    { code: '+81', country: 'Japan' },
    { code: '+49', country: 'Germany' },
    { code: '+33', country: 'France' },
    { code: '+971', country: 'UAE' },
    { code: '+65', country: 'Singapore' }
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.registerForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z\s]+$/), this.noNumbersValidator]],
      email: ['', [Validators.required, Validators.email]],
      countryCode: ['+91', Validators.required],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      address: ['', [Validators.required, Validators.minLength(10)]],
      username: ['', [Validators.required, Validators.minLength(5), Validators.pattern(/^\S+$/)]],
      password: ['', [Validators.required, strongPasswordValidator()]],
      confirmPassword: ['', Validators.required],
      role: ['USER']
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    // Auto-logout when navigating to register page
    if (this.authService.isLoggedIn()) {
      this.authService.logout().subscribe();
    }

    // Listen to username changes for real-time availability check
    this.registerForm.get('username')?.valueChanges.subscribe(username => {
      if (username && username.length >= 5) {
        this.checkUsernameAvailability(username);
      } else {
        this.usernameAvailable = null;
        this.usernameErrorMessage = '';
      }
    });
  }

  noNumbersValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const hasNumbers = /\d/.test(control.value);
    return hasNumbers ? { hasNumbers: true } : null;
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword) return null;

    return password.value === confirmPassword.value ? null : { passwordMismatch: true };
  }

  onSubmit(): void {
    if (this.registerForm.valid) {
      this.loading = true;
      this.errorMessage = '';

      const { confirmPassword, countryCode, phoneNumber, ...registerRequest } = this.registerForm.value;
      
      // Concatenate country code and phone number
      const mobileNumber = countryCode + phoneNumber;

      this.authService.register({ ...registerRequest, mobileNumber }).subscribe({
        next: (response) => {
          this.loading = false;
          this.registrationSuccess = true;
          this.generatedUserId = 'USER' + Math.floor(Math.random() * 100000);
        },
        error: (error) => {
          this.loading = false;
          console.error('Registration error:', error);
          console.error('Error object:', JSON.stringify(error));
          
          // Parse the error to extract only the message
          let errorMsg = 'Registration failed. Please try again.';
          
          try {
            // Check if error.error is an object with message property
            if (error.error && typeof error.error === 'object' && error.error.message) {
              errorMsg = error.error.message;
            }
            // Check if error.error is a string
            else if (error.error && typeof error.error === 'string') {
              // Try to parse if it's a JSON string
              try {
                const parsed = JSON.parse(error.error);
                if (parsed.message) {
                  errorMsg = parsed.message;
                } else {
                  errorMsg = error.error;
                }
              } catch {
                // Not JSON, use as is
                errorMsg = error.error;
              }
            }
            // Check for HTTP error message
            else if (error.message) {
              errorMsg = error.message;
            }
            // Check for specific status codes
            else if (error.status === 409) {
              errorMsg = 'Email or username already registered.';
            }
          } catch (e) {
            console.error('Error parsing error message:', e);
          }
          
          this.errorMessage = errorMsg;
        }
      });
    }
  }

  resetForm(): void {
    this.registerForm.reset({ role: 'USER' });
    this.errorMessage = '';
  }

  navigateToLogin(): void {
    this.router.navigate(['/login']);
  }

  getErrorMessage(fieldName: string): string {
    const field = this.registerForm.get(fieldName);
    if (!field || !field.touched || !field.errors) return '';

    const errors = field.errors;
    
    switch (fieldName) {
      case 'name':
        if (errors['required']) return 'Name is required';
        if (errors['minlength']) return 'Name must be at least 3 characters long';
        if (errors['hasNumbers']) return 'Name cannot contain numbers';
        if (errors['pattern']) return 'Name must contain only letters and spaces';
        break;
      case 'email':
        if (errors['required']) return 'Email is required';
        if (errors['email']) return 'Enter a valid email address';
        break;
      case 'phoneNumber':
        if (errors['required']) return 'Phone number is required';
        if (errors['pattern']) return 'Phone number must be 10 digits starting with 6-9';
        break;
      case 'address':
        if (errors['required']) return 'Address is required';
        if (errors['minlength']) return 'Address must be at least 10 characters long';
        break;
      case 'username':
        if (errors['required']) return 'Username is required';
        if (errors['minlength']) return 'Username must be at least 5 characters';
        if (errors['pattern']) return 'Username cannot contain spaces';
        break;
      case 'password':
        if (errors['required']) return 'Password is required';
        if (errors['strongPassword']) {
          const passwordErrors = getPasswordErrors(field);
          return 'Password must contain: ' + passwordErrors.join(', ');
        }
        break;
      case 'confirmPassword':
        if (errors['required']) return 'Please confirm your password';
        if (this.registerForm.errors?.['passwordMismatch']) return 'Passwords do not match';
        break;
    }
    return '';
  }

  // Helper methods for password validation display
  hasMinLength(): boolean {
    const password = this.registerForm.get('password')?.value || '';
    return password.length >= 8;
  }

  hasUppercase(): boolean {
    const password = this.registerForm.get('password')?.value || '';
    return /[A-Z]/.test(password);
  }

  hasLowercase(): boolean {
    const password = this.registerForm.get('password')?.value || '';
    return /[a-z]/.test(password);
  }

  hasNumber(): boolean {
    const password = this.registerForm.get('password')?.value || '';
    return /[0-9]/.test(password);
  }

  hasSpecialChar(): boolean {
    const password = this.registerForm.get('password')?.value || '';
    return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  }

  checkUsernameAvailability(username: string): void {
    this.usernameCheckLoading = true;
    this.usernameAvailable = null;
    this.usernameErrorMessage = '';

    this.authService.checkUsernameAvailability(username).subscribe({
      next: (response) => {
        this.usernameCheckLoading = false;
        this.usernameAvailable = response.available;
        if (!response.available) {
          this.usernameErrorMessage = 'Username is already taken';
        }
      },
      error: () => {
        this.usernameCheckLoading = false;
        this.usernameAvailable = null;
      }
    });
  }
}
