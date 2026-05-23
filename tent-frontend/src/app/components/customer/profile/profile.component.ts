import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';
import { UserResponse } from '../../../models/user.model';
import { strongPasswordValidator, getPasswordErrors } from '../../../validators/password.validator';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, NavbarComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  profileForm: FormGroup;
  passwordForm: FormGroup;
  user: UserResponse | null = null;
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  username: string = '';
  editMode: boolean = false;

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
    private userService: UserService,
    private authService: AuthService,
    private router: Router
  ) {
    this.profileForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z\s]+$/), this.noNumbersValidator]],
      email: ['', [Validators.required, Validators.email]],
      countryCode: ['+91', Validators.required],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      address: ['', [Validators.required, Validators.minLength(10)]],
      username: [{ value: '', disabled: true }],
      role: [{ value: '', disabled: true }]
    });

    this.passwordForm = this.fb.group({
      oldPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, strongPasswordValidator()]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.userService.getProfile(this.username).subscribe({
      next: (user) => {
        this.user = user;
        
        // Split phone number into country code and number
        let countryCode = '+91';
        let phoneNumber = '';
        
        if (user.mobileNumber) {
          const match = user.mobileNumber.match(/^(\+\d{1,4})(\d{10})$/);
          if (match) {
            countryCode = match[1];
            phoneNumber = match[2];
          } else {
            phoneNumber = user.mobileNumber.replace(/^\+/, '').slice(-10);
          }
        }
        
        this.profileForm.patchValue({
          ...user,
          countryCode: countryCode,
          phoneNumber: phoneNumber
        });
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load profile.';
        this.loading = false;
      }
    });
  }

  toggleEditMode(): void {
    this.editMode = !this.editMode;
    if (!this.editMode && this.user) {
      // Split phone number when canceling edit
      let countryCode = '+91';
      let phoneNumber = '';
      
      if (this.user.mobileNumber) {
        const match = this.user.mobileNumber.match(/^(\+\d{1,4})(\d{10})$/);
        if (match) {
          countryCode = match[1];
          phoneNumber = match[2];
        } else {
          phoneNumber = this.user.mobileNumber.replace(/^\+/, '').slice(-10);
        }
      }
      
      this.profileForm.patchValue({
        ...this.user,
        countryCode: countryCode,
        phoneNumber: phoneNumber
      });
    }
  }

  updateProfile(): void {
    if (this.profileForm.valid) {
      this.loading = true;
      
      // Concatenate country code and phone number
      const mobileNumber = this.profileForm.get('countryCode')?.value + this.profileForm.get('phoneNumber')?.value;
      
      const { countryCode, phoneNumber, ...formData } = this.profileForm.getRawValue();
      const updateData = {
        ...formData,
        mobileNumber: mobileNumber,
        password: 'dummy123' // Backend requires password
      };

      this.userService.updateProfile(this.username, updateData).subscribe({
        next: (user) => {
          this.user = user;
          this.successMessage = 'Profile updated successfully';
          this.editMode = false;
          this.loading = false;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to update profile.';
          this.loading = false;
        }
      });
    }
  }

  changePassword(): void {
    if (this.passwordForm.valid) {
      this.loading = true;
      this.authService.changePassword(this.passwordForm.value).subscribe({
        next: () => {
          this.successMessage = 'Password changed successfully';
          this.passwordForm.reset();
          this.loading = false;
          setTimeout(() => {
            this.successMessage = '';
          }, 5000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to change password.';
          this.loading = false;
          setTimeout(() => {
            this.errorMessage = '';
          }, 5000);
        }
      });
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

  noNumbersValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const hasNumbers = /\d/.test(control.value);
    return hasNumbers ? { hasNumbers: true } : null;
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.get('newPassword')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    
    if (!newPassword || !confirmPassword) {
      return null;
    }
    
    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  getErrorMessage(fieldName: string): string {
    const field = this.profileForm.get(fieldName);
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
    }
    return '';
  }

  // Password validation helper methods
  hasMinLength(): boolean {
    const password = this.passwordForm.get('newPassword')?.value || '';
    return password.length >= 8;
  }

  hasUppercase(): boolean {
    const password = this.passwordForm.get('newPassword')?.value || '';
    return /[A-Z]/.test(password);
  }

  hasLowercase(): boolean {
    const password = this.passwordForm.get('newPassword')?.value || '';
    return /[a-z]/.test(password);
  }

  hasNumber(): boolean {
    const password = this.passwordForm.get('newPassword')?.value || '';
    return /[0-9]/.test(password);
  }

  hasSpecialChar(): boolean {
    const password = this.passwordForm.get('newPassword')?.value || '';
    return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  }
}
