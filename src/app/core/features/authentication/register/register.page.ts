import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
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
import { Subscription, finalize } from 'rxjs';
import { IonContent, IonSpinner } from '@ionic/angular';
import { AuthService } from '../../../services/auth.service';
import { GoogleAuthService } from '../../../services/google-auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, IonContent, IonSpinner],
})
export class RegisterPage implements AfterViewInit, OnDestroy {
  @ViewChild('googleBtnContainer') googleBtnContainer?: ElementRef<HTMLElement>;

  registerForm: FormGroup;
  isLoading = false;
  showPassword = false;
  showConfirmPassword = false;
  errorMessage = '';
  showExistsPopup = false;
  existingEmail = '';
  googleRendered = false;

  private googleSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private googleAuth: GoogleAuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.registerForm = this.fb.group(
      {
        firstName: ['', [Validators.required, Validators.minLength(2)]],
        lastName: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        phone: [''],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
        acceptTerms: [false, [Validators.requiredTrue]],
      },
      { validators: this.passwordMatchValidator }
    );

    this.googleSub = this.googleAuth.credential$.subscribe((idToken) => {
      this.handleGoogleCredential(idToken);
    });
  }

ngAfterViewInit(): void {
  void this.initializeGoogleButton();
}

private async initializeGoogleButton(): Promise<void> {
  if (!this.googleBtnContainer?.nativeElement) {
    return;
  }

  this.googleRendered = await this.googleAuth.initializeAndRender(
    this.googleBtnContainer.nativeElement
  );
}


  ngOnDestroy(): void {
    this.googleSub?.unsubscribe();
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const pw = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pw && confirm && pw !== confirm ? { passwordMismatch: true } : null;
  }

  get passwordStrength(): { label: string; percent: number; color: string } {
    const pw = String(this.registerForm.get('password')?.value || '');
    if (!pw) return { label: '', percent: 0, color: 'var(--bs-border)' };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    if (score <= 1) return { label: 'Weak', percent: 25, color: 'var(--bs-danger)' };
    if (score === 2) return { label: 'Fair', percent: 50, color: 'var(--bs-warning)' };
    if (score === 3) return { label: 'Good', percent: 75, color: 'var(--bs-info)' };
    return { label: 'Strong', percent: 100, color: 'var(--bs-success)' };
  }

  onGoogleFallbackClick(): void {
    if (!this.googleAuth.isConfigured()) {
      this.errorMessage =
        `Google Sign-In is not enabled for ${window.location.origin}. Add this origin to Authorized JavaScript origins in Google Cloud Console or create an account with email and password.`;
      this.cdr.detectChanges();
      return;
    }
    this.googleAuth.promptOneTap();
  }

  private handleGoogleCredential(idToken: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.googleLogin(idToken).subscribe({
      next: (response) => {
        this.isLoading = false;
        if (response.success && response.data) {
          this.router.navigateByUrl('/customer/dashboard');
        } else {
          this.errorMessage = response.message || 'Google sign-up failed.';
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading = false;
        this.errorMessage =
          err.error?.message || 'Google authentication failed. Please try again.';
      },
    });
  }

  onRegister(): void {
    if (this.registerForm.invalid || this.isLoading) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const v = this.registerForm.value;
    const cleanedPhone = v.phone
      ? String(v.phone).replace(/[\s\-()]/g, '').trim()
      : '';

    this.authService
      .register({
        firstName: String(v.firstName).trim(),
        lastName: String(v.lastName).trim(),
        email: String(v.email).trim(),
        phone: cleanedPhone || undefined,
        password: String(v.password),
        role: 'CUSTOMER',
      })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.router.navigateByUrl('/customer/onboarding');
          } else {
            this.errorMessage = response.message || 'Registration failed.';
            this.cdr.detectChanges();
          }
        },
        error: (err: unknown) => {
          if (err instanceof HttpErrorResponse) {
            if (err.status === 409) {
              this.existingEmail = String(v.email).trim();
              this.errorMessage =
                err.error?.message ||
                'An account with this email already exists. Please sign in or reset your password.';
              this.showExistsPopup = true;
            } else {
              const fieldErrors = err.error?.errors as Record<string, string> | undefined;
              const firstFieldError = fieldErrors ? Object.values(fieldErrors)[0] : undefined;
              this.errorMessage =
                firstFieldError ||
                err.error?.message ||
                (err.status === 0
                  ? 'Cannot reach BuildSphere server. Please ensure the backend is running.'
                  : 'Unable to create account. Please try again.');
            }
          } else {
            this.errorMessage = 'Request timed out. Please try again.';
          }
          this.cdr.detectChanges();
        },
      });
  }

  closeExistsPopup(): void {
    this.showExistsPopup = false;
  }

  goToLoginFromPopup(): void {
    this.showExistsPopup = false;
    this.router.navigateByUrl('/login');
  }
}
