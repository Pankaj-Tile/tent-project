import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';
import { AdminService } from '../../../services/admin.service';
import { AdminUserResponse, RegisterRequest } from '../../../models/user.model';
import { strongPasswordValidator, getPasswordErrors } from '../../../validators/password.validator';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, NavbarComponent],
  templateUrl: './user-management.component.html',
  styleUrl: './user-management.component.scss'
})
export class UserManagementComponent implements OnInit {
  users: AdminUserResponse[] = [];
  userForm: FormGroup;
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  showModal: boolean = false;
  editingUser: AdminUserResponse | null = null;
  currentPage: number = 0;
  totalPages: number = 0;
  roles = ['USER', 'STAFF', 'ADMIN'];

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
    private adminService: AdminService,
    private router: Router
  ) {
    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z\s]+$/), this.noNumbersValidator]],
      username: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^\S+$/)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, strongPasswordValidator()]],
      countryCode: ['+91', Validators.required],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      address: ['', [Validators.minLength(10)]],
      role: ['USER', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.adminService.getAllUsers(this.currentPage, 10).subscribe({
      next: (response: any) => {
        this.users = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (error: any) => {
        this.errorMessage = 'Failed to load users.';
        this.loading = false;
      }
    });
  }

  openAddModal(): void {
    this.editingUser = null;
    this.userForm.reset({ role: 'USER', countryCode: '+91' });
    this.userForm.get('password')?.setValidators([Validators.required, strongPasswordValidator()]);
    this.showModal = true;
  }

  openEditModal(user: AdminUserResponse): void {
    this.editingUser = user;
    
    // Split phone number into country code and number
    let countryCode = '+91';
    let phoneNumber = '';
    
    if (user.mobileNumber) {
      // Try to extract country code (assuming format like +919876543210)
      const match = user.mobileNumber.match(/^(\+\d{1,4})(\d{10})$/);
      if (match) {
        countryCode = match[1];
        phoneNumber = match[2];
      } else {
        // Fallback: assume it's just the number
        phoneNumber = user.mobileNumber.replace(/^\+/, '').slice(-10);
      }
    }
    
    this.userForm.patchValue({
      name: user.name,
      username: user.username,
      email: user.email,
      countryCode: countryCode,
      phoneNumber: phoneNumber,
      address: user.address,
      role: user.role
    });
    this.userForm.get('password')?.clearValidators();
    this.userForm.get('password')?.setValue('');
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.userForm.reset();
  }

  saveUser(): void {
    if (this.userForm.valid) {
      this.loading = true;
      
      // Concatenate country code and phone number
      const mobileNumber = this.userForm.get('countryCode')?.value + this.userForm.get('phoneNumber')?.value;
      
      if (this.editingUser) {
        // Update user - Use AdminService
        const updateData: RegisterRequest = {
          name: this.userForm.get('name')?.value,
          email: this.userForm.get('email')?.value,
          mobileNumber: mobileNumber,
          address: this.userForm.get('address')?.value,
          username: this.userForm.get('username')?.value,
          role: this.userForm.get('role')?.value,
          password: this.userForm.get('password')?.value || '' // Empty if not changed
        };
        
        this.adminService.updateUser(this.editingUser.id, updateData).subscribe({
          next: () => {
            this.successMessage = 'User updated successfully';
            this.closeModal();
            this.loadUsers();
            this.loading = false;
            setTimeout(() => this.successMessage = '', 3000);
          },
          error: (error: any) => {
            this.errorMessage = error.error?.message || 'Failed to update user.';
            this.loading = false;
            setTimeout(() => this.errorMessage = '', 5000);
          }
        });
      } else {
        // Add new user
        const { countryCode, phoneNumber, ...formData } = this.userForm.value;
        const registerData: RegisterRequest = {
          ...formData,
          mobileNumber: mobileNumber
        };
        this.adminService.addUser(registerData).subscribe({
          next: () => {
            this.successMessage = `${registerData.role} added successfully`;
            this.closeModal();
            this.loadUsers();
            this.loading = false;
            setTimeout(() => this.successMessage = '', 3000);
          },
          error: (error) => {
            this.errorMessage = error.error?.message || 'Failed to add user.';
            this.loading = false;
            setTimeout(() => this.errorMessage = '', 5000);
          }
        });
      }
    }
  }

  toggleUserStatus(userId: number, currentStatus: string): void {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const action = newStatus === 'ACTIVE' ? 'activate' : 'deactivate';
    
    this.loading = true;
    this.adminService.updateUserStatus(userId, newStatus).subscribe({
      next: (response) => {
        this.successMessage = `User ${action}d successfully`;
        this.loadUsers();
        this.loading = false;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error: any) => {
        console.error('Error updating user status:', error);
        this.errorMessage = error.error?.message || `Failed to ${action} user.`;
        this.loading = false;
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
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
    return this.authService.getUsername() || 'Admin';
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadUsers();
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadUsers();
    }
  }

  getRoleBadgeClass(role: string): string {
    switch(role) {
      case 'ADMIN': return 'role-admin';
      case 'STAFF': return 'role-staff';
      case 'USER': return 'role-user';
      default: return '';
    }
  }

  noNumbersValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const hasNumbers = /\d/.test(control.value);
    return hasNumbers ? { hasNumbers: true } : null;
  }

  getErrorMessage(fieldName: string): string {
    const field = this.userForm.get(fieldName);
    if (!field || !field.touched || !field.errors) return '';

    const errors = field.errors;
    
    switch (fieldName) {
      case 'name':
        if (errors['required']) return 'Name is required';
        if (errors['minlength']) return 'Name must be at least 3 characters long';
        if (errors['hasNumbers']) return 'Name cannot contain numbers';
        if (errors['pattern']) return 'Name must contain only letters and spaces';
        break;
      case 'username':
        if (errors['required']) return 'Username is required';
        if (errors['minlength']) return 'Username must be at least 3 characters';
        if (errors['pattern']) return 'Username cannot contain spaces';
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
      case 'password':
        if (errors['required']) return 'Password is required';
        if (errors['strongPassword']) return 'Password does not meet requirements';
        break;
    }
    return '';
  }

  // Password validation helper methods
  hasMinLength(): boolean {
    const password = this.userForm.get('password')?.value || '';
    return password.length >= 8;
  }

  hasUppercase(): boolean {
    const password = this.userForm.get('password')?.value || '';
    return /[A-Z]/.test(password);
  }

  hasLowercase(): boolean {
    const password = this.userForm.get('password')?.value || '';
    return /[a-z]/.test(password);
  }

  hasNumber(): boolean {
    const password = this.userForm.get('password')?.value || '';
    return /[0-9]/.test(password);
  }

  hasSpecialChar(): boolean {
    const password = this.userForm.get('password')?.value || '';
    return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  }
}
