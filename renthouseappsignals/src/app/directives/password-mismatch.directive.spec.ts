// renthouseappsignals/src/app/directives/password-mismatch.directive.spec.ts
import { FormControl, FormGroup } from '@angular/forms';
import { passwordMismatchValidator } from './password-mismatch.directive';

describe('passwordMismatchValidator', () => {
  it('is defined as a validator function', () => {
    expect(typeof passwordMismatchValidator).toBe('function');
  });

  it('returns null when password and confirmPassword match', () => {
    const form = new FormGroup({
      password: new FormControl('Secret123!'),
      confirmPassword: new FormControl('Secret123!'),
    });

    expect(passwordMismatchValidator(form)).toBeNull();
  });

  it('returns a validation error when password and confirmPassword differ', () => {
    const form = new FormGroup({
      password: new FormControl('Secret123!'),
      confirmPassword: new FormControl('Different123!'),
    });

    expect(passwordMismatchValidator(form)).not.toBeNull();
  });
});