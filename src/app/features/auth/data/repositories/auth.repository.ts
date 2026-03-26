import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { LoginRequest, RegisterRequest, AuthResponse } from '../../domain/models/auth.model';
import { User } from '../../domain/models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthRepository {
  constructor(private api: ApiService) {}

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/login', request).pipe(
      tap((res) => {
        localStorage.setItem('kartier_token', res.token);
        const user: Partial<User> = { id: res.userId, nom: res.nom, email: res.email, role: res.role };
        localStorage.setItem('kartier_user', JSON.stringify(user));
      })
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/register', request).pipe(
      tap((res) => {
        localStorage.setItem('kartier_token', res.token);
        const user: Partial<User> = { id: res.userId, nom: res.nom, email: res.email, role: res.role };
        localStorage.setItem('kartier_user', JSON.stringify(user));
      })
    );
  }

  logout(): void {
    localStorage.removeItem('kartier_token');
    localStorage.removeItem('kartier_user');
  }

  getCurrentUser(): User | null {
    const raw = localStorage.getItem('kartier_user');
    if (!raw || raw === 'undefined' || raw === 'null') return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }
}
