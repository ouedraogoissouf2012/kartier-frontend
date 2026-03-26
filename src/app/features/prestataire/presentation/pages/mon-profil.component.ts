import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../../../core/http/api.service';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';

@Component({
  selector: 'app-mon-profil',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatIconModule,
  ],
  template: `
    <h2>Mon profil</h2>

    <div *ngIf="loading" class="center"><mat-spinner diameter="48"></mat-spinner></div>

    <form *ngIf="!loading" [formGroup]="form" (ngSubmit)="save()" class="form-grid">

      <mat-form-field appearance="outline">
        <mat-label>Nom complet</mat-label>
        <input matInput formControlName="nom" />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Téléphone</mat-label>
        <input matInput formControlName="telephone" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="full">
        <mat-label>URL photo de profil</mat-label>
        <input matInput formControlName="photoUrl" placeholder="https://..." />
        <mat-icon matSuffix>photo_camera</mat-icon>
      </mat-form-field>

      <div class="actions full">
        <button mat-flat-button color="primary" type="submit" [disabled]="saving">
          <mat-spinner *ngIf="saving" diameter="20"></mat-spinner>
          <span *ngIf="!saving">Enregistrer</span>
        </button>
      </div>
    </form>

    <div *ngIf="profile" class="stats-section">
      <h3>Statistiques</h3>
      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-value">{{ profile.noteMoyenne ? (profile.noteMoyenne | number:'1.1-1') : '—' }}</div>
          <div class="stat-label">Note moyenne</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ profile.nbEvaluations }}</div>
          <div class="stat-label">Évaluations</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ profile.services?.length ?? 0 }}</div>
          <div class="stat-label">Services publiés</div>
        </div>
        <div class="stat-card" *ngIf="stats">
          <div class="stat-value">{{ stats.totalDemandes }}</div>
          <div class="stat-label">Demandes reçues</div>
        </div>
        <div class="stat-card accent" *ngIf="stats">
          <div class="stat-value">{{ stats.tauxAcceptation }}%</div>
          <div class="stat-label">Taux d'acceptation</div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    h2 { margin-top: 0; }
    .center { display:flex; justify-content:center; padding:48px; }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      max-width: 720px;
    }
    .full { grid-column: 1 / -1; }
    .actions { display: flex; gap: 12px; }
    .stats-section { margin-top: 40px; }
    .stats-section h3 { margin-bottom: 16px; }
    .stats-row { display: flex; gap: 16px; }
    .stat-card {
      background: #f5f5f5;
      border-radius: 12px;
      padding: 24px 32px;
      text-align: center;
      min-width: 120px;
    }
    .stat-value { font-size: 32px; font-weight: bold; color: #1E6B4A; }
    .stat-label { font-size: 13px; color: #666; margin-top: 4px; }
    .accent .stat-value { color: #e65100; }
  `],
})
export class MonProfilComponent implements OnInit {
  form: FormGroup;
  loading = false;
  saving = false;
  profile: any = null;
  stats: any = null;
  private userId: string;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private authRepository: AuthRepository,
    private snackBar: MatSnackBar
  ) {
    this.userId = this.authRepository.getCurrentUser()?.id ?? '';
    this.form = this.fb.group({
      nom: [''],
      telephone: [''],
      photoUrl: [''],
    });
  }

  ngOnInit(): void {
    this.loading = true;
    this.api.get<any>('/users/me').subscribe({
      next: (p) => {
        this.profile = p;
        this.form.patchValue({ nom: p.nom, telephone: p.telephone, photoUrl: p.photoUrl });
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
    this.api.get<any>('/users/me/stats').subscribe({
      next: (s) => { this.stats = s; },
      error: () => {},
    });
  }

  save(): void {
    this.saving = true;
    this.api.put('/users/me', this.form.value).subscribe({
      next: () => {
        this.saving = false;
        this.snackBar.open('Profil mis à jour', 'OK', { duration: 3000 });
      },
      error: () => {
        this.saving = false;
        this.snackBar.open('Erreur lors de la mise à jour', 'OK', { duration: 3000 });
      },
    });
  }
}
