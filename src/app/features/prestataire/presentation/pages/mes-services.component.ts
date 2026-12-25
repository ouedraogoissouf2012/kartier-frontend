import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../../../core/http/api.service';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';

const CATEGORIES = [
  { value: 'PLOMBERIE',         label: 'Plomberie',         emoji: '🔧' },
  { value: 'ELECTRICITE',       label: 'Électricité',        emoji: '⚡' },
  { value: 'JARDINAGE',         label: 'Jardinage',          emoji: '🌿' },
  { value: 'MENAGE',            label: 'Ménage',             emoji: '🧹' },
  { value: 'GARDIENNAGE',       label: 'Gardiennage',        emoji: '🔒' },
  { value: 'COURS_PARTICULIERS',label: 'Cours particuliers', emoji: '📚' },
  { value: 'DEMENAGEMENT',      label: 'Déménagement',       emoji: '📦' },
  { value: 'PEINTURE',          label: 'Peinture',           emoji: '🎨' },
  { value: 'INFORMATIQUE',      label: 'Informatique',       emoji: '💻' },
  { value: 'CUISINE',           label: 'Cuisine',            emoji: '🍳' },
  { value: 'BABY_SITTING',      label: 'Baby-sitting',       emoji: '👶' },
  { value: 'AUTRE',             label: 'Autre',              emoji: '⚙️' },
];

