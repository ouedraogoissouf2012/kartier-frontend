import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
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
    CommonModule, MatCardModule, MatButtonModule,
    MatIconModule, MatChipsModule, MatProgressSpinnerModule, MatSnackBarModule,
  ],
  template: `
    <div class="page-header">
      <h2>Demandes reçues</h2>
      <span class="count">{{ demandes.length }} demande(s)</span>
    </div>

    <div *ngIf="loading" class="center"><mat-spinner diameter="48"></mat-spinner></div>

    <div *ngIf="!loading && demandes.length === 0" class="empty">
      <mat-icon>inbox</mat-icon>
      <p>Aucune demande reçue pour le moment.</p>
    </div>

    <div *ngIf="!loading" class="cards-grid">
      <mat-card *ngFor="let d of demandes" class="demande-card">
        <mat-card-header>
          <mat-card-title>{{ d.titre }}</mat-card-title>
          <mat-card-subtitle>{{ d.categorie }} — {{ d.clientNom }}</mat-card-subtitle>
          <span class="spacer"></span>
          <span class="statut-chip" [class]="'statut-' + d.statut.toLowerCase()">
            {{ getStatutLabel(d.statut) }}
          </span>
        </mat-card-header>

        <mat-card-content>
          <p *ngIf="d.description" class="description">{{ d.description }}</p>
          <p *ngIf="d.adresse" class="adresse">
            <mat-icon>place</mat-icon> {{ d.adresse }}
          </p>
          <p class="date">{{ d.createdAt | date:'dd/MM/yyyy HH:mm' }}</p>
        </mat-card-content>

        <mat-card-actions *ngIf="d.statut === 'OUVERTE'" align="end">
          <button mat-button color="warn" (click)="updateStatut(d, 'ANNULEE')">
            <mat-icon>close</mat-icon> Refuser
          </button>
          <button mat-flat-button color="primary" (click)="updateStatut(d, 'EN_COURS')">
            <mat-icon>check</mat-icon> Accepter
          </button>
        </mat-card-actions>

        <mat-card-actions *ngIf="d.statut === 'EN_COURS'" align="end">
          <button mat-flat-button color="primary" (click)="updateStatut(d, 'TERMINEE')">
            <mat-icon>done_all</mat-icon> Marquer terminée
          </button>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .page-header { display:flex; align-items:center; gap:16px; margin-bottom:24px; }
    .page-header h2 { margin:0; }
    .count { color:#888; font-size:14px; }
    .center { display:flex; justify-content:center; padding:48px; }
    .empty { display:flex; flex-direction:column; align-items:center; padding:64px; color:#999; }
    .empty mat-icon { font-size:64px; width:64px; height:64px; margin-bottom:16px; }
    .cards-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(380px,1fr)); gap:20px; }
    .demande-card mat-card-header { display:flex; align-items:flex-start; }
    .spacer { flex:1; }
    .statut-chip {
      padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600;
    }
    .statut-ouverte  { background:#e3f2fd; color:#1565c0; }
    .statut-en_cours { background:#fff3e0; color:#e65100; }
    .statut-terminee { background:#e8f5e9; color:#2e7d32; }
    .statut-annulee  { background:#f5f5f5; color:#757575; }
    .description { color:#555; font-size:14px; margin:12px 0 6px; }
    .adresse { display:flex; align-items:center; gap:4px; font-size:13px; color:#888; margin:4px 0; }
    .adresse mat-icon { font-size:16px; width:16px; height:16px; }
    .date { font-size:12px; color:#aaa; margin-top:8px; }
  `],
})
export class DemandesRecuesComponent implements OnInit {
  demandes: Demande[] = [];
  loading = false;

  constructor(private api: ApiService, private snackBar: MatSnackBar) {}

  ngOnInit(): void {
    this.load();
  }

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
                  : statut === 'TERMINEE'  ? 'Demande marquée terminée'
                  : 'Demande refusée';
        this.snackBar.open(msg, 'OK', { duration: 3000 });
      },
      error: () => this.snackBar.open('Erreur', 'OK', { duration: 3000 }),
    });
  }

  getStatutLabel(statut: string): string {
    return ({ OUVERTE:'Ouverte', EN_COURS:'En cours', TERMINEE:'Terminée', ANNULEE:'Annulée' } as Record<string,string>)[statut] ?? statut;
  }
}
