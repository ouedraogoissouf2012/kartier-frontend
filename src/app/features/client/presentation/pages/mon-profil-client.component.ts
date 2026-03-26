import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { ApiService } from '../../../../core/http/api.service';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';
import { Router } from '@angular/router';

@Component({
  selector: 'app-mon-profil-client',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatIconModule, MatDividerModule,
  ],
  template: `
    <h2>Mon profil</h2>

    <div *ngIf="loading" class="center"><mat-spinner diameter="48"></mat-spinner></div>

    <div *ngIf="!loading" class="layout">
      <!-- Infos profil -->
      <div class="avatar-section">
        <div class="avatar">{{ initiale }}</div>
        <div class="user-info">
          <div class="user-nom">{{ profile?.nom }}</div>
          <div class="user-email">{{ profile?.email }}</div>
          <span class="role-chip">Client</span>
        </div>
      </div>

      <mat-divider></mat-divider>

      <!-- Formulaire -->
      <form [formGroup]="form" (ngSubmit)="save()" class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>Nom complet</mat-label>
          <input matInput formControlName="nom" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Téléphone</mat-label>
          <input matInput formControlName="telephone" />
        </mat-form-field>

        <div class="form-actions full">
          <button mat-flat-button color="primary" type="submit" [disabled]="saving || form.pristine">
            <mat-spinner *ngIf="saving" diameter="20"></mat-spinner>
            <span *ngIf="!saving">Enregistrer</span>
          </button>
        </div>
      </form>

      <mat-divider></mat-divider>

      <div class="danger-zone">
        <button mat-stroked-button color="warn" (click)="logout()">
          <mat-icon>logout</mat-icon> Se déconnecter
        </button>
      </div>
    </div>
  `,
  styles: [`
    h2 { margin-top: 0; }
    .center { display: flex; justify-content: center; padding: 48px; }
    .layout { display: flex; flex-direction: column; gap: 24px; max-width: 600px; }
    .avatar-section { display: flex; align-items: center; gap: 20px; }
    .avatar {
      width: 64px; height: 64px; border-radius: 50%; background: #1E6B4A; color: white;
      display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: bold;
    }
    .user-nom { font-size: 18px; font-weight: 600; }
    .user-email { font-size: 14px; color: #666; margin-top: 2px; }
    .role-chip { display: inline-block; margin-top: 6px; padding: 2px 10px; border-radius: 12px; font-size: 12px; background: #e3f2fd; color: #1565c0; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .full { grid-column: 1 / -1; }
    .form-actions { display: flex; }
    .danger-zone { padding: 8px 0; }
  `],
})
export class MonProfilClientComponent implements OnInit {
  form: FormGroup;
  loading = false;
  saving = false;
  profile: any = null;
  initiale = '?';

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private authRepository: AuthRepository,
    private snackBar: MatSnackBar,
    private router: Router,
  ) {
    this.form = this.fb.group({ nom: [''], telephone: [''] });
  }

  ngOnInit(): void {
    this.loading = true;
    this.api.get<any>('/users/me').subscribe({
      next: (p) => {
        this.profile = p;
        this.initiale = p.nom?.[0]?.toUpperCase() ?? '?';
        this.form.patchValue({ nom: p.nom, telephone: p.telephone });
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  save(): void {
    this.saving = true;
    this.api.put('/users/me', this.form.value).subscribe({
      next: () => {
        this.saving = false;
        this.form.markAsPristine();
        this.snackBar.open('Profil mis à jour', 'OK', { duration: 3000 });
      },
      error: () => {
        this.saving = false;
        this.snackBar.open('Erreur lors de la mise à jour', 'OK', { duration: 3000 });
      },
    });
  }

  logout(): void {
    this.authRepository.logout();
    this.router.navigate(['/auth/login']);
  }
}
