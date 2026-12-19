import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap, timeout } from 'rxjs';
import { ApiResponse, AuthResponse, LoginRequest } from '../models/auth.model';
import { TokenService } from './token.service';
import { CustomerOnboardingRequest, CustomerProfileResponse } from '../models/customer.model';
import { environment } from '../../../environments/environment';

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: 'CUSTOMER' | 'PROVIDER';
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface ForgotPasswordResponse {
  message: string;
  resetToken?: string;
  expiresInMinutes: number;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly baseUrl = environment.apiUrl;
  private readonly requestTimeoutMs = 15000;

  constructor(
    private http: HttpClient,
    private tokenService: TokenService
  ) {}

  private authHeaders(): HttpHeaders {
    const token = this.tokenService.getAccessToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  login(request: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/login`, request)
      .pipe(
        timeout(this.requestTimeoutMs),
        tap((response) => {
          if (response.success && response.data) {
            this.tokenService.setSession(response.data);
          }
        })
      );
  }

  googleLogin(idToken: string): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/google`, { idToken })
      .pipe(
        timeout(this.requestTimeoutMs),
        tap((response) => {
          if (response.success && response.data) {
            this.tokenService.setSession(response.data);
          }
        })
      );
  }

  register(request: RegisterRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.baseUrl}/auth/register`, request)
      .pipe(
        timeout(this.requestTimeoutMs),
        tap((response) => {
          if (response.success && response.data) {
            this.tokenService.setSession(response.data);
          }
        })
      );
  }

  forgotPassword(email: string): Observable<ApiResponse<ForgotPasswordResponse>> {
    return this.http
      .post<ApiResponse<ForgotPasswordResponse>>(
        `${this.baseUrl}/auth/forgot-password`,
        { email }
      )
      .pipe(timeout(this.requestTimeoutMs));
  }

  resetPassword(request: ResetPasswordRequest): Observable<ApiResponse<void>> {
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/auth/reset-password`, request)
      .pipe(timeout(this.requestTimeoutMs));
  }

  logout(): Observable<ApiResponse<void>> {
    const token = this.tokenService.getAccessToken();

    return this.http
      .post<ApiResponse<void>>(
        `${this.baseUrl}/auth/logout`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )
      .pipe(
        tap(() => {
          this.tokenService.clearTokens();
        })
      );
  }

getCustomerProfile(): Observable<ApiResponse<CustomerProfileResponse>> {
    return this.http
      .get<ApiResponse<CustomerProfileResponse>>(
        `${this.baseUrl}/auth/customer/profile`,
        { headers: this.authHeaders() }
      )
      .pipe(timeout(this.requestTimeoutMs));
  }

  completeCustomerOnboarding(
    request: CustomerOnboardingRequest
  ): Observable<ApiResponse<CustomerProfileResponse>> {
    return this.http.post<ApiResponse<CustomerProfileResponse>>(
      `${this.baseUrl}/auth/customer/onboarding`,
      request,
      { headers: this.authHeaders() }
    );
  }

  updateCustomerProfile(
    request: CustomerOnboardingRequest
  ): Observable<ApiResponse<CustomerProfileResponse>> {
    return this.http.put<ApiResponse<CustomerProfileResponse>>(
      `${this.baseUrl}/auth/customer/profile`,
      request,
      { headers: this.authHeaders() }
    );
  }


}
