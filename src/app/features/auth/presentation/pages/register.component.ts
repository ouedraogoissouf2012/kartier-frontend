import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { AuthUseCase } from '../../domain/usecases/auth.usecase';
import { AuthRepository } from '../../data/repositories/auth.repository';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirm  = control.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatIconModule,
  ],
  template: `
    <div class="register-container">
      <div class="register-card">
        <h1>Kartier</h1>
        <p class="subtitle">Créer votre compte</p>

        <form [formGroup]="form" (ngSubmit)="onSubmit()">

          <!-- Choix du rôle -->
          <p class="role-label">Je suis :</p>
          <mat-button-toggle-group formControlName="role" class="role-toggle full-width">
            <mat-button-toggle value="CLIENT" class="toggle-half">
              <mat-icon>person</mat-icon>
              Client
            </mat-button-toggle>
            <mat-button-toggle value="PRESTATAIRE" class="toggle-half">
              <mat-icon>home_repair_service</mat-icon>
              Prestataire
            </mat-button-toggle>
          </mat-button-toggle-group>

          <div *ngIf="form.get('role')?.value === 'CLIENT'" class="info-banner">
            <mat-icon>info</mat-icon>
            En tant que client, utilisez l'application mobile pour rechercher des prestataires.
          </div>

          <div style="height: 16px"></div>

          <!-- Nom -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Nom complet</mat-label>
            <input matInput formControlName="nom" placeholder="Jean Dupont" />
            <mat-error *ngIf="form.get('nom')?.hasError('required')">Nom requis</mat-error>
            <mat-error *ngIf="form.get('nom')?.hasError('minlength')">Minimum 2 caractères</mat-error>
          </mat-form-field>

          <!-- Email -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" />
            <mat-error *ngIf="form.get('email')?.hasError('required')">Email requis</mat-error>
            <mat-error *ngIf="form.get('email')?.hasError('email')">Email invalide</mat-error>
          </mat-form-field>

          <!-- Téléphone -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Téléphone</mat-label>
            <input matInput formControlName="telephone" placeholder="+237 6XX XXX XXX" />
          </mat-form-field>

          <!-- Mot de passe -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Mot de passe</mat-label>
            <input matInput [type]="showPassword ? 'text' : 'password'" formControlName="password" />
            <button mat-icon-button matSuffix type="button" (click)="showPassword = !showPassword">
              <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="form.get('password')?.hasError('required')">Mot de passe requis</mat-error>
            <mat-error *ngIf="form.get('password')?.hasError('minlength')">Minimum 6 caractères</mat-error>
          </mat-form-field>

          <!-- Confirmation mot de passe -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Confirmer le mot de passe</mat-label>
            <input matInput [type]="showPassword ? 'text' : 'password'" formControlName="confirmPassword" />
            <mat-error *ngIf="form.hasError('passwordMismatch')">Les mots de passe ne correspondent pas</mat-error>
          </mat-form-field>

          <button
            mat-flat-button
            color="primary"
            type="submit"
            class="full-width submit-btn"
            [disabled]="loading || form.invalid"
          >
            <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
            <span *ngIf="!loading">Créer mon compte</span>
          </button>
        </form>

        <p class="login-link">
          Déjà un compte ?
          <a routerLink="/auth/login">Se connecter</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .register-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: #f5f5f5;
      padding: 24px;
    }
    .register-card {
      background: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.1);
      width: 100%;
      max-width: 480px;
    }
    h1 { color: #1E6B4A; margin: 0 0 4px; }
    .subtitle { color: #666; margin: 0 0 28px; }
    .full-width { width: 100%; }
    .submit-btn { height: 48px; margin-top: 8px; }
    .role-label { margin: 0 0 8px; font-size: 14px; color: #555; }
    .role-toggle { width: 100%; }
    .toggle-half { flex: 1; display: flex; align-items: center; gap: 6px; }
    .info-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #e3f2fd;
      color: #1565c0;
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 13px;
      margin-top: 12px;
    }
    .info-banner mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
    .login-link { text-align: center; margin-top: 20px; font-size: 14px; color: #666; }
    .login-link a { color: #1E6B4A; text-decoration: none; font-weight: 500; }
    .login-link a:hover { text-decoration: underline; }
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
            'Compte créé ! Utilisez l\'application mobile pour accéder à vos services.',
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
