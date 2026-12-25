import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../../../core/http/api.service';

interface Demande {
  id: string;
  clientNom: string;
  categorie: string;
  titre: string;
  description?: string;
  adresse?: string;
  statut: 'OUVERTE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';
  createdAt: string;
}

@Component({
  selector: 'app-demandes-recues',
  standalone: true,
  imports: [
    CommonModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatSnackBarModule,
  ],
  template: `
    <div class="dr">

      <!-- ── En-tête ──────────────────────────────────────────────── -->
      <div class="dr__header">
        <div>
          <h1 class="dr__title">Demandes reçues</h1>
          <p class="dr__sub">Gérez les demandes de vos clients</p>
        </div>
        <div class="dr__count-pills">
          <span class="dr__pill dr__pill--blue">
            <mat-icon>inbox</mat-icon>
            {{ countByStatut('OUVERTE') }} ouvertes
          </span>
          <span class="dr__pill dr__pill--brand">
            <mat-icon>build</mat-icon>
            {{ countByStatut('EN_COURS') }} en cours
          </span>
        </div>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="dr__loader">
        <mat-spinner diameter="40" color="primary"></mat-spinner>
      </div>

      <!-- Empty -->
      <div *ngIf="!loading && demandes.length === 0" class="dr__empty">
        <div class="dr__empty-icon"><mat-icon>inbox</mat-icon></div>
        <p class="dr__empty-title">Aucune demande reçue</p>
        <p class="dr__empty-sub">Vos futures demandes clients apparaîtront ici</p>
      </div>

      <!-- Liste -->
      <div *ngIf="!loading && demandes.length > 0" class="dr__grid">
        <div *ngFor="let d of demandes" class="dr__card" [class]="'dr__card--' + d.statut.toLowerCase()">

          <!-- Card header -->
          <div class="dr__card-head">
            <div class="dr__cat-icon">{{ getCatEmoji(d.categorie) }}</div>
            <div class="dr__card-meta">
              <span class="dr__card-titre">{{ d.titre }}</span>
              <span class="dr__card-sub">{{ d.categorie }} · {{ d.clientNom }}</span>
            </div>
            <span class="dr__statut" [class]="'dr__statut--' + d.statut.toLowerCase()">
              {{ getStatutLabel(d.statut) }}
            </span>
          </div>

          <!-- Body -->
          <div class="dr__card-body" *ngIf="d.description || d.adresse">
            <p *ngIf="d.description" class="dr__desc">{{ d.description }}</p>
            <p *ngIf="d.adresse" class="dr__addr">
              <mat-icon>place</mat-icon>{{ d.adresse }}
            </p>
          </div>

          <!-- Footer -->
          <div class="dr__card-foot">
            <span class="dr__date">
              <mat-icon>schedule</mat-icon>
              {{ d.createdAt | date:'dd MMM yyyy · HH:mm' }}
            </span>
            <div class="dr__actions">
              <ng-container *ngIf="d.statut === 'OUVERTE'">
                <button mat-stroked-button class="dr__btn dr__btn--refuse" (click)="updateStatut(d, 'ANNULEE')">
                  <mat-icon>close</mat-icon> Refuser
                </button>
                <button mat-flat-button class="dr__btn dr__btn--accept" (click)="updateStatut(d, 'EN_COURS')">
                  <mat-icon>check</mat-icon> Accepter
                </button>
              </ng-container>
              <ng-container *ngIf="d.statut === 'EN_COURS'">
                <button mat-flat-button class="dr__btn dr__btn--done" (click)="updateStatut(d, 'TERMINEE')">
                  <mat-icon>done_all</mat-icon> Marquer terminée
                </button>
              </ng-container>
            </div>
          </div>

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
      display: block;
      padding: 32px 40px;
      font-family: var(--fb);
    }

    /* ── Header ────────────────────────────────────────────────── */
    .dr__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 32px;
    }
    .dr__title {
      font-family: var(--fd);
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    .dr__sub { font-family: var(--fb); font-size: 14px; color: var(--k-text-3); margin: 0; }
    .dr__count-pills { display: flex; gap: 10px; flex-wrap: wrap; }
    .dr__pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 20px;
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 600;
    }
    .dr__pill mat-icon { font-size: 15px !important; width: 15px !important; height: 15px !important; }
    .dr__pill--blue { background: var(--k-info-bg); color: var(--k-info-text); }
    .dr__pill--brand { background: var(--k-primary-50); color: var(--brand); }

    /* Loader / Empty */
    .dr__loader { display: flex; justify-content: center; padding: 64px; }
    .dr__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 80px 32px;
      text-align: center;
    }
    .dr__empty-icon {
      width: 80px; height: 80px;
      border-radius: 24px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 20px;
    }
    .dr__empty-icon mat-icon { font-size: 36px !important; width: 36px !important; height: 36px !important; color: var(--k-text-3); }
    .dr__empty-title {
      font-family: var(--fd);
      font-size: 18px;
      font-weight: 700;
      color: var(--k-text-strong);
      margin: 0 0 8px;
    }
    .dr__empty-sub { font-family: var(--fb); font-size: 14px; color: var(--k-text-3); margin: 0; }

    /* ── Cards grid ─────────────────────────────────────────────── */
    .dr__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
      gap: 16px;
    }

    .dr__card {
      background: var(--k-card);
      border-radius: 20px;
      border: 1px solid var(--k-card-border);
      overflow: hidden;
      transition: box-shadow 0.2s ease, transform 0.2s ease;
    }
    .dr__card:hover { box-shadow: 0 8px 24px rgba(var(--k-shadow-rgb), 0.08); transform: translateY(-1px); }
    .dr__card--ouverte { border-left: 3px solid var(--k-info); }
    .dr__card--en_cours { border-left: 3px solid var(--brand); }
    .dr__card--terminee { border-left: 3px solid var(--k-success); }
    .dr__card--annulee  { border-left: 3px solid var(--k-neutral); opacity: 0.7; }

    /* Card head */
    .dr__card-head {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
    }
    .dr__cat-icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      font-size: 22px;
      flex-shrink: 0;
    }
    .dr__card-meta { flex: 1; min-width: 0; }
    .dr__card-titre {
      display: block;
      font-family: var(--fd);
      font-size: 15px;
      font-weight: 700;
      color: var(--k-text-strong);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: -0.01em;
    }
    .dr__card-sub {
      display: block;
      font-family: var(--fb);
      font-size: 12px;
      color: var(--k-text-3);
      margin-top: 2px;
    }

    /* Statuts */
    .dr__statut {
      font-family: var(--fb);
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .dr__statut--ouverte  { background: var(--k-info-bg); color: var(--k-info-text); }
    .dr__statut--en_cours { background: var(--k-primary-50); color: var(--brand); }
    .dr__statut--terminee { background: var(--k-success-bg); color: var(--k-success); }
    .dr__statut--annulee  { background: var(--k-neutral-bg); color: var(--k-neutral); }

    /* Body */
    .dr__card-body { padding: 0 20px 12px; border-top: 1px solid var(--k-divider); margin-top: 0; }
    .dr__desc {
      font-family: var(--fb);
      font-size: 13px;
      color: var(--k-text-2);
      margin: 12px 0 6px;
      line-height: 1.5;
    }
    .dr__addr {
      display: flex;
      align-items: center;
      gap: 4px;
      font-family: var(--fb);
      font-size: 12px;
      color: var(--k-text-3);
      margin: 4px 0 0;
    }
    .dr__addr mat-icon { font-size: 14px !important; width: 14px !important; height: 14px !important; }

    /* Footer */
    .dr__card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 20px;
      border-top: 1px solid var(--k-divider);
      gap: 12px;
    }
    .dr__date {
      display: flex;
      align-items: center;
      gap: 4px;
      font-family: var(--fb);
      font-size: 11px;
      color: var(--k-text-3);
    }
    .dr__date mat-icon { font-size: 13px !important; width: 13px !important; height: 13px !important; }

    .dr__actions { display: flex; gap: 8px; }
    .dr__btn {
      font-family: var(--fb) !important;
      font-size: 12px !important;
      font-weight: 600 !important;
      border-radius: 10px !important;
      height: 36px !important;
      line-height: 36px !important;
      padding: 0 14px !important;
      display: flex !important;
      align-items: center !important;
      gap: 6px;
    }
    .dr__btn mat-icon { font-size: 15px !important; width: 15px !important; height: 15px !important; }
    .dr__btn--accept {
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600)) !important;
      color: var(--k-on-primary) !important;
      box-shadow: 0 2px 8px rgba(var(--k-primary-rgb), 0.30) !important;
    }
    .dr__btn--refuse {
      color: var(--k-danger) !important;
      border-color: var(--k-danger-border) !important;
    }
    .dr__btn--done {
      background: linear-gradient(135deg, var(--k-success), var(--k-success-dk)) !important;
      color: var(--k-on-success) !important;
      box-shadow: 0 2px 8px rgba(var(--k-success-rgb), 0.25) !important;
    }

    @media (max-width: 640px) {
      :host { padding: 20px; }
      .dr__grid { grid-template-columns: 1fr; }
      .dr__card-foot { flex-direction: column; align-items: flex-start; }
    }
  `],
})
export class DemandesRecuesComponent implements OnInit {
  demandes: Demande[] = [];
  loading = false;

