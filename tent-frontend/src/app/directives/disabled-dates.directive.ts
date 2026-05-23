import { Directive, ElementRef, Input, OnInit, Renderer2, HostListener } from '@angular/core';

@Directive({
  selector: '[appDisabledDates]',
  standalone: true
})
export class DisabledDatesDirective implements OnInit {
  @Input('appDisabledDates') disabledDates: string[] = [];

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngOnInit() {
    // Add custom styling for date input
    this.renderer.setStyle(this.el.nativeElement, 'position', 'relative');
  }

  @HostListener('input', ['$event'])
  onInput(event: Event) {
    const input = event.target as HTMLInputElement;
    const selectedDate = input.value;
    
    if (this.disabledDates && this.disabledDates.includes(selectedDate)) {
      // Clear the input if a disabled date is selected
      input.value = '';
      
      // Show a visual feedback
      this.renderer.addClass(this.el.nativeElement, 'date-blocked');
      setTimeout(() => {
        this.renderer.removeClass(this.el.nativeElement, 'date-blocked');
      }, 500);
      
      // Optionally show an alert
      alert('This date is already booked. Please select a different date.');
    }
  }

  @HostListener('change', ['$event'])
  onChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const selectedDate = input.value;
    
    if (this.disabledDates && this.disabledDates.includes(selectedDate)) {
      input.value = '';
      event.preventDefault();
      event.stopPropagation();
    }
  }
}
