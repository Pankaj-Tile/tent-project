import { Component, Input, Output, EventEmitter, OnInit, OnChanges, forwardRef, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-custom-datepicker',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './custom-datepicker.component.html',
  styleUrls: ['./custom-datepicker.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomDatepickerComponent),
      multi: true
    }
  ]
})
export class CustomDatepickerComponent implements OnInit, OnChanges, ControlValueAccessor {
  @Input() disabledDates: string[] = [];
  @Input() minDate: string = '';
  @Input() maxDate: string = '';
  @Output() dateSelected = new EventEmitter<string>();

  showCalendar = false;
  selectedDate: Date | null = null;
  displayValue = '';
  
  currentMonth: Date = new Date();
  calendarDays: (Date | null)[][] = [];
  
  monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  private onChange: any = () => {};
  private onTouched: any = () => {};

  constructor(private elementRef: ElementRef) {}

  ngOnInit() {
    console.log('CustomDatepicker initialized with disabled dates:', this.disabledDates);
    this.generateCalendar();
  }

  ngOnChanges() {
    console.log('CustomDatepicker disabledDates changed:', this.disabledDates);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent) {
    if (this.showCalendar && !this.elementRef.nativeElement.contains(event.target)) {
      this.showCalendar = false;
    }
  }

  writeValue(value: any): void {
    if (value) {
      // Parse date string as local date to avoid timezone issues
      if (typeof value === 'string') {
        const [year, month, day] = value.split('-').map(Number);
        this.selectedDate = new Date(year, month - 1, day);
      } else {
        this.selectedDate = new Date(value);
      }
      this.displayValue = this.formatDate(this.selectedDate);
      this.currentMonth = new Date(this.selectedDate);
      this.generateCalendar();
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  toggleCalendar() {
    this.showCalendar = !this.showCalendar;
    if (this.showCalendar) {
      this.generateCalendar();
    }
  }

  generateCalendar() {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const startingDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    
    this.calendarDays = [];
    let week: (Date | null)[] = [];
    
    // Fill empty cells before first day
    for (let i = 0; i < startingDayOfWeek; i++) {
      week.push(null);
    }
    
    // Fill days of month
    for (let day = 1; day <= daysInMonth; day++) {
      week.push(new Date(year, month, day));
      
      if (week.length === 7) {
        this.calendarDays.push(week);
        week = [];
      }
    }
    
    // Fill remaining cells
    if (week.length > 0) {
      while (week.length < 7) {
        week.push(null);
      }
      this.calendarDays.push(week);
    }
  }

  previousMonth() {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() - 1, 1);
    this.generateCalendar();
  }

  nextMonth() {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + 1, 1);
    this.generateCalendar();
  }

  selectDate(date: Date | null) {
    if (!date || this.isDateDisabled(date)) {
      return;
    }
    
    this.selectedDate = date;
    this.displayValue = this.formatDate(date);
    this.showCalendar = false;
    
    const dateString = this.toDateString(date);
    this.onChange(dateString);
    this.dateSelected.emit(dateString);
    this.onTouched();
  }

  isDateDisabled(date: Date | null): boolean {
    if (!date) return true;
    
    const dateString = this.toDateString(date);
    
    // Check if date is in the past (before today)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    
    if (checkDate < today) {
      return true;
    }
    
    // Check if date is in disabled dates array
    if (this.disabledDates.includes(dateString)) {
      return true;
    }
    
    // Check if date is before min date
    if (this.minDate) {
      const minDateTime = new Date(this.minDate).getTime();
      if (date.getTime() < minDateTime) {
        return true;
      }
    }
    
    // Check if date is after max date
    if (this.maxDate) {
      const maxDateTime = new Date(this.maxDate).getTime();
      if (date.getTime() > maxDateTime) {
        return true;
      }
    }
    
    return false;
  }

  isToday(date: Date | null): boolean {
    if (!date) return false;
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }

  isSelected(date: Date | null): boolean {
    if (!date || !this.selectedDate) return false;
    return date.getDate() === this.selectedDate.getDate() &&
           date.getMonth() === this.selectedDate.getMonth() &&
           date.getFullYear() === this.selectedDate.getFullYear();
  }

  private toDateString(date: Date): string {
    // Use local date components to avoid timezone conversion
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  clearDate() {
    this.selectedDate = null;
    this.displayValue = '';
    this.onChange('');
    this.dateSelected.emit('');
    this.showCalendar = false;
  }

  goToToday() {
    this.currentMonth = new Date();
    this.generateCalendar();
  }
}
