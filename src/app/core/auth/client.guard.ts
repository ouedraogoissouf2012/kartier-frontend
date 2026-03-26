import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const clientGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token = localStorage.getItem('kartier_token');
  const raw   = localStorage.getItem('kartier_user');

  let user: any = null;
  if (raw && raw !== 'undefined' && raw !== 'null') {
    try { user = JSON.parse(raw); } catch { /* ignore */ }
  }

  if (token && user?.role === 'CLIENT') {
    return true;
  }

  router.navigate(['/auth/login']);
  return false;
};
