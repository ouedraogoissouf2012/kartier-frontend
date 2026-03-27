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
    <div class="auth-layout">

      <!-- Panneau gauche : branding -->
      <div class="auth-brand">
        <div class="brand-content">
          <div class="brand-logo">
            <mat-icon>location_city</mat-icon>
          </div>
          <h1 class="brand-name">Kartier</h1>
          <p class="brand-tagline">La marketplace de services<br>de votre quartier</p>

          <div class="brand-features">
            <div class="feature-item">
              <mat-icon>search</mat-icon>
              <span>Trouvez des prestataires locaux</span>
            </div>
            <div class="feature-item">
              <mat-icon>verified</mat-icon>
              <span>Prestataires vérifiés et notés</span>
            </div>
            <div class="feature-item">
              <mat-icon>chat_bubble</mat-icon>
              <span>Communication directe</span>
            </div>
          </div>
        </div>
        <div class="brand-decoration">
          <div class="circle c1"></div>
          <div class="circle c2"></div>
          <div class="circle c3"></div>
        </div>
      </div>

      <!-- Panneau droit : formulaire -->
      <div class="auth-form-panel">
        <div class="auth-form-card k-animate">
          <div class="form-header">
            <h2>Bon retour !</h2>
            <p>Connectez-vous à votre espace Kartier</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-body">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Adresse email</mat-label>
              <mat-icon matPrefix>mail_outline</mat-icon>
              <input matInput type="email" formControlName="email" placeholder="vous@exemple.com" />
              <mat-error *ngIf="form.get('email')?.hasError('required')">Email requis</mat-error>
              <mat-error *ngIf="form.get('email')?.hasError('email')">Email invalide</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Mot de passe</mat-label>
              <mat-icon matPrefix>lock_outline</mat-icon>
              <input matInput [type]="showPassword ? 'text' : 'password'" formControlName="password" />
              <button mat-icon-button matSuffix type="button" (click)="showPassword = !showPassword">
                <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error *ngIf="form.get('password')?.hasError('required')">Mot de passe requis</mat-error>
            </mat-form-field>

            <button
              mat-flat-button class="k-btn-primary submit-btn full-width"
              type="submit" [disabled]="loading || form.invalid"
            >
              <mat-spinner *ngIf="loading" diameter="20" style="display:inline-block"></mat-spinner>
              <span *ngIf="!loading">Se connecter</span>
            </button>
          </form>

          <div class="form-footer">
            <p>Pas encore de compte ? <a routerLink="/auth/register" class="link">Créer un compte</a></p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-layout {
      display: flex;
      min-height: 100vh;
    }

    /* ── Panneau gauche ─────────────────────────── */
    .auth-brand {
      flex: 1;
      background: linear-gradient(150deg, var(--k-primary-700) 0%, var(--k-primary-600) 50%, var(--k-primary-500) 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px;
      position: relative;
      overflow: hidden;
    }
    .brand-content { position: relative; z-index: 2; color: white; max-width: 380px; }
    .brand-logo {
      width: 72px; height: 72px; border-radius: 22px;
      background: rgba(255,255,255,0.2);
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 24px;
      backdrop-filter: blur(8px);
    }
    .brand-logo mat-icon { font-size: 36px !important; width: 36px !important; height: 36px !important; color: white; }
    .brand-name {
      font-size: 48px; font-weight: 800;
      letter-spacing: -0.03em; margin: 0 0 12px; line-height: 1;
    }
    .brand-tagline {
      font-size: 18px; opacity: 0.9; line-height: 1.5;
      margin: 0 0 48px; font-weight: 300;
    }
    .brand-features { display: flex; flex-direction: column; gap: 20px; }
    .feature-item {
      display: flex; align-items: center; gap: 16px;
      font-size: 15px; font-weight: 500; opacity: 0.95;
    }
    .feature-item mat-icon {
      width: 40px !important; height: 40px !important;
      font-size: 20px !important; flex-shrink: 0;
      background: rgba(255,255,255,0.15);
      border-radius: 10px; display: flex; align-items: center; justify-content: center;
      padding: 10px;
    }

    /* Cercles décoratifs */
    .brand-decoration { position: absolute; inset: 0; z-index: 1; }
    .circle {
      position: absolute; border-radius: 50%;
      background: rgba(255,255,255,0.06);
    }
    .c1 { width: 400px; height: 400px; right: -150px; top: -100px; }
    .c2 { width: 280px; height: 280px; right: -60px; bottom: 60px; }
    .c3 { width: 160px; height: 160px; left: 40px; bottom: -40px; }

    /* ── Panneau droit ──────────────────────────── */
    .auth-form-panel {
      width: 520px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--k-bg);
      padding: 48px 40px;
    }
    .auth-form-card {
      width: 100%;
      max-width: 420px;
      background: white;
      border-radius: 24px;
      padding: 40px;
      box-shadow: 0 12px 40px rgba(15,23,42,0.1);
      border: 1px solid rgba(0,0,0,0.04);
    }
    .form-header { margin-bottom: 32px; }
    .form-header h2 {
      font-size: 26px; font-weight: 700;
      letter-spacing: -0.02em; margin: 0 0 6px; color: #0f172a;
    }
    .form-header p { margin: 0; color: #64748b; font-size: 14px; }

    .form-body { display: flex; flex-direction: column; gap: 16px; }
    .full-width { width: 100%; }
    .submit-btn { width: 100%; height: 50px !important; font-size: 15px !important; margin-top: 4px; }

    .form-footer {
      margin-top: 24px; text-align: center;
      font-size: 14px; color: #64748b;
    }
    .form-footer p { margin: 0; }
    .link { color: var(--k-primary-600); font-weight: 600; text-decoration: none; }
    .link:hover { text-decoration: underline; }

    @media (max-width: 900px) {
      .auth-brand { display: none; }
      .auth-form-panel { width: 100%; }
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
        if (user?.role === 'ADMIN')        this.router.navigate(['/dashboard']);
        else if (user?.role === 'PRESTATAIRE') this.router.navigate(['/prestataire']);
        else                                this.router.navigate(['/client']);
      },
      error: (err) => {
        this.loading = false;
        const msg = err.status === 401 ? 'Email ou mot de passe incorrect' : 'Une erreur est survenue';
        this.snackBar.open(msg, 'Fermer', { duration: 4000 });
      },
    });
  }
}
