import type { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () => import('./core/features/authentication/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    loadComponent: () => import('./core/features/authentication/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./core/features/authentication/forgot-password/forgot-password.page').then(
        (m) => m.ForgotPasswordPage
      ),
  },
  {
    path: 'customer/dashboard',
    canActivate: [authGuard, roleGuard('CUSTOMER')],
    loadComponent: () => import('./core/features/customer/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'customer/onboarding',
    canActivate: [authGuard, roleGuard('CUSTOMER')],
    loadComponent: () =>
      import('./core/features/customer/customer-onboarding/customer-onboarding.page').then(
        (m) => m.CustomerOnboardingPage
      ),
  },
  {
    path: 'admin/dashboard',
    canActivate: [authGuard, roleGuard('ADMIN')],
    loadComponent: () => import('./core/features/customer/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'location-selection',
    canActivate: [authGuard, roleGuard('CUSTOMER')],
    loadComponent: () =>
      import('./pages/common/location-selection/location-selection.page').then((m) => m.LocationSelectionPage),
  },
  {
    path: 'home',
    redirectTo: 'customer/dashboard',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