@Component({
  selector: 'app-mes-services',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatSnackBarModule,
  ],
  template: `
    <div class="ms">

      <!-- ── En-tête ──────────────────────────────────────────────── -->
      <div class="ms__header">
        <div>
          <h1 class="ms__title">Mes services</h1>
          <p class="ms__sub">{{ services.length }} service(s) publié(s)</p>
        </div>
        <button mat-flat-button class="ms__btn-add" (click)="showForm = !showForm">
          <mat-icon>{{ showForm ? 'close' : 'add' }}</mat-icon>
          {{ showForm ? 'Annuler' : 'Ajouter un service' }}
        </button>
      </div>

      <!-- ── Formulaire d'ajout ─────────────────────────────────────── -->
      <div *ngIf="showForm" class="ms__form-card k-animate">
        <div class="ms__form-head">
          <div class="ms__form-head-icon"><mat-icon>home_repair_service</mat-icon></div>
          <div>
            <h3 class="ms__form-title">Nouveau service</h3>
            <p class="ms__form-sub">Décrivez le service que vous proposez</p>
          </div>
        </div>

        <form [formGroup]="form" (ngSubmit)="createService()" class="ms__form">
          <div class="ms__form-row">
            <mat-form-field appearance="outline" class="ms__field">
              <mat-label>Catégorie</mat-label>
              <mat-select formControlName="categorie">
                <mat-option *ngFor="let c of categories" [value]="c.value">
                  {{ c.emoji }} {{ c.label }}
                </mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="ms__field">
              <mat-label>Tarif horaire (FCFA)</mat-label>
              <mat-icon matPrefix class="ms__fi">payments</mat-icon>
              <input matInput type="number" formControlName="tarif" placeholder="Laisser vide = à discuter" />
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline" class="ms__field ms__field--full">
            <mat-label>Titre du service</mat-label>
            <mat-icon matPrefix class="ms__fi">title</mat-icon>
            <input matInput formControlName="titre" placeholder="Ex: Réparation plomberie urgente" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="ms__field ms__field--full">
            <mat-label>Description (optionnel)</mat-label>
            <mat-icon matPrefix class="ms__fi">description</mat-icon>
            <textarea matInput formControlName="description" rows="3"
              placeholder="Décrivez votre expertise, votre zone d'intervention...">
            </textarea>
          </mat-form-field>

          <div class="ms__form-actions">
            <button mat-flat-button class="ms__btn-publish" type="submit" [disabled]="form.invalid || saving">
              <mat-spinner *ngIf="saving" diameter="18"></mat-spinner>
              <mat-icon *ngIf="!saving">publish</mat-icon>
              <span>{{ saving ? 'Publication...' : 'Publier le service' }}</span>
            </button>
          </div>
        </form>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="ms__loader">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <!-- Empty -->
      <div *ngIf="!loading && services.length === 0 && !showForm" class="ms__empty">
        <div class="ms__empty-icon">🔧</div>
        <p class="ms__empty-title">Aucun service publié</p>
        <p class="ms__empty-sub">Ajoutez votre premier service pour être visible des clients</p>
        <button mat-flat-button class="ms__btn-add ms__btn-add--center" (click)="showForm = true">
          <mat-icon>add</mat-icon> Ajouter un service
        </button>
      </div>

      <!-- Grille de services -->
      <div *ngIf="!loading && services.length > 0" class="ms__grid">
        <div *ngFor="let s of services" class="ms__card">
          <div class="ms__card-head">
            <div class="ms__card-emoji">{{ getCatEmoji(s.categorie) }}</div>
            <div class="ms__card-meta">
              <span class="ms__card-titre">{{ s.titre }}</span>
              <span class="ms__card-cat">{{ getCatLabel(s.categorie) }}</span>
            </div>
            <div class="ms__tarif-badge">
              {{ s.tarif ? (s.tarif | number) + ' F/h' : 'À discuter' }}
            </div>
          </div>
          <p *ngIf="s.description" class="ms__card-desc">{{ s.description }}</p>
        </div>
      </div>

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

    /* Header */
    .ms__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 28px;
    }
    .ms__title {
      font-family: var(--fd);
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    .ms__sub { font-family: var(--fb); font-size: 14px; color: var(--k-text-3); margin: 0; }

    .ms__btn-add {
      font-family: var(--fb) !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      height: 44px !important;
      border-radius: 12px !important;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600)) !important;
      color: var(--k-on-primary) !important;
      display: flex !important;
      align-items: center !important;
      gap: 6px;
      box-shadow: 0 4px 14px rgba(var(--k-primary-rgb), 0.28) !important;
    }
    .ms__btn-add mat-icon { font-size: 18px !important; width: 18px !important; height: 18px !important; }
    .ms__btn-add--center { margin: 16px auto 0; }

    /* Form card */
    .ms__form-card {
      background: var(--k-card);
      border-radius: 20px;
      padding: 28px;
      margin-bottom: 24px;
      border: 1px solid var(--k-card-border);
      box-shadow: 0 4px 16px rgba(var(--k-shadow-rgb), 0.06);
    }
    .ms__form-head {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      margin-bottom: 24px;
    }
    .ms__form-head-icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      background: rgba(var(--k-primary-rgb), 0.10);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .ms__form-head-icon mat-icon { color: var(--brand); font-size: 22px !important; width: 22px !important; height: 22px !important; }
    .ms__form-title {
      font-family: var(--fd);
      font-size: 17px;
      font-weight: 700;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    .ms__form-sub { font-family: var(--fb); font-size: 13px; color: var(--k-text-3); margin: 0; }

    .ms__form { display: flex; flex-direction: column; gap: 8px; }
    .ms__form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .ms__field { width: 100%; }
    .ms__field--full { width: 100%; }
    .ms__fi { color: var(--k-text-3) !important; }

    .ms__form-actions { display: flex; justify-content: flex-end; margin-top: 8px; }
    .ms__btn-publish {
      font-family: var(--fb) !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      height: 48px !important;
      border-radius: 14px !important;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600)) !important;
      color: var(--k-on-primary) !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px;
      padding: 0 28px !important;
      box-shadow: 0 4px 16px rgba(var(--k-primary-rgb), 0.28) !important;
    }
    .ms__btn-publish[disabled] { opacity: 0.5; }
    .ms__btn-publish mat-icon { font-size: 18px !important; width: 18px !important; height: 18px !important; }

    /* Loader / Empty */
    .ms__loader { display: flex; justify-content: center; padding: 64px; }
    .ms__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 80px 32px;
      text-align: center;
    }
    .ms__empty-icon {
      font-size: 52px;
      margin-bottom: 16px;
      display: block;
    }
    .ms__empty-title {
      font-family: var(--fd);
      font-size: 18px;
      font-weight: 700;
      color: var(--k-text-strong);
      margin: 0 0 8px;
    }
    .ms__empty-sub { font-family: var(--fb); font-size: 14px; color: var(--k-text-3); margin: 0; }

    /* Grid */
    .ms__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 16px;
    }
    .ms__card {
      background: var(--k-card);
      border-radius: 18px;
      border: 1px solid var(--k-card-border);
      padding: 20px;
      transition: box-shadow 0.2s, transform 0.2s;
    }
    .ms__card:hover { box-shadow: 0 8px 24px rgba(var(--k-shadow-rgb), 0.08); transform: translateY(-1px); }
    .ms__card-head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 10px;
    }
    .ms__card-emoji {
      width: 42px; height: 42px;
      border-radius: 12px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .ms__card-meta { flex: 1; min-width: 0; }
    .ms__card-titre {
      display: block;
      font-family: var(--fd);
      font-size: 14px;
      font-weight: 700;
      color: var(--k-text-strong);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ms__card-cat {
      display: block;
      font-family: var(--fb);
      font-size: 11px;
      color: var(--k-text-3);
      margin-top: 2px;
    }
    .ms__tarif-badge {
      font-family: var(--fb);
      font-size: 12px;
      font-weight: 700;
      color: var(--brand);
      background: rgba(var(--k-primary-rgb), 0.10);
      border: 1px solid rgba(var(--k-primary-rgb), 0.20);
      border-radius: 8px;
      padding: 4px 10px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ms__card-desc {
      font-family: var(--fb);
      font-size: 13px;
      color: var(--k-text-2);
      line-height: 1.5;
      margin: 0;
      padding-top: 10px;
      border-top: 1px solid var(--k-divider);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    @media (max-width: 640px) {
      :host { padding: 20px; }
      .ms__form-row { grid-template-columns: 1fr; }
      .ms__grid { grid-template-columns: 1fr; }
    }
  `],
})
export class MesServicesComponent implements OnInit {
  services: any[] = [];
  loading = false;
  saving = false;
  showForm = false;
  categories = CATEGORIES;
  form: FormGroup;
  private userId: string;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private authRepository: AuthRepository,
    private snackBar: MatSnackBar
  ) {
    this.userId = this.authRepository.getCurrentUser()?.id ?? '';
    this.form = this.fb.group({
      categorie:   ['', Validators.required],
      titre:       ['', Validators.required],
      description: [''],
      tarif:       [null],
    });
  }

  ngOnInit(): void { this.loadServices(); }

  loadServices(): void {
    this.loading = true;
    this.api.get<any>(`/users/${this.userId}/profile`).subscribe({
      next: (p) => { this.services = p.services ?? []; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  createService(): void {
    if (this.form.invalid) return;
    this.saving = true;
    const body = { ...this.form.value, tarif: this.form.value.tarif || null };
    this.api.post('/services', body).subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;
        this.form.reset();
        this.snackBar.open('Service publié avec succès', 'OK', { duration: 3000 });
        this.loadServices();
      },
      error: () => {
        this.saving = false;
        this.snackBar.open('Erreur lors de la création', 'OK', { duration: 3000 });
      },
    });
  }

  getCatLabel(value: string): string { return CATEGORIES.find(c => c.value === value)?.label ?? value; }
  getCatEmoji(value: string): string { return CATEGORIES.find(c => c.value === value)?.emoji ?? '⚙️'; }
}
