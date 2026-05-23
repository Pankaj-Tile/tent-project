import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { AdminService } from '../../../services/admin.service';
import { AuthService } from '../../../services/auth.service';
import { InvoiceResponse } from '../../../models/payment.model';

@Component({
  selector: 'app-invoice-management',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, NavbarComponent],
  templateUrl: './invoice-management.component.html',
  styleUrl: './invoice-management.component.scss'
})
export class InvoiceManagementComponent implements OnInit {
  invoices: InvoiceResponse[] = [];
  loading: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  currentPage: number = 0;
  totalPages: number = 0;
  pageSize: number = 10;
  searchForm: FormGroup;
  editForm: FormGroup;
  showEditModal: boolean = false;
  editingInvoice: InvoiceResponse | null = null;

  constructor(
    private adminService: AdminService,
    private authService: AuthService,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.searchForm = this.fb.group({
      searchType: ['all'],
      searchValue: ['']
    });

    this.editForm = this.fb.group({
      totalAmount: ['', [Validators.required, Validators.min(0)]],
      taxes: [{ value: '', disabled: true }]
    });

    // Auto-calculate taxes when total amount changes (18% GST)
    this.editForm.get('totalAmount')?.valueChanges.subscribe(totalAmount => {
      if (totalAmount && totalAmount > 0) {
        const baseAmount = totalAmount / 1.18;
        const taxes = totalAmount - baseAmount;
        this.editForm.get('taxes')?.setValue(taxes.toFixed(2), { emitEvent: false });
      }
    });
  }

  ngOnInit(): void {
    this.loadInvoices();
  }

  loadInvoices(): void {
    this.loading = true;
    this.adminService.getAllInvoices(this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.invoices = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load invoices.';
        this.loading = false;
      }
    });
  }

  searchInvoices(): void {
    const searchType = this.searchForm.get('searchType')?.value;
    const searchValue = this.searchForm.get('searchValue')?.value;

    if (searchType === 'all' || !searchValue) {
      this.loadInvoices();
      return;
    }

    this.loading = true;
    let invoiceNumber, username, bookingId;

    if (searchType === 'invoiceNumber') {
      invoiceNumber = searchValue;
    } else if (searchType === 'username') {
      username = searchValue;
    } else if (searchType === 'bookingId') {
      bookingId = parseInt(searchValue);
    }

    this.adminService.searchInvoices(invoiceNumber, username, bookingId, this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.invoices = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Search failed. Please try again.';
        this.loading = false;
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  clearSearch(): void {
    this.searchForm.reset({ searchType: 'all', searchValue: '' });
    this.currentPage = 0;
    this.loadInvoices();
  }

  openEditModal(invoice: InvoiceResponse): void {
    this.editingInvoice = invoice;
    this.editForm.patchValue({
      totalAmount: invoice.totalAmount,
      taxes: invoice.taxes
    });
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.editingInvoice = null;
    this.editForm.reset();
  }

  saveInvoice(): void {
    if (this.editForm.valid && this.editingInvoice) {
      this.loading = true;
      const totalAmount = this.editForm.get('totalAmount')?.value;
      const baseAmount = totalAmount / 1.18;
      const taxes = totalAmount - baseAmount;
      
      const data = {
        totalAmount: totalAmount,
        taxes: parseFloat(taxes.toFixed(2))
      };

      this.adminService.updateInvoice(this.editingInvoice.invoiceId, data).subscribe({
        next: () => {
          this.successMessage = 'Invoice updated successfully';
          this.closeEditModal();
          this.loadInvoices();
          this.loading = false;
          setTimeout(() => this.successMessage = '', 5000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to update invoice.';
          this.loading = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
    }
  }

  downloadInvoice(invoice: InvoiceResponse): void {
    this.adminService.downloadInvoicePdf(invoice.bookingResponse.bookingId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `invoice-${invoice.invoiceId}.pdf`;
        link.click();
      },
      error: (error) => {
        this.errorMessage = 'Failed to download invoice. Please try again.';
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      const searchType = this.searchForm.get('searchType')?.value;
      if (searchType === 'all') {
        this.loadInvoices();
      } else {
        this.searchInvoices();
      }
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      const searchType = this.searchForm.get('searchType')?.value;
      if (searchType === 'all') {
        this.loadInvoices();
      } else {
        this.searchInvoices();
      }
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
    return this.authService.getUsername() || 'Admin';
  }
}
