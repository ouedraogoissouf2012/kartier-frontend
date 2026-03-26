import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const prestataireGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token = localStorage.getItem('kartier_token');
  const raw   = localStorage.getItem('kartier_user');
  const user  = raw ? JSON.parse(raw) : null;

  if (token && user?.role === 'PRESTATAIRE') {
    return true;
  }

  router.navigate(['/auth/login']);
  return false;
};
