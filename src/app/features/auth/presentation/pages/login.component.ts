import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { AuthUseCase } from '../../domain/usecases/auth.usecase';
import { AuthRepository } from '../../data/repositories/auth.repository';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatIconModule,
  ],
  template: `
    <div class="login-page">

      <!-- Décoration de fond -->
      <div class="bg-blobs">
        <div class="blob b1"></div>
        <div class="blob b2"></div>
        <div class="blob b3"></div>
      </div>

      <!-- Barre de navigation minimale -->
      <header class="login-header">
        <a routerLink="/explorer" class="header-logo">
          <mat-icon>location_city</mat-icon>
          <span>Kartier</span>
        </a>
        <a routerLink="/explorer" class="header-skip">
          Parcourir sans compte
          <mat-icon>arrow_forward</mat-icon>
        </a>
      </header>

      <!-- Carte centrée -->
      <main class="login-main">
        <div class="login-card k-animate">

          <!-- En-tête de la carte -->
          <div class="card-top">
            <div class="card-icon">
              <mat-icon>location_city</mat-icon>
            </div>
            <h1>Bon retour !</h1>
            <p>Connectez-vous à votre espace Kartier</p>
          </div>

          <!-- Formulaire -->
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="login-form">

            <mat-form-field appearance="outline" class="field-full">
              <mat-label>Adresse email</mat-label>
              <mat-icon matPrefix class="field-icon">mail_outline</mat-icon>
              <input matInput type="email" formControlName="email" autocomplete="email" />
              <mat-error *ngIf="form.get('email')?.hasError('required')">Email requis</mat-error>
              <mat-error *ngIf="form.get('email')?.hasError('email')">Email invalide</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="field-full">
              <mat-label>Mot de passe</mat-label>
              <mat-icon matPrefix class="field-icon">lock_outline</mat-icon>
              <input
                matInput
                [type]="showPassword ? 'text' : 'password'"
                formControlName="password"
                autocomplete="current-password"
              />
              <button mat-icon-button matSuffix type="button" (click)="showPassword = !showPassword" tabindex="-1">
                <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error *ngIf="form.get('password')?.hasError('required')">Mot de passe requis</mat-error>
            </mat-form-field>

            <button
              mat-flat-button
              class="btn-submit"
              type="submit"
              [disabled]="loading || form.invalid"
            >
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
              <span *ngIf="!loading">Se connecter</span>
            </button>

          </form>

          <!-- Séparateur -->
          <div class="divider">
            <span>ou</span>
          </div>

          <!-- Continuer sans compte -->
          <a routerLink="/explorer" class="btn-guest">
            <mat-icon>explore</mat-icon>
            Continuer sans compte
          </a>

          <!-- Inscription -->
          <p class="register-hint">
            Pas encore de compte ?
            <a routerLink="/auth/register" class="register-link">S'inscrire gratuitement</a>
          </p>

        </div>
      </main>

    </div>
  `,
  styles: [`
    :host { display: block; }

    .login-page {
      min-height: 100vh;
      background: var(--k-bg);
      display: flex;
      flex-direction: column;
      position: relative;
      overflow: hidden;
    }

    /* ── Blobs de fond ─────────────────────── */
    .bg-blobs { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
    .blob {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      opacity: 0.35;
    }
    .b1 {
      width: 600px; height: 600px;
      background: var(--k-primary-300);
      top: -200px; right: -150px;
    }
    .b2 {
      width: 400px; height: 400px;
      background: var(--k-amber-400);
      bottom: -100px; left: -100px;
      opacity: 0.2;
    }
    .b3 {
      width: 300px; height: 300px;
      background: var(--k-accent);
      top: 40%; left: 5%;
      opacity: 0.12;
    }

    /* ── Header ─────────────────────────────── */
    .login-header {
      position: relative;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 40px;
    }
    .header-logo {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 20px;
      font-weight: 800;
      color: var(--k-primary-600);
      text-decoration: none;
      letter-spacing: -0.02em;
    }
    .header-logo mat-icon { color: var(--k-primary-500); }
    .header-skip {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 14px;
      font-weight: 500;
      color: var(--k-text-2);
      text-decoration: none;
      transition: var(--k-transition);
    }
    .header-skip mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .header-skip:hover { color: var(--k-primary-500); }

    /* ── Main ───────────────────────────────── */
    .login-main {
      position: relative;
      z-index: 10;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 20px 48px;
    }

    /* ── Card ───────────────────────────────── */
    .login-card {
      width: 100%;
      max-width: 440px;
      background: white;
      border-radius: 28px;
      padding: 44px 40px;
      box-shadow:
        0 4px 6px rgba(26,10,0,0.04),
        0 12px 40px rgba(26,10,0,0.10),
        0 0 0 1px rgba(26,10,0,0.04);
    }

    /* ── Card top ────────────────────────────── */
    .card-top {
      text-align: center;
      margin-bottom: 32px;
    }
    .card-icon {
      width: 60px;
      height: 60px;
      border-radius: 18px;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-700));
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
      box-shadow: 0 8px 20px rgba(224,123,57,0.3);
    }
    .card-icon mat-icon {
      color: white;
      font-size: 28px !important;
      width: 28px !important;
      height: 28px !important;
    }
    .card-top h1 {
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: var(--k-text);
      margin: 0 0 8px;
    }
    .card-top p {
      font-size: 14px;
      color: var(--k-text-2);
      margin: 0;
    }

    /* ── Form ────────────────────────────────── */
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .field-full { width: 100%; }
    .field-icon { color: var(--k-text-3) !important; }

    .btn-submit {
      width: 100%;
      height: 52px !important;
      font-size: 15px !important;
      font-weight: 600 !important;
      border-radius: 14px !important;
      margin-top: 8px;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-700)) !important;
      color: white !important;
      letter-spacing: 0.01em;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px;
      box-shadow: 0 4px 15px rgba(224,123,57,0.35) !important;
      transition: var(--k-transition) !important;
    }
    .btn-submit:hover:not([disabled]) {
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(224,123,57,0.45) !important;
    }
    .btn-submit[disabled] { opacity: 0.6; }

    /* ── Divider ────────────────────────────── */
    .divider {
      display: flex;
      align-items: center;
      gap: 16px;
      margin: 24px 0;
      color: var(--k-text-3);
      font-size: 13px;
    }
    .divider::before, .divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--k-border);
    }

    /* ── Bouton guest ───────────────────────── */
    .btn-guest {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      height: 48px;
      border: 1.5px solid var(--k-border);
      border-radius: 14px;
      background: var(--k-bg);
      color: var(--k-text-2);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: var(--k-transition);
    }
    .btn-guest mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--k-text-3); }
    .btn-guest:hover {
      border-color: var(--k-primary-300);
      background: var(--k-primary-50);
      color: var(--k-primary-600);
    }
    .btn-guest:hover mat-icon { color: var(--k-primary-500); }

    /* ── Register hint ──────────────────────── */
    .register-hint {
      margin: 20px 0 0;
      text-align: center;
      font-size: 14px;
      color: var(--k-text-2);
    }
    .register-link {
      color: var(--k-primary-600);
      font-weight: 600;
      text-decoration: none;
    }
    .register-link:hover { text-decoration: underline; }

    @media (max-width: 480px) {
      .login-header { padding: 16px 20px; }
      .login-card { padding: 32px 24px; border-radius: 20px; }
      .header-skip span:not(mat-icon) { display: none; }
    }
  `],
})
export class LoginComponent {
  form: FormGroup;
  loading = false;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private authUseCase: AuthUseCase,
    private authRepository: AuthRepository,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.form = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading = true;

    this.authUseCase.login(this.form.value).subscribe({
      next: () => {
        const user = this.authRepository.getCurrentUser();
        if (user?.role === 'ADMIN')             this.router.navigate(['/dashboard']);
        else if (user?.role === 'PRESTATAIRE')  this.router.navigate(['/prestataire']);
        else                                    this.router.navigate(['/client']);
      },
      error: (err) => {
        this.loading = false;
        const msg = err.status === 401 ? 'Email ou mot de passe incorrect' : 'Une erreur est survenue';
        this.snackBar.open(msg, 'Fermer', { duration: 4000 });
      },
    });
  }
}
