import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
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

const STATUT_CONFIG: Record<string, { label: string; color: string }> = {
  OUVERTE:  { label: 'En attente', color: 'statut-ouverte' },
  EN_COURS: { label: 'Acceptée',   color: 'statut-en_cours' },
  TERMINEE: { label: 'Terminée',   color: 'statut-terminee' },
  ANNULEE:  { label: 'Refusée',    color: 'statut-annulee' },
};

const CATEGORIES: Record<string, string> = {
  PLOMBERIE: 'Plomberie', ELECTRICITE: 'Électricité', JARDINAGE: 'Jardinage',
  MENAGE: 'Ménage', GARDIENNAGE: 'Gardiennage', COURS_PARTICULIERS: 'Cours particuliers',
  DEMENAGEMENT: 'Déménagement', PEINTURE: 'Peinture', INFORMATIQUE: 'Informatique',
  CUISINE: 'Cuisine', BABY_SITTING: 'Baby-sitting', AUTRE: 'Autre',
};

@Component({
  selector: 'app-mes-demandes-client',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatChipsModule, MatProgressSpinnerModule],
  template: `
    <div class="page-header">
      <h2>Mes demandes</h2>
      <span class="count">{{ demandes.length }} demande(s)</span>
    </div>

    <div *ngIf="loading" class="center"><mat-spinner diameter="48"></mat-spinner></div>

    <div *ngIf="!loading && demandes.length === 0" class="empty">
      <mat-icon>inbox</mat-icon>
      <p>Vous n'avez encore fait aucune demande.</p>
      <p style="font-size:13px; color:#aaa">Utilisez la page Rechercher pour contacter un prestataire.</p>
    </div>

    <div *ngIf="!loading" class="cards-grid">
      <mat-card *ngFor="let d of demandes" class="demande-card">
        <mat-card-header>
          <mat-card-title>{{ d.titre }}</mat-card-title>
          <mat-card-subtitle>{{ getCategorieLabel(d.categorie) }} — {{ d.prestataireNom }}</mat-card-subtitle>
          <span class="spacer"></span>
          <span class="statut-chip" [ngClass]="getStatutConfig(d.statut).color">
            {{ getStatutConfig(d.statut).label }}
          </span>
        </mat-card-header>

        <mat-card-content>
          <p *ngIf="d.description" class="description">{{ d.description }}</p>
          <p *ngIf="d.adresse" class="adresse">
            <mat-icon>place</mat-icon> {{ d.adresse }}
          </p>
          <p class="date">{{ d.createdAt | date:'dd/MM/yyyy HH:mm' }}</p>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .page-header h2 { margin: 0; }
    .count { color: #888; font-size: 14px; }
    .center { display: flex; justify-content: center; padding: 48px; }
    .empty { display: flex; flex-direction: column; align-items: center; padding: 64px; color: #999; text-align: center; }
    .empty mat-icon { font-size: 64px; width: 64px; height: 64px; margin-bottom: 16px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 20px; }
    .demande-card mat-card-header { display: flex; align-items: flex-start; flex-wrap: wrap; }
    .spacer { flex: 1; }
    .statut-chip { padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; white-space: nowrap; }
    .statut-ouverte  { background: #e3f2fd; color: #1565c0; }
    .statut-en_cours { background: #e8f5e9; color: #2e7d32; }
    .statut-terminee { background: #ede7f6; color: #4527a0; }
    .statut-annulee  { background: #fce4ec; color: #c62828; }
    .description { color: #555; font-size: 14px; margin: 12px 0 6px; }
    .adresse { display: flex; align-items: center; gap: 4px; font-size: 13px; color: #888; margin: 4px 0; }
    .adresse mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .date { font-size: 12px; color: #aaa; margin-top: 8px; }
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

  getStatutConfig(statut: string) {
    return STATUT_CONFIG[statut] ?? { label: statut, color: 'statut-ouverte' };
  }

  getCategorieLabel(value: string): string {
    return CATEGORIES[value] ?? value;
  }
}
