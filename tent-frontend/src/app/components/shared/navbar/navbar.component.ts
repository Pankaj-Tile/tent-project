import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

interface NavLink {
  label: string;
  route: string;
  icon?: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent implements OnInit {
  showProfileMenu: boolean = false;
  userRole: string = '';
  username: string = '';
  navLinks: NavLink[] = [];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.username = this.authService.getUsername() || '';
    this.userRole = this.authService.getRole() || '';
    this.setNavLinks();
  }

  setNavLinks(): void {
    switch (this.userRole) {
      case 'ADMIN':
        this.navLinks = [
          { label: 'DASHBOARD', route: '/admin/dashboard' },
          { label: 'TENTS', route: '/admin/tents' },
          { label: 'BOOKINGS', route: '/admin/bookings' },
          { label: 'USERS', route: '/admin/users' },
          { label: 'COMPLAINTS', route: '/admin/complaints' },
          { label: 'INVOICES', route: '/admin/invoices' }
        ];
        break;
      case 'STAFF':
        this.navLinks = [
          { label: 'DASHBOARD', route: '/staff/dashboard' }
        ];
        break;
      case 'USER':
        this.navLinks = [
          { label: 'HOME', route: '/home' },
          { label: 'SEARCH TENTS', route: '/search-tents' },
          { label: 'MY BOOKINGS', route: '/my-bookings' },
          { label: 'COMPLAINTS', route: '/complaints' },
          { label: 'PROFILE', route: '/profile' }
        ];
        break;
      default:
        // For landing page (not logged in)
        this.navLinks = [
          { label: 'HOME', route: '#home' },
          { label: 'FACILITIES', route: '#facilities' },
          { label: 'TENTS', route: '#tents' },
          { label: 'CONTACT', route: '#contact' }
        ];
    }
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }

  getUsername(): string {
    return this.username || 'User';
  }

  getUserRole(): string {
    return this.userRole;
  }

  scrollToSection(event: Event, anchor: string): void {
    event.preventDefault();
    const element = document.querySelector(anchor);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}
