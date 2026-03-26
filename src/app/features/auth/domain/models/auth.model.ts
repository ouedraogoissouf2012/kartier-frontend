import { UserRole } from './user.model';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  nom: string;
  email: string;
  telephone: string;
  password: string;
  role: 'CLIENT' | 'PRESTATAIRE';
}

export interface AuthResponse {
  token: string;
  userId: string;
  nom: string;
  email: string;
  role: UserRole;
}
