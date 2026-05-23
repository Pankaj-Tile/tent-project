import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss'
})
export class ForgotPasswordComponent {
  emailForm: FormGroup;
  loading: boolean = false;
  errorMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit(): void {
    if (this.emailForm.valid) {
      this.loading = true;
      this.errorMessage = '';

      const email = this.emailForm.value.email;

      this.authService.verifyEmail(email).subscribe({
        next: () => {
          this.loading = false;
          // Navigate to OTP page with email
          this.router.navigate(['/verify-otp'], { 
            queryParams: { email: email }
          });
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = error.error?.message || 'No account found with this email';
        }
      });
    }
  }
}
