import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription, finalize } from 'rxjs';
import { IonContent, IonSpinner } from '@ionic/angular';
import { AuthService } from '../../../services/auth.service';
import { GoogleAuthService } from '../../../services/google-auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, IonContent, IonSpinner],
})
export class LoginPage implements AfterViewInit, OnDestroy {
  @ViewChild('googleBtnContainer') googleBtnContainer?: ElementRef<HTMLElement>;

  loginForm: FormGroup;
  isLoading = false;
  showPassword = false;
  errorMessage = '';
  googleRendered = false;

  private googleSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private googleAuth: GoogleAuthService,
    private router: Router,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  )

  //google
  
  
  {
    const savedEmail = localStorage.getItem('buildsphere_remember_email') || '';
    this.loginForm = this.fb.group({
      email: [savedEmail, [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      rememberMe: [!!savedEmail],
    });

    this.googleSub = this.googleAuth.credential$.subscribe((idToken) => {
      this.handleGoogleCredential(idToken);
    });
  }

  async ngAfterViewInit(): Promise<void> {

  if (!this.googleBtnContainer?.nativeElement) {
    return;
  }

  this.googleRendered =
    await this.googleAuth.initializeAndRender(
      this.googleBtnContainer.nativeElement
    );
}

  ngOnDestroy(): void {
    this.googleSub?.unsubscribe();
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onGoogleFallbackClick(): void {
    if (!this.googleAuth.isConfigured()) {
      this.errorMessage =
        `Google Sign-In is not enabled for ${window.location.origin}. Add this origin to Authorized JavaScript origins in Google Cloud Console or sign in with email and password.`;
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
        if (response.success && response.data) {
          this.navigateByRole(response.data.roles || []);
        } else {
          this.isLoading = false;
          this.errorMessage = response.message || 'Google login failed.';
        }
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading = false;
        this.errorMessage =
          err.error?.message || 'Google authentication failed. Please try again.';
      },
    });
  }

  onLogin(): void {
    if (this.loginForm.invalid || this.isLoading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const email = String(this.loginForm.get('email')?.value ?? '').trim();
    const password = String(this.loginForm.get('password')?.value ?? '');
    const rememberMe = !!this.loginForm.get('rememberMe')?.value;

    if (rememberMe) {
      localStorage.setItem('buildsphere_remember_email', email);
    } else {
      localStorage.removeItem('buildsphere_remember_email');
    }

    this.authService.login({ email, password }).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.navigateByRole(response.data.roles || []);
        } else {
          this.isLoading = false;
          this.errorMessage = response.message || 'Login failed.';
          this.cdr.detectChanges();
        }
      },
      error: (error: unknown) => {
        this.isLoading = false;
        if (error instanceof HttpErrorResponse) {
          this.errorMessage =
            error.error?.message ||
            (error.status === 0
              ? 'Cannot reach BuildSphere server. Please ensure the backend is running.'
              : 'Invalid email or password. Please try again.');
        } else {
          this.errorMessage = 'Request timed out. Please ensure the backend is running and try again.';
        }
        this.cdr.detectChanges();
      },
    });
  }

  // private navigateByRole(roles: string[]): void {
  //   const normalized = roles.map((r) => r.toUpperCase());
  //   if (normalized.includes('ADMIN')) {
  //     this.router.navigateByUrl('/admin/dashboard');
  //   } else if (normalized.includes('CUSTOMER')) {
  //     this.router.navigateByUrl('/customer/dashboard');
  //   } else if (normalized.includes('PROVIDER')) {
  //     this.router.navigateByUrl('/customer/dashboard');
  //   } else {
  //     this.errorMessage = 'No valid role assigned to this account.';
  //   }
  // }


private navigateByRole(roles: string[]): void {
  const normalized = roles.map(role => role.toUpperCase());

  if (normalized.includes('ADMIN')) {
    this.isLoading = false;
    this.router.navigateByUrl('/admin/dashboard');
    return;
  }

  if (normalized.includes('CUSTOMER')) {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.authService
      .getCustomerProfile()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: response => {
          if (response.success && response.data) {
            if (response.data.profileCompleted) {
              this.router.navigateByUrl('/customer/dashboard');
            } else {
              this.router.navigateByUrl('/customer/onboarding');
            }
          } else {
            this.errorMessage =
              response.message || 'Unable to retrieve customer profile.';
            this.cdr.detectChanges();
          }
        },
        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Unable to check your customer profile. Please try again.';
          this.cdr.detectChanges();
        }
      });

    return;
  }

  if (normalized.includes('PROVIDER')) {
    this.isLoading = false;
    this.router.navigateByUrl('/customer/dashboard');
    return;
  }

  this.isLoading = false;
  this.errorMessage = 'No valid role assigned to this account.';
}

}
