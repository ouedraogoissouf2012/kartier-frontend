import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../../../core/http/api.service';
import { User, UserRole } from '../../../auth/domain/models/user.model';
import { ServiceOffert } from '../../domain/models/service.model';

interface PrestataireProfile {
  id: string;
  nom: string;
  quartierNom?: string;
  noteMoyenne?: number;
  nbEvaluations: number;
  services: ServiceOffert[];
}

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatChipsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-header">
      <h2>Gestion des utilisateurs</h2>
      <span class="count">{{ users.length }} utilisateur(s)</span>
    </div>

    <div *ngIf="loading" class="center">
      <mat-spinner diameter="48"></mat-spinner>
    </div>

    <table *ngIf="!loading" mat-table [dataSource]="users" class="full-width">

      <ng-container matColumnDef="nom">
        <th mat-header-cell *matHeaderCellDef>Nom</th>
        <td mat-cell *matCellDef="let u">
          <div style="display:flex; align-items:center; gap:8px;">
            <strong>{{ u.nom }}</strong>
            <mat-icon *ngIf="u.verifie" class="verifie-icon"
              title="Prestataire vérifié">verified</mat-icon>
          </div>
          <div class="email">{{ u.email }}</div>
        </td>
      </ng-container>

      <ng-container matColumnDef="telephone">
        <th mat-header-cell *matHeaderCellDef>Téléphone</th>
        <td mat-cell *matCellDef="let u">{{ u.telephone || '—' }}</td>
      </ng-container>

      <ng-container matColumnDef="role">
        <th mat-header-cell *matHeaderCellDef>Rôle</th>
        <td mat-cell *matCellDef="let u">
          <mat-chip [color]="getRoleColor(u.role)" highlighted>
            {{ getRoleLabel(u.role) }}
          </mat-chip>
        </td>
      </ng-container>

      <ng-container matColumnDef="actif">
        <th mat-header-cell *matHeaderCellDef>Actif</th>
        <td mat-cell *matCellDef="let u">
          <mat-slide-toggle
            [checked]="u.actif"
            (change)="toggleActif(u)"
            [disabled]="u.role === 'ADMIN'"
          ></mat-slide-toggle>
        </td>
      </ng-container>

      <ng-container matColumnDef="verifie">
        <th mat-header-cell *matHeaderCellDef>Vérifié</th>
        <td mat-cell *matCellDef="let u">
          <button mat-icon-button *ngIf="u.role === 'PRESTATAIRE'"
            (click)="toggleVerifie(u)"
            [title]="u.verifie ? 'Retirer la vérification' : 'Marquer comme vérifié'"
            [class.verifie-actif]="u.verifie" class="verifie-bouton">
            <mat-icon>{{ u.verifie ? 'verified' : 'verified_outlined' }}</mat-icon>
          </button>
        </td>
      </ng-container>

      <ng-container matColumnDef="profil">
        <th mat-header-cell *matHeaderCellDef>Profil</th>
        <td mat-cell *matCellDef="let u">
          <button mat-icon-button (click)="viewProfile(u.id)"
              *ngIf="u.role === 'PRESTATAIRE'">
            <mat-icon>visibility</mat-icon>
          </button>
        </td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"
          [class.inactive-row]="!row.actif"></tr>
    </table>

    <!-- Panel profil prestataire -->
    <div *ngIf="selectedProfile" class="profile-panel">
      <div class="panel-header">
        <h3>{{ selectedProfile.nom }}</h3>
        <button mat-icon-button (click)="selectedProfile = null">
          <mat-icon>close</mat-icon>
        </button>
      </div>
      <p><mat-icon>place</mat-icon> {{ selectedProfile.quartierNom || 'Quartier non défini' }}</p>
      <p>
        <mat-icon>star</mat-icon>
        {{ selectedProfile.noteMoyenne ? (selectedProfile.noteMoyenne | number:'1.1-1') + ' / 5' : 'Pas encore noté' }}
        ({{ selectedProfile.nbEvaluations }} avis)
      </p>
      <div *ngFor="let s of selectedProfile.services" class="service-item">
        <strong>{{ s.titre }}</strong> — {{ s.categorie }}
        <span *ngIf="s.tarif"> — {{ s.tarif }} FCFA/h</span>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display:flex; align-items:center; gap:16px; margin-bottom:24px; }
    .count { color: var(--k-text-3); font-size:14px; }
    .verifie-icon { color: var(--k-success); font-size:18px; height:18px; width:18px; }
    .email { font-size:12px; color: var(--k-text-3); }
    .verifie-bouton { color: var(--k-text-3); }
    .verifie-bouton.verifie-actif { color: var(--k-success); }
    .full-width { width:100%; }
    .center { display:flex; justify-content:center; padding:48px; }
    .inactive-row { opacity: 0.5; }
    .profile-panel {
      margin-top: 24px; padding: 20px; border: 1px solid var(--k-card-border);
      border-radius: 12px; background: var(--k-fill-2);
    }
    .panel-header { display:flex; justify-content:space-between; align-items:center; }
    .panel-header h3 { margin:0; }
    .service-item { padding: 8px 0; border-bottom: 1px solid var(--k-divider); font-size:14px; }
    p { display:flex; align-items:center; gap:6px; color: var(--k-text-2); }
  `],
})
export class UsersListComponent implements OnInit {
  users: User[] = [];
  loading = false;
  selectedProfile: PrestataireProfile | null = null;
  columns = ['nom', 'telephone', 'role', 'actif', 'verifie', 'profil'];

  constructor(private api: ApiService, private snackBar: MatSnackBar) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    // Endpoint admin à créer côté backend
    // Pour l'instant on simule avec un tableau vide
    this.api.get<User[]>('/admin/users').subscribe({
      next: (data) => { this.users = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  toggleActif(user: User): void {
    // Appel PUT /api/v1/admin/users/{id}/toggle-actif
    this.api.put(`/admin/users/${user.id}/toggle-actif`, {}).subscribe({
      next: () => {
        user.actif = !user.actif;
        this.snackBar.open(
          `Compte ${user.actif ? 'activé' : 'désactivé'}`,
          'OK', { duration: 2000 }
        );
      },
      error: () => this.snackBar.open('Erreur', 'OK', { duration: 2000 }),
    });
  }

  toggleVerifie(user: any): void {
    this.api.put(`/admin/users/${user.id}/toggle-verifie`, {}).subscribe({
      next: (updated: any) => {
        user.verifie = updated.verifie;
        this.snackBar.open(
          updated.verifie ? 'Prestataire vérifié' : 'Vérification retirée',
          'OK', { duration: 2000 }
        );
      },
      error: () => this.snackBar.open('Erreur', 'OK', { duration: 2000 }),
    });
  }

  viewProfile(userId: string): void {
    this.api.get<any>(`/users/${userId}/profile`).subscribe({
      next: (profile: PrestataireProfile) => this.selectedProfile = profile,
      error: () => this.snackBar.open('Profil introuvable', 'OK', { duration: 2000 }),
    });
  }

  getRoleLabel(role: UserRole): string {
    return ({ CLIENT: 'Client', PRESTATAIRE: 'Prestataire', ADMIN: 'Admin' } as Record<UserRole, string>)[role] ?? role;
  }

  getRoleColor(role: UserRole): string {
    return ({ CLIENT: 'primary', PRESTATAIRE: 'accent', ADMIN: 'warn' } as Record<UserRole, string>)[role] ?? '';
  }
}
