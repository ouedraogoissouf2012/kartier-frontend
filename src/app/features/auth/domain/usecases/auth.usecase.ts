import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthRepository } from '../../data/repositories/auth.repository';
import { LoginRequest, RegisterRequest, AuthResponse } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthUseCase {
  constructor(private repository: AuthRepository) {}

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.repository.login(request);
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.repository.register(request);
  }

  logout(): void {
    this.repository.logout();
  }
}
