import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function strongPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    if (!value) {
      return null;
    }

    const hasUpperCase = /[A-Z]/.test(value);
    const hasLowerCase = /[a-z]/.test(value);
    const hasNumeric = /[0-9]/.test(value);
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value);
    const isLengthValid = value.length >= 8;

    const passwordValid = hasUpperCase && hasLowerCase && hasNumeric && hasSpecialChar && isLengthValid;

    return !passwordValid ? {
      strongPassword: {
        hasUpperCase,
        hasLowerCase,
        hasNumeric,
        hasSpecialChar,
        isLengthValid
      }
    } : null;
  };
}

export function getPasswordErrors(control: AbstractControl | null): string[] {
  if (!control || !control.errors || !control.errors['strongPassword']) {
    return [];
  }

  const errors: string[] = [];
  const requirements = control.errors['strongPassword'];

  if (!requirements.isLengthValid) {
    errors.push('At least 8 characters');
  }
  if (!requirements.hasUpperCase) {
    errors.push('At least one uppercase letter (A-Z)');
  }
  if (!requirements.hasLowerCase) {
    errors.push('At least one lowercase letter (a-z)');
  }
  if (!requirements.hasNumeric) {
    errors.push('At least one number (0-9)');
  }
  if (!requirements.hasSpecialChar) {
    errors.push('At least one special character (!@#$%^&*...)');
  }

  return errors;
}
