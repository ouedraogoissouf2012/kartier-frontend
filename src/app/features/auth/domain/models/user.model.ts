export type UserRole = 'CLIENT' | 'PRESTATAIRE' | 'ADMIN';

export interface User {
  id: string;
  nom: string;
  email: string;
  telephone: string;
  role: UserRole;
  actif: boolean;
  photo?: string;
  quartierId?: string;
  createdAt: string;
}
