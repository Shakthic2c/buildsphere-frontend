import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TokenService } from '../services/token.service';

export const roleGuard = (requiredRole: string): CanActivateFn => {
  return () => {
    const tokenService = inject(TokenService);
    const router = inject(Router);

    if (!tokenService.isLoggedIn()) {
      return router.createUrlTree(['/login']);
    }

    if (tokenService.hasRole(requiredRole)) {
      return true;
    }

    if (tokenService.hasRole('ADMIN')) {
      return router.createUrlTree(['/admin/dashboard']);
    }
    if (tokenService.hasRole('CUSTOMER')) {
      return router.createUrlTree(['/customer/dashboard']);
    }

    return router.createUrlTree(['/login']);
  };
};
