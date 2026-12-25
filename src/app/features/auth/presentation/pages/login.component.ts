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
import { ThemeToggleComponent } from '../../../../core/theme/theme-toggle.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatIconModule, ThemeToggleComponent,
  ],
  template: `
    <div class="lp">

      <!-- ── Panneau gauche — Marque ─────────────────────────────── -->
      <aside class="lp__brand">
        <div class="lp__brand-inner">

          <!-- Logo -->
          <a routerLink="/explorer" class="lp__logo">
            <div class="lp__logo-icon">
              <mat-icon>location_city</mat-icon>
            </div>
            <span>Kartier</span>
          </a>

          <!-- Titre principal -->
          <div class="lp__brand-copy">
            <p class="lp__brand-pre">Bienvenue sur</p>
            <h1 class="lp__brand-h1">
              <span class="lp__brand-h1-light">La plateforme des</span>
              <span class="lp__brand-h1-big">services</span>
              <span class="lp__brand-h1-light">de votre quartier.</span>
            </h1>
          </div>

          <!-- Témoignages / trust -->
          <div class="lp__trust">
            <div class="lp__trust-avatars">
              <div class="lp__av lp__av--1">A</div>
              <div class="lp__av lp__av--2">K</div>
              <div class="lp__av lp__av--3">M</div>
              <div class="lp__av lp__av--4">F</div>
            </div>
            <div class="lp__trust-text">
              <strong>200+ prestataires</strong> vérifiés
              <div class="lp__stars">★★★★★ <span>4.8 / 5</span></div>
            </div>
          </div>

          <!-- Déco cartes flottantes -->
          <div class="lp__deco">
            <div class="lp__deco-card lp__deco-card--1">
              <div class="lp__deco-icon">🔧</div>
              <div class="lp__deco-info">
                <span class="lp__deco-titre">Réparation robinet</span>
                <span class="lp__deco-prestataire">Kouamé A. • Plombier</span>
              </div>
              <span class="lp__deco-badge">Vérifié</span>
            </div>
            <div class="lp__deco-card lp__deco-card--2">
              <div class="lp__deco-icon">⚡</div>
              <div class="lp__deco-info">
                <span class="lp__deco-titre">Installation électrique</span>
                <span class="lp__deco-prestataire">Ama S. • Électricien</span>
              </div>
              <span class="lp__deco-badge">Top</span>
            </div>
          </div>

        </div>

        <!-- Vagues déco fond -->
        <div class="lp__brand-glow lp__brand-glow--1"></div>
        <div class="lp__brand-glow lp__brand-glow--2"></div>
      </aside>

      <!-- ── Panneau droit — Formulaire ──────────────────────────── -->
      <main class="lp__form-panel">

        <app-theme-toggle class="lp__theme"></app-theme-toggle>

        <!-- Header mobile uniquement -->
        <div class="lp__mobile-header">
          <a routerLink="/explorer" class="lp__logo lp__logo--dark">
            <div class="lp__logo-icon lp__logo-icon--sm">
              <mat-icon>location_city</mat-icon>
            </div>
            <span>Kartier</span>
          </a>
        </div>

        <div class="lp__form-wrap k-animate">

          <!-- En-tête formulaire -->
          <div class="lp__form-head">
            <h2 class="lp__form-title">Bon retour !</h2>
            <p class="lp__form-sub">Connectez-vous à votre espace Kartier</p>
          </div>

          <!-- Formulaire -->
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="lp__form">

            <mat-form-field appearance="outline" class="lp__field">
              <mat-label>Adresse email</mat-label>
              <mat-icon matPrefix class="lp__field-icon">mail_outline</mat-icon>
              <input matInput type="email" formControlName="email" autocomplete="email" />
              <mat-error *ngIf="form.get('email')?.hasError('required')">Email requis</mat-error>
              <mat-error *ngIf="form.get('email')?.hasError('email')">Email invalide</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="lp__field">
              <mat-label>Mot de passe</mat-label>
              <mat-icon matPrefix class="lp__field-icon">lock_outline</mat-icon>
              <input
                matInput
                [type]="showPassword ? 'text' : 'password'"
                formControlName="password"
                autocomplete="current-password"
              />
              <button mat-icon-button matSuffix type="button"
                      (click)="showPassword = !showPassword" tabindex="-1">
                <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error *ngIf="form.get('password')?.hasError('required')">Mot de passe requis</mat-error>
            </mat-form-field>

            <button
              mat-flat-button
              class="lp__btn-submit"
              type="submit"
              [disabled]="loading || form.invalid"
            >
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
              <span *ngIf="!loading">Se connecter</span>
              <mat-icon *ngIf="!loading" class="lp__btn-arrow">arrow_forward</mat-icon>
            </button>

          </form>

          <!-- Séparateur -->
          <div class="lp__divider"><span>ou</span></div>

          <!-- Continuer sans compte -->
          <a routerLink="/explorer" class="lp__btn-guest">
            <mat-icon>explore</mat-icon>
            Parcourir sans compte
          </a>

          <!-- Inscription -->
          <p class="lp__register-hint">
            Pas encore de compte ?
            <a routerLink="/auth/register" class="lp__register-link">S'inscrire gratuitement</a>
          </p>

        </div>
      </main>

    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,200;0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400&display=swap');

    :host { display: block; }

    /* ── Tokens ───────────────────────────────────────────────────── */
    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      --brand: var(--k-primary-500);
      --brand-dk: var(--k-primary-600);
      --amber: var(--k-star);
    }

    /* ── Layout split-screen ──────────────────────────────────────── */
    .lp {
      display: flex;
      min-height: 100vh;
      font-family: var(--fb);
    }

    /* ── Panneau gauche ───────────────────────────────────────────── */
    .lp__brand {
      width: 52%;
      flex-shrink: 0;
      background: var(--k-chrome);
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px;
    }

    .lp__brand-glow {
      position: absolute;
      border-radius: 50%;
      filter: blur(100px);
      pointer-events: none;
    }
    .lp__brand-glow--1 {
      width: 500px; height: 500px;
      background: rgba(var(--k-primary-rgb), 0.18);
      top: -150px; right: -100px;
    }
    .lp__brand-glow--2 {
      width: 350px; height: 350px;
      background: rgba(var(--k-amber-rgb), 0.10);
      bottom: -80px; left: -60px;
    }

    .lp__brand-inner {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 500px;
    }

    /* Logo */
    .lp__logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      font-family: var(--fd);
      font-size: 22px;
      font-weight: 700;
      color: rgb(var(--k-on-chrome-rgb));
      letter-spacing: -0.03em;
      margin-bottom: 56px;
    }
    .lp__logo--dark { color: var(--k-text-strong); }
    .lp__logo--dark .lp__logo-icon { background: linear-gradient(135deg, var(--brand), var(--brand-dk)); }
    .lp__logo--dark .lp__logo-icon mat-icon { color: var(--k-on-primary); }

    .lp__logo-icon {
      width: 40px; height: 40px;
      border-radius: 12px;
      background: rgba(var(--k-on-chrome-rgb), 0.12);
      display: flex; align-items: center; justify-content: center;
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.15);
    }
    .lp__logo-icon--sm { width: 34px; height: 34px; border-radius: 10px; }
    .lp__logo-icon mat-icon {
      color: rgb(var(--k-on-chrome-rgb));
      font-size: 22px !important;
      width: 22px !important;
      height: 22px !important;
    }

    /* Copie principale */
    .lp__brand-copy { margin-bottom: 40px; }

    .lp__brand-pre {
      font-family: var(--fb);
      font-size: 14px;
      font-weight: 500;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin: 0 0 12px;
    }

    .lp__brand-h1 {
      margin: 0;
      line-height: 1;
    }
    .lp__brand-h1-light {
      display: block;
      font-family: var(--fb);
      font-size: clamp(14px, 1.5vw, 20px);
      font-weight: 300;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
      letter-spacing: 0.01em;
      line-height: 2;
    }
    .lp__brand-h1-big {
      display: block;
      font-family: var(--fd);
      font-size: clamp(52px, 6vw, 88px);
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 0.9;
      background: linear-gradient(110deg, var(--k-primary-500) 0%, var(--k-amber-500) 40%, var(--k-highlight) 60%, var(--k-primary-500) 100%);
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 4s linear infinite;
    }
    @keyframes shimmer { to { background-position: 200% center; } }

    /* Trust bar */
    .lp__trust {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 48px;
    }
    .lp__trust-avatars {
      display: flex;
    }
    .lp__av {
      width: 34px; height: 34px;
      border-radius: 50%;
      border: 2px solid var(--k-chrome);
      display: flex; align-items: center; justify-content: center;
      font-family: var(--fd);
      font-size: 13px;
      font-weight: 700;
      color: rgb(var(--k-on-chrome-rgb));
      margin-left: -8px;
    }
    .lp__av:first-child { margin-left: 0; }
    .lp__av--1 { background: #E07B39; }
    .lp__av--2 { background: #7DA87B; }
    .lp__av--3 { background: #F4A851; }
    .lp__av--4 { background: #3B82F6; }

    .lp__trust-text {
      font-family: var(--fb);
      font-size: 13px;
      color: rgba(var(--k-on-chrome-rgb), 0.55);
      line-height: 1.4;
    }
    .lp__trust-text strong { color: rgba(var(--k-on-chrome-rgb), 0.9); font-weight: 600; }
    .lp__stars {
      font-size: 12px;
      color: var(--amber);
    }
    .lp__stars span { color: rgba(var(--k-on-chrome-rgb), 0.5); }

    /* Cartes déco */
    .lp__deco { position: relative; height: 140px; }

    .lp__deco-card {
      position: absolute;
      background: rgba(var(--k-on-chrome-rgb), 0.05);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.10);
      border-radius: 16px;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      gap: 12px;
      backdrop-filter: blur(12px);
      width: 280px;
      animation: float 6s ease-in-out infinite;
    }
    .lp__deco-card--1 { top: 0; left: 0; transform: rotate(-2deg); animation-delay: 0s; }
    .lp__deco-card--2 { top: 60px; left: 30px; transform: rotate(1.5deg); animation-delay: -3s; }
    @keyframes float {
      0%, 100% { transform: translateY(0) rotate(var(--r, -2deg)); }
      50%       { transform: translateY(-8px) rotate(var(--r, -2deg)); }
    }
    .lp__deco-card--1 { --r: -2deg; }
    .lp__deco-card--2 { --r: 1.5deg; }

    .lp__deco-icon {
      width: 38px; height: 38px;
      border-radius: 10px;
      background: rgba(var(--k-primary-rgb), 0.18);
      border: 1px solid rgba(var(--k-primary-rgb), 0.25);
      display: flex; align-items: center; justify-content: center;
      font-size: 18px;
      flex-shrink: 0;
    }
    .lp__deco-info { flex: 1; min-width: 0; }
    .lp__deco-titre {
      display: block;
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 600;
      color: rgba(var(--k-on-chrome-rgb), 0.9);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .lp__deco-prestataire {
      display: block;
      font-family: var(--fb);
      font-size: 11px;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
      margin-top: 2px;
    }
    .lp__deco-badge {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      color: var(--brand);
      background: rgba(var(--k-primary-rgb), 0.15);
      border: 1px solid rgba(var(--k-primary-rgb), 0.25);
      border-radius: 6px;
      padding: 3px 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }

    /* ── Panneau droit — Form ─────────────────────────────────────── */
    .lp__form-panel {
      flex: 1;
      background: var(--k-canvas-2);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px 40px;
      position: relative;
    }

    .lp__mobile-header {
      display: none;
      width: 100%;
      margin-bottom: 32px;
    }

    .lp__form-wrap {
      width: 100%;
      max-width: 400px;
    }

    .lp__form-head {
      margin-bottom: 32px;
    }
    .lp__form-title {
      font-family: var(--fd);
      font-size: clamp(26px, 3vw, 34px);
      font-weight: 700;
      letter-spacing: -0.04em;
      color: var(--k-text-strong);
      margin: 0 0 8px;
    }
    .lp__form-sub {
      font-family: var(--fb);
      font-size: 14px;
      color: var(--k-text-2);
      margin: 0;
    }

    /* Form */
    .lp__form {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .lp__field { width: 100%; }
    .lp__field-icon { color: var(--k-text-3) !important; }

    .lp__btn-submit {
      width: 100%;
      height: 54px !important;
      font-family: var(--fb) !important;
      font-size: 15px !important;
      font-weight: 700 !important;
      border-radius: 16px !important;
      margin-top: 12px;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600)) !important;
      color: var(--k-on-primary) !important;
      letter-spacing: 0.01em;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px;
      box-shadow: 0 6px 24px rgba(var(--k-primary-rgb), 0.40) !important;
      transition: all 0.25s cubic-bezier(0.4,0,0.2,1) !important;
    }
    .lp__btn-submit:hover:not([disabled]) {
      transform: translateY(-2px);
      box-shadow: 0 10px 32px rgba(var(--k-primary-rgb), 0.50) !important;
    }
    .lp__btn-submit[disabled] { opacity: 0.55; }
    .lp__btn-arrow {
      font-size: 18px !important;
      width: 18px !important;
      height: 18px !important;
    }

    /* Divider */
    .lp__divider {
      display: flex;
      align-items: center;
      gap: 16px;
      margin: 24px 0;
      font-family: var(--fb);
      font-size: 13px;
      color: var(--k-text-3);
    }
    .lp__divider::before, .lp__divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--k-border);
    }

    /* Guest btn */
    .lp__btn-guest {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      height: 50px;
      border: 1.5px solid var(--k-border);
      border-radius: 16px;
      background: var(--k-card);
      color: var(--k-text-2);
      font-family: var(--fb);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: all 0.2s ease;
    }
    .lp__btn-guest mat-icon {
      font-size: 18px !important;
      width: 18px !important;
      height: 18px !important;
      color: var(--k-text-3);
    }
    .lp__btn-guest:hover {
      border-color: var(--k-primary-500);
      background: var(--k-primary-50);
      color: var(--k-primary-600);
    }
    .lp__btn-guest:hover mat-icon { color: var(--k-primary-500); }

    /* Register hint */
    .lp__register-hint {
      margin: 20px 0 0;
      text-align: center;
      font-family: var(--fb);
      font-size: 14px;
      color: var(--k-text-2);
    }
    .lp__register-link {
      color: var(--k-primary-500);
      font-weight: 700;
      text-decoration: none;
    }
    .lp__register-link:hover { text-decoration: underline; }

    /* Bascule de thème, en haut à droite du panneau du formulaire */
    .lp__theme { position: absolute; top: 16px; right: 16px; color: var(--k-text-2); }

    /* ── Responsive ───────────────────────────────────────────────── */
    @media (max-width: 900px) {
      .lp__brand { width: 44%; padding: 32px; }
      .lp__brand-h1-big { font-size: clamp(44px, 7vw, 70px); }
      .lp__deco { display: none; }
    }

    @media (max-width: 680px) {
      .lp { flex-direction: column; }
      .lp__brand { display: none; }
      .lp__form-panel { justify-content: flex-start; padding: 24px 24px 48px; }
      .lp__mobile-header { display: flex; }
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
