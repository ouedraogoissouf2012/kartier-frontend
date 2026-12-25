import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/http/api.service';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';
import { Router } from '@angular/router';

@Component({
  selector: 'app-mon-profil-client',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatIconModule,
  ],
  template: `
    <div class="cp">

      <!-- Loading -->
      <div *ngIf="loading" class="cp__loader">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <ng-container *ngIf="!loading">

        <!-- ── Hero ──────────────────────────────────────────────── -->
        <div class="cp__hero">
          <div class="cp__hero-inner">
            <div class="cp__avatar">{{ initiale }}</div>
            <div class="cp__hero-info">
              <h1 class="cp__hero-name">{{ profile?.nom }}</h1>
              <p class="cp__hero-email">{{ profile?.email }}</p>
              <span class="cp__badge">Client</span>
            </div>
          </div>

          <!-- Accès rapides -->
          <div class="cp__shortcuts">
            <a routerLink="/client/demandes" class="cp__shortcut">
              <div class="cp__shortcut-icon cp__shortcut-icon--blue">
                <mat-icon>inbox</mat-icon>
              </div>
              <span>Mes demandes</span>
              <mat-icon class="cp__shortcut-arrow">arrow_forward</mat-icon>
            </a>
            <a routerLink="/client/conversations" class="cp__shortcut">
              <div class="cp__shortcut-icon cp__shortcut-icon--brand">
                <mat-icon>chat_bubble_outline</mat-icon>
              </div>
              <span>Mes messages</span>
              <mat-icon class="cp__shortcut-arrow">arrow_forward</mat-icon>
            </a>
            <a routerLink="/explorer" class="cp__shortcut">
              <div class="cp__shortcut-icon cp__shortcut-icon--green">
                <mat-icon>search</mat-icon>
              </div>
              <span>Explorer les services</span>
              <mat-icon class="cp__shortcut-arrow">arrow_forward</mat-icon>
            </a>
          </div>
        </div>

        <!-- ── Formulaire édition ──────────────────────────────── -->
        <div class="cp__section">
          <div class="cp__section-head">
            <div class="cp__section-icon"><mat-icon>edit_note</mat-icon></div>
            <div>
              <h2 class="cp__section-title">Informations personnelles</h2>
              <p class="cp__section-sub">Modifier vos coordonnées</p>
            </div>
          </div>

          <form [formGroup]="form" (ngSubmit)="save()" class="cp__form">
            <div class="cp__row">
              <mat-form-field appearance="outline" class="cp__field">
                <mat-label>Nom complet</mat-label>
                <mat-icon matPrefix class="cp__fi">person_outline</mat-icon>
                <input matInput formControlName="nom" />
              </mat-form-field>

              <mat-form-field appearance="outline" class="cp__field">
                <mat-label>Téléphone</mat-label>
                <mat-icon matPrefix class="cp__fi">phone_outlined</mat-icon>
                <input matInput formControlName="telephone" />
              </mat-form-field>
            </div>

            <div class="cp__form-actions">
              <button
                mat-flat-button
                class="cp__btn-save"
                type="submit"
                [disabled]="saving || form.pristine"
              >
                <mat-spinner *ngIf="saving" diameter="18"></mat-spinner>
                <mat-icon *ngIf="!saving">save</mat-icon>
                <span>{{ saving ? 'Enregistrement...' : 'Enregistrer' }}</span>
              </button>
            </div>
          </form>
        </div>

        <!-- ── Zone danger ───────────────────────────────────────── -->
        <div class="cp__section cp__section--danger">
          <div class="cp__section-head">
            <div class="cp__section-icon cp__section-icon--red"><mat-icon>warning_amber</mat-icon></div>
            <div>
              <h2 class="cp__section-title cp__section-title--red">Zone sensible</h2>
              <p class="cp__section-sub">Ces actions sont irréversibles</p>
            </div>
          </div>

          <button mat-stroked-button class="cp__btn-logout" (click)="logout()">
            <mat-icon>logout</mat-icon>
            Se déconnecter
          </button>
        </div>

      </ng-container>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      --brand: var(--k-primary-500);
      --accent: var(--k-accent);
      display: block;
      padding: 32px 40px;
      font-family: var(--fb);
    }

    .cp__loader { display: flex; justify-content: center; padding: 64px; }

    /* ── Hero ───────────────────────────────────────────────────── */
    .cp__hero {
      background: var(--k-chrome);
      border-radius: 24px;
      padding: 32px;
      margin-bottom: 24px;
    }
    .cp__hero-inner {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 24px;
    }
    .cp__avatar {
      width: 72px; height: 72px;
      border-radius: 20px;
      background: linear-gradient(135deg, var(--k-accent), var(--k-accent-dk));
      color: rgb(var(--k-on-chrome-rgb));
      font-family: var(--fd);
      font-size: 28px;
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 8px 20px rgba(var(--k-accent-rgb), 0.35);
    }
    .cp__hero-name {
      font-family: var(--fd);
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: rgb(var(--k-on-chrome-rgb));
      margin: 0 0 4px;
    }
    .cp__hero-email {
      font-family: var(--fb);
      font-size: 13px;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
      margin: 0 0 8px;
    }
    .cp__badge {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--accent);
      background: rgba(var(--k-accent-rgb), 0.15);
      border: 1px solid rgba(var(--k-accent-rgb), 0.25);
      border-radius: 6px;
      padding: 3px 10px;
    }

    /* Shortcuts */
    .cp__shortcuts {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cp__shortcut {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgba(var(--k-on-chrome-rgb), 0.04);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.07);
      text-decoration: none;
      color: rgba(var(--k-on-chrome-rgb), 0.7);
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 500;
      transition: all 0.18s ease;
    }
    .cp__shortcut:hover {
      background: rgba(var(--k-on-chrome-rgb), 0.08);
      color: rgb(var(--k-on-chrome-rgb));
    }
    .cp__shortcut span { flex: 1; }
    .cp__shortcut-icon {
      width: 32px; height: 32px;
      border-radius: 9px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .cp__shortcut-icon mat-icon { font-size: 16px !important; width: 16px !important; height: 16px !important; }
    .cp__shortcut-icon--brand { background: rgba(var(--k-primary-rgb), 0.15); }
    .cp__shortcut-icon--brand mat-icon { color: var(--brand); }
    .cp__shortcut-icon--blue { background: rgba(var(--k-info-rgb), 0.15); }
    .cp__shortcut-icon--blue mat-icon { color: var(--k-info-400); }
    .cp__shortcut-icon--green { background: rgba(var(--k-accent-rgb), 0.15); }
    .cp__shortcut-icon--green mat-icon { color: var(--accent); }
    .cp__shortcut-arrow { font-size: 14px !important; width: 14px !important; height: 14px !important; color: rgba(var(--k-on-chrome-rgb), 0.25); }

    /* ── Sections ────────────────────────────────────────────────── */
    .cp__section {
      background: var(--k-card);
      border-radius: 20px;
      padding: 28px;
      margin-bottom: 16px;
      border: 1px solid var(--k-card-border);
    }
    .cp__section--danger { border-color: var(--k-danger-border); background: var(--k-danger-bg); }
    .cp__section-head {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      margin-bottom: 24px;
    }
    .cp__section-icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      background: rgba(var(--k-primary-rgb), 0.10);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .cp__section-icon mat-icon { color: var(--brand); font-size: 22px !important; width: 22px !important; height: 22px !important; }
    .cp__section-icon--red { background: rgba(var(--k-danger-rgb), 0.10); }
    .cp__section-icon--red mat-icon { color: var(--k-danger); }

    .cp__section-title {
      font-family: var(--fd);
      font-size: 17px;
      font-weight: 700;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    .cp__section-title--red { color: var(--k-danger-strong); }
    .cp__section-sub { font-family: var(--fb); font-size: 13px; color: var(--k-text-3); margin: 0; }

    /* Form */
    .cp__form { display: flex; flex-direction: column; gap: 8px; }
    .cp__row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .cp__field { width: 100%; }
    .cp__fi { color: var(--k-text-3) !important; }

    .cp__form-actions { display: flex; margin-top: 4px; }
    .cp__btn-save {
      height: 48px !important;
      font-family: var(--fb) !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      border-radius: 14px !important;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600)) !important;
      color: var(--k-on-primary) !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px;
      padding: 0 24px !important;
      box-shadow: 0 4px 16px rgba(var(--k-primary-rgb), 0.25) !important;
      transition: all 0.2s ease !important;
    }
    .cp__btn-save:hover:not([disabled]) { transform: translateY(-1px); }
    .cp__btn-save[disabled] { opacity: 0.5; }
    .cp__btn-save mat-icon { font-size: 18px !important; width: 18px !important; height: 18px !important; }

    .cp__btn-logout {
      font-family: var(--fb) !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      height: 44px !important;
      border-radius: 12px !important;
      color: var(--k-danger) !important;
      border-color: var(--k-danger-border) !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px;
    }
    .cp__btn-logout mat-icon { font-size: 18px !important; width: 18px !important; height: 18px !important; }

    @media (max-width: 640px) {
      :host { padding: 20px; }
      .cp__row { grid-template-columns: 1fr; }
    }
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
