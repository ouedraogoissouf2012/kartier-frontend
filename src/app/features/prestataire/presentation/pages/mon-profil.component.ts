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
    <div class="mp">

      <!-- Loading -->
      <div *ngIf="loading" class="mp__loader">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <ng-container *ngIf="!loading">

        <!-- ── Header profil ──────────────────────────────────────── -->
        <div class="mp__hero">
          <div class="mp__hero-inner">
            <div class="mp__avatar">{{ initial }}</div>
            <div class="mp__hero-info">
              <h1 class="mp__hero-name">{{ profile?.nom }}</h1>
              <p class="mp__hero-email">{{ profile?.email }}</p>
              <span class="mp__badge">Prestataire</span>
            </div>
          </div>

          <!-- Stats rapides -->
          <div class="mp__stats-row">
            <div class="mp__stat">
              <span class="mp__stat-val">{{ profile?.noteMoyenne ? (profile.noteMoyenne | number:'1.1-1') : '—' }}</span>
              <span class="mp__stat-lbl">Note moyenne</span>
              <div class="mp__stat-stars">
                <mat-icon *ngFor="let s of [1,2,3,4,5]" class="mp__star" [class.mp__star--filled]="s <= (profile?.noteMoyenne || 0)">star</mat-icon>
              </div>
            </div>
            <div class="mp__stat-div"></div>
            <div class="mp__stat">
              <span class="mp__stat-val">{{ profile?.nbEvaluations ?? 0 }}</span>
              <span class="mp__stat-lbl">Évaluations</span>
            </div>
            <div class="mp__stat-div"></div>
            <div class="mp__stat">
              <span class="mp__stat-val">{{ profile?.services?.length ?? 0 }}</span>
              <span class="mp__stat-lbl">Services publiés</span>
            </div>
            <div class="mp__stat-div" *ngIf="stats"></div>
            <div class="mp__stat mp__stat--accent" *ngIf="stats">
              <span class="mp__stat-val">{{ stats.tauxAcceptation }}%</span>
              <span class="mp__stat-lbl">Taux acceptation</span>
            </div>
          </div>
        </div>

        <!-- ── Formulaire édition ──────────────────────────────────── -->
        <div class="mp__section">
          <div class="mp__section-head">
            <div class="mp__section-icon"><mat-icon>edit_note</mat-icon></div>
            <div>
              <h2 class="mp__section-title">Informations personnelles</h2>
              <p class="mp__section-sub">Ces informations sont visibles sur votre profil public</p>
            </div>
          </div>

          <form [formGroup]="form" (ngSubmit)="save()" class="mp__form">
            <div class="mp__row">
              <mat-form-field appearance="outline" class="mp__field">
                <mat-label>Nom complet</mat-label>
                <mat-icon matPrefix class="mp__fi">person_outline</mat-icon>
                <input matInput formControlName="nom" />
              </mat-form-field>

              <mat-form-field appearance="outline" class="mp__field">
                <mat-label>Téléphone</mat-label>
                <mat-icon matPrefix class="mp__fi">phone_outlined</mat-icon>
                <input matInput formControlName="telephone" />
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline" class="mp__field mp__field--full">
              <mat-label>URL photo de profil</mat-label>
              <mat-icon matPrefix class="mp__fi">photo_camera</mat-icon>
              <input matInput formControlName="photoUrl" placeholder="https://..." />
            </mat-form-field>

            <div class="mp__form-actions">
              <button
                mat-flat-button
                class="mp__btn-save"
                type="submit"
                [disabled]="saving || form.pristine"
              >
                <mat-spinner *ngIf="saving" diameter="18"></mat-spinner>
                <mat-icon *ngIf="!saving">save</mat-icon>
                <span>{{ saving ? 'Enregistrement...' : 'Enregistrer les modifications' }}</span>
              </button>
            </div>
          </form>
        </div>

        <!-- ── KPIs avancés ────────────────────────────────────────── -->
        <div class="mp__section" *ngIf="stats">
          <div class="mp__section-head">
            <div class="mp__section-icon mp__section-icon--amber"><mat-icon>analytics</mat-icon></div>
            <div>
              <h2 class="mp__section-title">Statistiques d'activité</h2>
              <p class="mp__section-sub">Données basées sur vos échanges avec les clients</p>
            </div>
          </div>

          <div class="mp__kpis">
            <div class="mp__kpi">
              <div class="mp__kpi-icon mp__kpi-icon--blue"><mat-icon>inbox</mat-icon></div>
              <div class="mp__kpi-val">{{ stats.totalDemandes }}</div>
              <div class="mp__kpi-lbl">Demandes reçues</div>
            </div>
            <div class="mp__kpi">
              <div class="mp__kpi-icon mp__kpi-icon--green"><mat-icon>check_circle</mat-icon></div>
              <div class="mp__kpi-val">{{ stats.demandesTerminees }}</div>
              <div class="mp__kpi-lbl">Prestations réalisées</div>
            </div>
            <div class="mp__kpi">
              <div class="mp__kpi-icon mp__kpi-icon--brand"><mat-icon>percent</mat-icon></div>
              <div class="mp__kpi-val">{{ stats.tauxAcceptation }}%</div>
              <div class="mp__kpi-lbl">Taux d'acceptation</div>
            </div>
            <div class="mp__kpi">
              <div class="mp__kpi-icon mp__kpi-icon--amber"><mat-icon>payments</mat-icon></div>
              <div class="mp__kpi-val">{{ stats.revenus | number }} F</div>
              <div class="mp__kpi-lbl">Revenus estimés</div>
            </div>
          </div>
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
      --brand-dk: var(--k-primary-600);
      display: block;
      padding: 32px 40px;
      font-family: var(--fb);
    }

    .mp__loader { display: flex; justify-content: center; padding: 64px; }

    /* ── Hero ───────────────────────────────────────────────────── */
    .mp__hero {
      background: var(--k-chrome);
      border-radius: 24px;
      padding: 32px;
      margin-bottom: 24px;
    }
    .mp__hero-inner {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 28px;
    }
    .mp__avatar {
      width: 72px; height: 72px;
      border-radius: 20px;
      background: linear-gradient(135deg, var(--brand), var(--brand-dk));
      color: var(--k-on-primary);
      font-family: var(--fd);
      font-size: 28px;
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 8px 20px rgba(var(--k-primary-rgb), 0.35);
    }
    .mp__hero-name {
      font-family: var(--fd);
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: rgb(var(--k-on-chrome-rgb));
      margin: 0 0 4px;
    }
    .mp__hero-email {
      font-family: var(--fb);
      font-size: 13px;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
      margin: 0 0 8px;
    }
    .mp__badge {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--brand);
      background: rgba(var(--k-primary-rgb), 0.15);
      border: 1px solid rgba(var(--k-primary-rgb), 0.25);
      border-radius: 6px;
      padding: 3px 10px;
    }

    /* Stats row */
    .mp__stats-row {
      display: flex;
      align-items: center;
      gap: 0;
      background: rgba(var(--k-on-chrome-rgb), 0.04);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.07);
      border-radius: 16px;
      padding: 16px 0;
    }
    .mp__stat {
      flex: 1;
      text-align: center;
      padding: 0 16px;
    }
    .mp__stat-div {
      width: 1px;
      height: 40px;
      background: rgba(var(--k-on-chrome-rgb), 0.08);
    }
    .mp__stat-val {
      display: block;
      font-family: var(--fd);
      font-size: 26px;
      font-weight: 700;
      color: rgb(var(--k-on-chrome-rgb));
      letter-spacing: -0.03em;
      line-height: 1;
    }
    .mp__stat--accent .mp__stat-val { color: var(--brand); }
    .mp__stat-lbl {
      display: block;
      font-family: var(--fb);
      font-size: 11px;
      color: rgba(var(--k-on-chrome-rgb), 0.4);
      margin-top: 4px;
    }
    .mp__stat-stars { display: flex; justify-content: center; gap: 2px; margin-top: 4px; }
    .mp__star {
      font-size: 14px !important;
      width: 14px !important; height: 14px !important;
      color: rgba(var(--k-on-chrome-rgb), 0.15);
    }
    .mp__star--filled { color: var(--k-star) !important; }

    /* ── Sections ────────────────────────────────────────────────── */
    .mp__section {
      background: var(--k-card);
      border-radius: 20px;
      padding: 28px;
      margin-bottom: 20px;
      border: 1px solid var(--k-card-border);
    }
    .mp__section-head {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      margin-bottom: 24px;
    }
    .mp__section-icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      background: rgba(var(--k-primary-rgb), 0.10);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .mp__section-icon mat-icon { color: var(--brand); font-size: 22px !important; width: 22px !important; height: 22px !important; }
    .mp__section-icon--amber { background: rgba(var(--k-amber-rgb), 0.12); }
    .mp__section-icon--amber mat-icon { color: var(--k-amber-strong); }

    .mp__section-title {
      font-family: var(--fd);
      font-size: 17px;
      font-weight: 700;
      color: var(--k-text-strong);
      margin: 0 0 4px;
      letter-spacing: -0.02em;
    }
    .mp__section-sub {
      font-family: var(--fb);
      font-size: 13px;
      color: var(--k-text-3);
      margin: 0;
    }

    /* Form */
    .mp__form { display: flex; flex-direction: column; gap: 8px; }
    .mp__row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .mp__field { width: 100%; }
    .mp__field--full { width: 100%; }
    .mp__fi { color: var(--k-text-3) !important; }

    .mp__form-actions { display: flex; margin-top: 8px; }
    .mp__btn-save {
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
      box-shadow: 0 4px 16px rgba(var(--k-primary-rgb), 0.30) !important;
      transition: all 0.2s ease !important;
    }
    .mp__btn-save:hover:not([disabled]) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(var(--k-primary-rgb), 0.40) !important; }
    .mp__btn-save[disabled] { opacity: 0.5; }
    .mp__btn-save mat-icon { font-size: 18px !important; width: 18px !important; height: 18px !important; }

    /* KPIs */
    .mp__kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }
    .mp__kpi {
      background: var(--k-fill-2);
      border-radius: 16px;
      padding: 20px;
      border: 1px solid var(--k-card-border);
      text-align: center;
    }
    .mp__kpi-icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 12px;
    }
    .mp__kpi-icon mat-icon { font-size: 22px !important; width: 22px !important; height: 22px !important; }
    .mp__kpi-icon--brand { background: rgba(var(--k-primary-rgb), 0.10); }
    .mp__kpi-icon--brand mat-icon { color: var(--brand); }
    .mp__kpi-icon--amber { background: rgba(var(--k-amber-rgb), 0.12); }
    .mp__kpi-icon--amber mat-icon { color: var(--k-amber-strong); }
    .mp__kpi-icon--blue { background: rgba(var(--k-info-rgb), 0.10); }
    .mp__kpi-icon--blue mat-icon { color: var(--k-info); }
    .mp__kpi-icon--green { background: rgba(var(--k-success-rgb), 0.10); }
    .mp__kpi-icon--green mat-icon { color: var(--k-success); }

    .mp__kpi-val {
      font-family: var(--fd);
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      line-height: 1;
    }
    .mp__kpi-lbl {
      font-family: var(--fb);
      font-size: 11px;
      color: var(--k-text-3);
      margin-top: 4px;
    }

    @media (max-width: 1024px) {
      :host { padding: 24px; }
      .mp__kpis { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 640px) {
      .mp__row { grid-template-columns: 1fr; }
      .mp__stats-row { flex-wrap: wrap; padding: 12px; }
    }
  `],
})
export class MonProfilComponent implements OnInit {
  form: FormGroup;
  loading = false;
  saving = false;
  profile: any = null;
  stats: any = null;
  initial = '?';

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private authRepository: AuthRepository,
    private snackBar: MatSnackBar
  ) {
    this.form = this.fb.group({ nom: [''], telephone: [''], photoUrl: [''] });
  }

  ngOnInit(): void {
    this.loading = true;
    this.api.get<any>('/users/me').subscribe({
      next: (p) => {
        this.profile = p;
        this.initial = p.nom?.[0]?.toUpperCase() ?? '?';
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
        this.form.markAsPristine();
        this.snackBar.open('Profil mis à jour', 'OK', { duration: 3000 });
      },
      error: () => {
        this.saving = false;
        this.snackBar.open('Erreur lors de la mise à jour', 'OK', { duration: 3000 });
      },
    });
  }
}
