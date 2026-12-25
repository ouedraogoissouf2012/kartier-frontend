import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder, FormGroup, ReactiveFormsModule, Validators,
  AbstractControl, ValidationErrors,
} from '@angular/forms';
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

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirm  = control.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatIconModule, ThemeToggleComponent,
  ],
  template: `
    <div class="rp">

      <!-- Glows de fond -->
      <div class="rp__glow rp__glow--1"></div>
      <div class="rp__glow rp__glow--2"></div>

      <!-- Header -->
      <header class="rp__header">
        <a routerLink="/explorer" class="rp__logo">
          <div class="rp__logo-icon">
            <mat-icon>location_city</mat-icon>
          </div>
          <span>Kartier</span>
        </a>
        <app-theme-toggle class="rp__theme"></app-theme-toggle>
        <a routerLink="/auth/login" class="rp__back-link">
          Déjà un compte ?
          <mat-icon>arrow_forward</mat-icon>
        </a>
      </header>

      <!-- Contenu -->
      <main class="rp__main">

        <!-- Carte formulaire -->
        <div class="rp__card k-animate">

          <!-- En-tête carte -->
          <div class="rp__card-head">
            <h1 class="rp__title">Créer votre compte</h1>
            <p class="rp__sub">Rejoignez la communauté Kartier</p>
          </div>

          <!-- Sélection du rôle -->
          <div class="rp__role-section">
            <p class="rp__role-label">Je suis :</p>
            <div class="rp__role-cards">
              <button
                type="button"
                class="rp__role-card"
                [class.rp__role-card--active]="form.get('role')?.value === 'CLIENT'"
                (click)="form.get('role')?.setValue('CLIENT')"
              >
                <div class="rp__role-icon">
                  <mat-icon>person_outline</mat-icon>
                </div>
                <div class="rp__role-text">
                  <span class="rp__role-name">Habitant</span>
                  <span class="rp__role-desc">Je cherche des services</span>
                </div>
                <div class="rp__role-check">
                  <mat-icon>check_circle</mat-icon>
                </div>
              </button>

              <button
                type="button"
                class="rp__role-card"
                [class.rp__role-card--active]="form.get('role')?.value === 'PRESTATAIRE'"
                (click)="form.get('role')?.setValue('PRESTATAIRE')"
              >
                <div class="rp__role-icon rp__role-icon--prestataire">
                  <mat-icon>home_repair_service</mat-icon>
                </div>
                <div class="rp__role-text">
                  <span class="rp__role-name">Prestataire</span>
                  <span class="rp__role-desc">Je propose des services</span>
                </div>
                <div class="rp__role-check">
                  <mat-icon>check_circle</mat-icon>
                </div>
              </button>
            </div>
          </div>

          <!-- Formulaire -->
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="rp__form">

            <!-- Grille 2 colonnes pour nom + tel -->
            <div class="rp__row">
              <mat-form-field appearance="outline" class="rp__field">
                <mat-label>Nom complet</mat-label>
                <mat-icon matPrefix class="rp__fi">person_outline</mat-icon>
                <input matInput formControlName="nom" placeholder="Kouamé Assi" />
                <mat-error *ngIf="form.get('nom')?.hasError('required')">Nom requis</mat-error>
                <mat-error *ngIf="form.get('nom')?.hasError('minlength')">Minimum 2 caractères</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" class="rp__field">
                <mat-label>Téléphone</mat-label>
                <mat-icon matPrefix class="rp__fi">phone_outlined</mat-icon>
                <input matInput formControlName="telephone" placeholder="+225 07 XX XX XX XX" />
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline" class="rp__field rp__field--full">
              <mat-label>Adresse email</mat-label>
              <mat-icon matPrefix class="rp__fi">mail_outline</mat-icon>
              <input matInput type="email" formControlName="email" />
              <mat-error *ngIf="form.get('email')?.hasError('required')">Email requis</mat-error>
              <mat-error *ngIf="form.get('email')?.hasError('email')">Email invalide</mat-error>
            </mat-form-field>

            <div class="rp__row">
              <mat-form-field appearance="outline" class="rp__field">
                <mat-label>Mot de passe</mat-label>
                <mat-icon matPrefix class="rp__fi">lock_outline</mat-icon>
                <input matInput [type]="showPassword ? 'text' : 'password'" formControlName="password" />
                <button mat-icon-button matSuffix type="button" (click)="showPassword = !showPassword" tabindex="-1">
                  <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
                <mat-error *ngIf="form.get('password')?.hasError('required')">Requis</mat-error>
                <mat-error *ngIf="form.get('password')?.hasError('minlength')">Min 6 caractères</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" class="rp__field">
                <mat-label>Confirmer</mat-label>
                <mat-icon matPrefix class="rp__fi">lock_outline</mat-icon>
                <input matInput [type]="showPassword ? 'text' : 'password'" formControlName="confirmPassword" />
                <mat-error *ngIf="form.hasError('passwordMismatch')">Ne correspond pas</mat-error>
              </mat-form-field>
            </div>

            <button
              mat-flat-button
              class="rp__btn-submit"
              type="submit"
              [disabled]="loading || form.invalid"
            >
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
              <ng-container *ngIf="!loading">
                <span>Créer mon compte</span>
                <mat-icon class="rp__btn-arrow">arrow_forward</mat-icon>
              </ng-container>
            </button>

          </form>

          <!-- Lien login -->
          <p class="rp__login-hint">
            Déjà un compte ?
            <a routerLink="/auth/login" class="rp__login-link">Se connecter</a>
          </p>

        </div>
      </main>

    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,200;0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400&display=swap');

    :host { display: block; }

    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      --brand: var(--k-primary-500);
      --brand-dk: var(--k-primary-600);
    }

    /* ── Page ─────────────────────────────────────────────────────── */
    .rp {
      min-height: 100vh;
      background: var(--k-chrome-page);
      display: flex;
      flex-direction: column;
      position: relative;
      overflow: hidden;
      font-family: var(--fb);
    }

    /* Glows */
    .rp__glow {
      position: fixed;
      border-radius: 50%;
      filter: blur(100px);
      pointer-events: none;
    }
    .rp__glow--1 {
      width: 600px; height: 600px;
      background: rgba(var(--k-primary-rgb), 0.13);
      top: -200px; right: -150px;
    }
    .rp__glow--2 {
      width: 400px; height: 400px;
      background: rgba(var(--k-amber-rgb), 0.07);
      bottom: -100px; left: -80px;
    }

    /* ── Header ───────────────────────────────────────────────────── */
    .rp__header {
      position: relative;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 24px 40px;
    }

    .rp__logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      font-family: var(--fd);
      font-size: 20px;
      font-weight: 700;
      color: rgb(var(--k-on-chrome-rgb));
      letter-spacing: -0.03em;
    }
    .rp__logo-icon {
      width: 38px; height: 38px;
      border-radius: 11px;
      background: rgba(var(--k-on-chrome-rgb), 0.08);
      display: flex; align-items: center; justify-content: center;
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.12);
    }
    .rp__logo-icon mat-icon {
      color: rgb(var(--k-on-chrome-rgb));
      font-size: 20px !important;
      width: 20px !important; height: 20px !important;
    }

    .rp__back-link {
      display: flex;
      align-items: center;
      gap: 4px;
      font-family: var(--fb);
      font-size: 14px;
      font-weight: 500;
      color: rgba(var(--k-on-chrome-rgb), 0.5);
      text-decoration: none;
      transition: color 0.2s;
    }
    .rp__theme { margin-left: auto; margin-right: 8px; color: rgba(var(--k-on-chrome-rgb), 0.5); }
    .rp__back-link mat-icon { font-size: 16px !important; width: 16px !important; height: 16px !important; }
    .rp__back-link:hover { color: var(--brand); }

    /* ── Main ─────────────────────────────────────────────────────── */
    .rp__main {
      position: relative;
      z-index: 10;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px 20px 48px;
    }

    /* ── Card ─────────────────────────────────────────────────────── */
    .rp__card {
      width: 100%;
      max-width: 640px;
      background: rgba(var(--k-on-chrome-rgb), 0.03);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.08);
      border-radius: 28px;
      padding: 40px;
      backdrop-filter: blur(16px);
    }

    /* Card head */
    .rp__card-head { margin-bottom: 28px; }
    .rp__title {
      font-family: var(--fd);
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.04em;
      color: rgb(var(--k-on-chrome-rgb));
      margin: 0 0 6px;
    }
    .rp__sub {
      font-family: var(--fb);
      font-size: 14px;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
      margin: 0;
    }

    /* ── Rôle ─────────────────────────────────────────────────────── */
    .rp__role-section { margin-bottom: 24px; }
    .rp__role-label {
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 600;
      color: rgba(var(--k-on-chrome-rgb), 0.5);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin: 0 0 12px;
    }
    .rp__role-cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .rp__role-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      border: 1.5px solid rgba(var(--k-on-chrome-rgb), 0.10);
      border-radius: 16px;
      background: rgba(var(--k-on-chrome-rgb), 0.03);
      cursor: pointer;
      transition: all 0.2s ease;
      text-align: left;
    }
    .rp__role-card:hover {
      border-color: rgba(var(--k-primary-rgb), 0.35);
      background: rgba(var(--k-primary-rgb), 0.05);
    }
    .rp__role-card--active {
      border-color: var(--brand) !important;
      background: rgba(var(--k-primary-rgb), 0.10) !important;
      box-shadow: 0 0 0 1px rgba(var(--k-primary-rgb), 0.25);
    }

    .rp__role-icon {
      width: 40px; height: 40px;
      border-radius: 12px;
      background: rgba(var(--k-on-chrome-rgb), 0.07);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .rp__role-icon--prestataire { background: rgba(var(--k-primary-rgb), 0.15); }
    .rp__role-icon mat-icon { color: rgba(var(--k-on-chrome-rgb), 0.55); font-size: 20px !important; width: 20px !important; height: 20px !important; }
    .rp__role-card--active .rp__role-icon mat-icon { color: var(--brand); }

    .rp__role-text { flex: 1; min-width: 0; }
    .rp__role-name {
      display: block;
      font-family: var(--fb);
      font-size: 14px;
      font-weight: 600;
      color: rgba(var(--k-on-chrome-rgb), 0.75);
    }
    .rp__role-card--active .rp__role-name { color: rgb(var(--k-on-chrome-rgb)); }
    .rp__role-desc {
      display: block;
      font-family: var(--fb);
      font-size: 11px;
      color: rgba(var(--k-on-chrome-rgb), 0.35);
      margin-top: 2px;
    }

    .rp__role-check mat-icon {
      font-size: 18px !important;
      width: 18px !important; height: 18px !important;
      color: transparent;
      transition: color 0.2s;
    }
    .rp__role-card--active .rp__role-check mat-icon { color: var(--brand); }

    /* ── Form ─────────────────────────────────────────────────────── */
    .rp__form {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .rp__row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .rp__field { width: 100%; }
    .rp__field--full { width: 100%; }
    .rp__fi { color: rgba(var(--k-on-chrome-rgb), 0.35) !important; }

    /* Override Material pour fond sombre */
    :host ::ng-deep .rp__field .mdc-text-field {
      background: rgba(var(--k-on-chrome-rgb), 0.04) !important;
    }
    :host ::ng-deep .rp__field .mdc-notched-outline__leading,
    :host ::ng-deep .rp__field .mdc-notched-outline__notch,
    :host ::ng-deep .rp__field .mdc-notched-outline__trailing {
      border-color: rgba(var(--k-on-chrome-rgb), 0.12) !important;
    }
    :host ::ng-deep .rp__field .mdc-text-field--focused .mdc-notched-outline__leading,
    :host ::ng-deep .rp__field .mdc-text-field--focused .mdc-notched-outline__notch,
    :host ::ng-deep .rp__field .mdc-text-field--focused .mdc-notched-outline__trailing {
      border-color: var(--brand) !important;
    }
    :host ::ng-deep .rp__field input { color: rgb(var(--k-on-chrome-rgb)) !important; }
    :host ::ng-deep .rp__field .mat-mdc-floating-label { color: rgba(var(--k-on-chrome-rgb), 0.45) !important; }
    :host ::ng-deep .rp__field .mat-icon-button .mat-icon { color: rgba(var(--k-on-chrome-rgb), 0.45) !important; }

    /* Bouton */
    .rp__btn-submit {
      width: 100%;
      height: 54px !important;
      font-family: var(--fb) !important;
      font-size: 15px !important;
      font-weight: 700 !important;
      border-radius: 16px !important;
      margin-top: 12px;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600)) !important;
      color: var(--k-on-primary) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px;
      box-shadow: 0 6px 24px rgba(var(--k-primary-rgb), 0.40) !important;
      transition: all 0.25s cubic-bezier(0.4,0,0.2,1) !important;
    }
    .rp__btn-submit:hover:not([disabled]) {
      transform: translateY(-2px);
      box-shadow: 0 10px 32px rgba(var(--k-primary-rgb), 0.50) !important;
    }
    .rp__btn-submit[disabled] { opacity: 0.45; }
    .rp__btn-arrow {
      font-size: 18px !important;
      width: 18px !important; height: 18px !important;
    }

    /* Login hint */
    .rp__login-hint {
      margin: 20px 0 0;
      text-align: center;
      font-family: var(--fb);
      font-size: 14px;
      color: rgba(var(--k-on-chrome-rgb), 0.4);
    }
    .rp__login-link {
      color: var(--brand);
      font-weight: 700;
      text-decoration: none;
      margin-left: 4px;
    }
    .rp__login-link:hover { text-decoration: underline; }

    @media (max-width: 640px) {
      .rp__header { padding: 20px 20px; }
      .rp__card { padding: 28px 20px; border-radius: 20px; }
      .rp__row { grid-template-columns: 1fr; gap: 4px; }
      .rp__role-cards { grid-template-columns: 1fr 1fr; gap: 8px; }
      .rp__role-name { font-size: 13px; }
    }

    @media (max-width: 420px) {
      .rp__role-cards { grid-template-columns: 1fr; }
    }
  `],
})
export class RegisterComponent {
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
      role:            ['PRESTATAIRE', Validators.required],
      nom:             ['', [Validators.required, Validators.minLength(2)]],
      email:           ['', [Validators.required, Validators.email]],
      telephone:       [''],
      password:        ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    }, { validators: passwordMatchValidator });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading = true;

    const { confirmPassword, ...payload } = this.form.value;

    this.authUseCase.register(payload).subscribe({
      next: () => {
        const user = this.authRepository.getCurrentUser();
        if (user?.role === 'PRESTATAIRE') {
          this.router.navigate(['/prestataire']);
        } else {
          this.snackBar.open(
            "Compte créé ! Utilisez l'application mobile pour accéder à vos services.",
            'OK',
            { duration: 6000 }
          );
          this.router.navigate(['/auth/login']);
        }
      },
      error: (err) => {
        this.loading = false;
        const msg = err.status === 409
          ? 'Un compte existe déjà avec cet email'
          : 'Erreur lors de la création du compte';
        this.snackBar.open(msg, 'Fermer', { duration: 4000 });
      },
    });
  }
}