  private readonly catEmojis: Record<string, string> = {
    PLOMBERIE: '🔧', ELECTRICITE: '⚡', JARDINAGE: '🌿',
    MENAGE: '🧹', GARDIENNAGE: '🔒', COURS_PARTICULIERS: '📚',
    DEMENAGEMENT: '📦', PEINTURE: '🎨', INFORMATIQUE: '💻',
    CUISINE: '🍳', BABY_SITTING: '👶', AUTRE: '⚙️',
  };

  constructor(private api: ApiService, private snackBar: MatSnackBar) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.api.get<Demande[]>('/demandes/recues').subscribe({
      next: (data) => { this.demandes = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  updateStatut(d: Demande, statut: string): void {
    this.api.put(`/demandes/${d.id}/statut`, { statut }).subscribe({
      next: () => {
        d.statut = statut as Demande['statut'];
        const msg = statut === 'EN_COURS' ? 'Demande acceptée'
                  : statut === 'TERMINEE'  ? 'Prestation marquée terminée'
                  : 'Demande refusée';
        this.snackBar.open(msg, 'OK', { duration: 3000 });
      },
      error: () => this.snackBar.open('Erreur', 'OK', { duration: 3000 }),
    });
  }

  countByStatut(statut: string): number {
    return this.demandes.filter(d => d.statut === statut).length;
  }

  getStatutLabel(statut: string): string {
    return ({ OUVERTE: 'Ouverte', EN_COURS: 'En cours', TERMINEE: 'Terminée', ANNULEE: 'Annulée' } as Record<string, string>)[statut] ?? statut;
  }

  getCatEmoji(cat: string): string {
    return this.catEmojis[cat] ?? '⚙️';
  }
}
