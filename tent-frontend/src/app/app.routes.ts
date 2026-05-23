import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';
import { staffGuard } from './guards/staff.guard';

export const routes: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./components/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./components/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./components/auth/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./components/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'verify-otp',
    loadComponent: () => import('./components/auth/verify-otp/verify-otp.component').then(m => m.VerifyOtpComponent)
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./components/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
  },
  {
    path: 'home',
    loadComponent: () => import('./components/customer/home/home.component').then(m => m.HomeComponent),
    canActivate: [authGuard]
  },
  {
    path: 'search-tents',
    loadComponent: () => import('./components/customer/search-tents/search-rooms.component').then(m => m.SearchRoomsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'tent-details/:id',
    loadComponent: () => import('./components/customer/tent-details/room-details.component').then(m => m.RoomDetailsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'booking',
    loadComponent: () => import('./components/customer/booking/booking.component').then(m => m.BookingComponent),
    canActivate: [authGuard]
  },
  {
    path: 'payment',
    loadComponent: () => import('./components/customer/payment/payment.component').then(m => m.PaymentComponent),
    canActivate: [authGuard]
  },
  {
    path: 'otp-verification',
    loadComponent: () => import('./components/customer/otp-verification/otp-verification.component').then(m => m.OtpVerificationComponent),
    canActivate: [authGuard]
  },
  {
    path: 'my-bookings',
    loadComponent: () => import('./components/customer/my-bookings/my-bookings.component').then(m => m.MyBookingsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'reschedule/:id',
    loadComponent: () => import('./components/customer/reschedule/reschedule.component').then(m => m.RescheduleComponent),
    canActivate: [authGuard]
  },
  {
    path: 'profile',
    loadComponent: () => import('./components/customer/profile/profile.component').then(m => m.ProfileComponent),
    canActivate: [authGuard]
  },
  {
    path: 'complaints',
    loadComponent: () => import('./components/customer/complaints/complaints.component').then(m => m.ComplaintsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'admin/dashboard',
    loadComponent: () => import('./components/admin/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'admin/tents',
    loadComponent: () => import('./components/admin/tent-management/room-management.component').then(m => m.RoomManagementComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'admin/bookings',
    loadComponent: () => import('./components/admin/booking-management/booking-management.component').then(m => m.BookingManagementComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'admin/users',
    loadComponent: () => import('./components/admin/user-management/user-management.component').then(m => m.UserManagementComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'admin/profile',
    loadComponent: () => import('./components/admin/profile/profile.component').then(m => m.AdminProfileComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'admin/complaints',
    loadComponent: () => import('./components/admin/complaint-management/complaint-management.component').then(m => m.ComplaintManagementComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'admin/invoices',
    loadComponent: () => import('./components/admin/invoice-management/invoice-management.component').then(m => m.InvoiceManagementComponent),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'staff/dashboard',
    loadComponent: () => import('./components/staff/staff-dashboard/staff-dashboard.component').then(m => m.StaffDashboardComponent),
    canActivate: [authGuard, staffGuard]
  },
  { path: '**', redirectTo: '' }
];
