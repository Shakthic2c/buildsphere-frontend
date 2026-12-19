import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { IonContent, IonSpinner } from '@ionic/angular';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.page.html',
  styleUrls: ['./forgot-password.page.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, IonContent, IonSpinner],
})
export class ForgotPasswordPage {
  step: 'request' | 'reset' | 'done' = 'request';

  requestForm: FormGroup;
  resetForm: FormGroup;

  isLoading = false;
  showPassword = false;
  showConfirmPassword = false;
  errorMessage = '';
  successMessage = '';
  generatedToken = '';
  submittedEmail = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.requestForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });

    this.resetForm = this.fb.group(
      {
        token: ['', [Validators.required]],
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: this.passwordMatchValidator }
    );
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const pw = group.get('newPassword')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pw && confirm && pw !== confirm ? { passwordMismatch: true } : null;
  }

  onRequestReset(): void {
    if (this.requestForm.invalid || this.isLoading) {
      this.requestForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const email = String(this.requestForm.get('email')?.value ?? '').trim();
    this.submittedEmail = email;

    this.authService
      .forgotPassword(email)
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.successMessage =
              response.data?.message ||
              response.message ||
              'Reset code generated. Please enter it below.';
            if (response.data?.resetToken) {
              this.generatedToken = response.data.resetToken;
              this.resetForm.patchValue({ token: response.data.resetToken });
            }
            this.step = 'reset';
          } else {
            this.errorMessage = response.message || 'Unable to process request.';
          }
        },
        error: (err: unknown) => {
          if (err instanceof HttpErrorResponse) {
            this.errorMessage =
              err.error?.message ||
              (err.status === 0
                ? 'Cannot reach BuildSphere server. Please ensure the backend is running.'
                : 'Unable to send reset code. Please try again.');
          } else {
            this.errorMessage = 'Request timed out. Please try again.';
          }
        },
      });
  }

  onResetPassword(): void {
    if (this.resetForm.invalid || this.isLoading) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const token = String(this.resetForm.get('token')?.value ?? '').trim();
    const newPassword = String(this.resetForm.get('newPassword')?.value ?? '');

    this.authService
      .resetPassword({ token, newPassword })
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.successMessage =
              response.message || 'Password has been reset successfully.';
            this.step = 'done';
          } else {
            this.errorMessage = response.message || 'Unable to reset password.';
          }
        },
        error: (err: unknown) => {
          if (err instanceof HttpErrorResponse) {
            const fieldErrors = err.error?.errors as Record<string, string> | undefined;
            const firstFieldError = fieldErrors ? Object.values(fieldErrors)[0] : undefined;
            this.errorMessage =
              firstFieldError ||
              err.error?.message ||
              (err.status === 0
                ? 'Cannot reach BuildSphere server. Please ensure the backend is running.'
                : 'Invalid or expired reset code. Please try again.');
          } else {
            this.errorMessage = 'Request timed out. Please try again.';
          }
        },
      });
  }

  backToRequest(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.step = 'request';
  }

  goToLogin(): void {
    this.router.navigateByUrl('/login');
  }
}
