import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../../../../core/http/api.service';

interface Demande {
  id: string;
  prestataireNom: string;
  categorie: string;
  titre: string;
  description?: string;
  adresse?: string;
  statut: 'OUVERTE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';
  createdAt: string;
}

const STATUT: Record<string, { label: string; cls: string; icon: string }> = {
  OUVERTE:  { label: 'En attente',  cls: 'blue',   icon: 'hourglass_empty' },
  EN_COURS: { label: 'Acceptée',    cls: 'brand',  icon: 'build'           },
  TERMINEE: { label: 'Terminée',    cls: 'green',  icon: 'check_circle'    },
  ANNULEE:  { label: 'Refusée',     cls: 'grey',   icon: 'cancel'          },
};

const CATS: Record<string, { label: string; emoji: string }> = {
  PLOMBERIE:         { label: 'Plomberie',         emoji: '🔧' },
  ELECTRICITE:       { label: 'Électricité',        emoji: '⚡' },
  JARDINAGE:         { label: 'Jardinage',          emoji: '🌿' },
  MENAGE:            { label: 'Ménage',             emoji: '🧹' },
  GARDIENNAGE:       { label: 'Gardiennage',        emoji: '🔒' },
  COURS_PARTICULIERS:{ label: 'Cours particuliers', emoji: '📚' },
  DEMENAGEMENT:      { label: 'Déménagement',       emoji: '📦' },
  PEINTURE:          { label: 'Peinture',           emoji: '🎨' },
  INFORMATIQUE:      { label: 'Informatique',       emoji: '💻' },
  CUISINE:           { label: 'Cuisine',            emoji: '🍳' },
  BABY_SITTING:      { label: 'Baby-sitting',       emoji: '👶' },
  AUTRE:             { label: 'Autre',              emoji: '⚙️' },
};

@Component({
  selector: 'app-mes-demandes-client',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="md">

      <!-- ── En-tête ──────────────────────────────────────────────── -->
      <div class="md__header">
        <div>
          <h1 class="md__title">Mes demandes</h1>
          <p class="md__sub">Suivez l'état de vos demandes de service</p>
        </div>
        <a routerLink="/client/recherche" mat-flat-button class="md__btn-new">
          <mat-icon>add</mat-icon>
          Nouvelle demande
        </a>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="md__loader">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <!-- Empty -->
      <div *ngIf="!loading && demandes.length === 0" class="md__empty">
        <div class="md__empty-icon"><mat-icon>inbox</mat-icon></div>
        <p class="md__empty-title">Aucune demande pour l'instant</p>
        <p class="md__empty-sub">Explorez les services et contactez un prestataire</p>
        <a routerLink="/client/recherche" mat-flat-button class="md__btn-explore">
          <mat-icon>search</mat-icon> Explorer les services
        </a>
      </div>

      <!-- Grille -->
      <div *ngIf="!loading && demandes.length > 0" class="md__grid">
        <div *ngFor="let d of demandes" class="md__card" [class]="'md__card--' + d.statut.toLowerCase()">

          <div class="md__card-head">
            <div class="md__cat-icon">{{ getCatEmoji(d.categorie) }}</div>
            <div class="md__card-meta">
              <span class="md__card-titre">{{ d.titre }}</span>
              <span class="md__card-sub">{{ getCatLabel(d.categorie) }} · {{ d.prestataireNom }}</span>
            </div>
            <span class="md__statut" [class]="'md__statut--' + getStatut(d.statut).cls">
              <mat-icon>{{ getStatut(d.statut).icon }}</mat-icon>
              {{ getStatut(d.statut).label }}
            </span>
          </div>

          <div class="md__card-body" *ngIf="d.description || d.adresse">
            <p *ngIf="d.description" class="md__desc">{{ d.description }}</p>
            <p *ngIf="d.adresse" class="md__addr">
              <mat-icon>place</mat-icon>{{ d.adresse }}
            </p>
          </div>

          <div class="md__card-foot">
            <span class="md__date">
              <mat-icon>schedule</mat-icon>
              {{ d.createdAt | date:'dd MMM yyyy · HH:mm' }}
            </span>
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
    .md__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 32px;
    }
    .md__title {
      font-family: var(--fd);
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    .md__sub { font-family: var(--fb); font-size: 14px; color: var(--k-text-3); margin: 0; }

    .md__btn-new {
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
      box-shadow: 0 4px 14px rgba(var(--k-primary-rgb), 0.30) !important;
      text-decoration: none;
    }
    .md__btn-new mat-icon { font-size: 18px !important; width: 18px !important; height: 18px !important; }

    /* Loader / Empty */
    .md__loader { display: flex; justify-content: center; padding: 64px; }
    .md__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 80px 32px;
      text-align: center;
    }
    .md__empty-icon {
      width: 80px; height: 80px;
      border-radius: 24px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 20px;
    }
    .md__empty-icon mat-icon { font-size: 36px !important; width: 36px !important; height: 36px !important; color: var(--k-text-3); }
    .md__empty-title { font-family: var(--fd); font-size: 18px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 8px; }
    .md__empty-sub { font-family: var(--fb); font-size: 14px; color: var(--k-text-3); margin: 0 0 20px; }

    .md__btn-explore {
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
      text-decoration: none;
    }
    .md__btn-explore mat-icon { font-size: 18px !important; width: 18px !important; height: 18px !important; }

    /* ── Grid ──────────────────────────────────────────────────── */
    .md__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
      gap: 16px;
    }

    .md__card {
      background: var(--k-card);
      border-radius: 20px;
      border: 1px solid var(--k-card-border);
      overflow: hidden;
      transition: box-shadow 0.2s ease, transform 0.2s ease;
    }
    .md__card:hover { box-shadow: 0 8px 24px rgba(var(--k-shadow-rgb), 0.08); transform: translateY(-1px); }
    .md__card--ouverte  { border-left: 3px solid var(--k-info); }
    .md__card--en_cours { border-left: 3px solid var(--k-primary-500); }
    .md__card--terminee { border-left: 3px solid var(--k-success); }
    .md__card--annulee  { border-left: 3px solid var(--k-neutral); opacity: 0.7; }

    /* Card head */
    .md__card-head {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
    }
    .md__cat-icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      font-size: 22px;
      flex-shrink: 0;
    }
    .md__card-meta { flex: 1; min-width: 0; }
    .md__card-titre {
      display: block;
      font-family: var(--fd);
      font-size: 15px;
      font-weight: 700;
      color: var(--k-text-strong);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .md__card-sub {
      display: block;
      font-family: var(--fb);
      font-size: 12px;
      color: var(--k-text-3);
      margin-top: 2px;
    }

    .md__statut {
      display: flex;
      align-items: center;
      gap: 4px;
      font-family: var(--fb);
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .md__statut mat-icon { font-size: 12px !important; width: 12px !important; height: 12px !important; }
    .md__statut--blue  { background: var(--k-info-bg); color: var(--k-info-text); }
    .md__statut--brand { background: var(--k-primary-50); color: var(--brand); }
    .md__statut--green { background: var(--k-success-bg); color: var(--k-success); }
    .md__statut--grey  { background: var(--k-neutral-bg); color: var(--k-neutral); }

    /* Body / Footer */
    .md__card-body { padding: 0 20px 12px; border-top: 1px solid var(--k-divider); }
    .md__desc { font-family: var(--fb); font-size: 13px; color: var(--k-text-2); margin: 12px 0 6px; line-height: 1.5; }
    .md__addr {
      display: flex; align-items: center; gap: 4px;
      font-family: var(--fb); font-size: 12px; color: var(--k-text-3); margin: 4px 0 0;
    }
    .md__addr mat-icon { font-size: 14px !important; width: 14px !important; height: 14px !important; }

    .md__card-foot { padding: 12px 20px; border-top: 1px solid var(--k-divider); }
    .md__date {
      display: flex; align-items: center; gap: 4px;
      font-family: var(--fb); font-size: 11px; color: var(--k-text-3);
    }
    .md__date mat-icon { font-size: 13px !important; width: 13px !important; height: 13px !important; }

    @media (max-width: 640px) {
      :host { padding: 20px; }
      .md__grid { grid-template-columns: 1fr; }
    }
  `],
})
export class MesDemandesClientComponent implements OnInit {
  demandes: Demande[] = [];
  loading = false;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loading = true;
    this.api.get<Demande[]>('/demandes/mes-demandes').subscribe({
      next: (data) => { this.demandes = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  getStatut(statut: string) {
    return STATUT[statut] ?? { label: statut, cls: 'grey', icon: 'help' };
  }

  getCatLabel(cat: string): string { return CATS[cat]?.label ?? cat; }
  getCatEmoji(cat: string): string { return CATS[cat]?.emoji ?? '⚙️'; }
}
