import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ApiService } from '../../../../core/http/api.service';
import { HttpParams } from '@angular/common/http';

const CATEGORIES = [
  { value: 'PLOMBERIE',          label: 'Plomberie' },
  { value: 'ELECTRICITE',        label: 'Électricité' },
  { value: 'JARDINAGE',          label: 'Jardinage' },
  { value: 'MENAGE',             label: 'Ménage' },
  { value: 'GARDIENNAGE',        label: 'Gardiennage' },
  { value: 'COURS_PARTICULIERS', label: 'Cours particuliers' },
  { value: 'DEMENAGEMENT',       label: 'Déménagement' },
  { value: 'PEINTURE',           label: 'Peinture' },
  { value: 'INFORMATIQUE',       label: 'Informatique' },
  { value: 'CUISINE',            label: 'Cuisine' },
  { value: 'BABY_SITTING',       label: 'Baby-sitting' },
  { value: 'AUTRE',              label: 'Autre' },
];

// ── Dialog création de demande ──────────────────────────────────────────────
@Component({
  selector: 'app-creer-demande-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Demande à {{ data.prestataireNom }}</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline" class="full">
        <mat-label>Titre de la demande</mat-label>
        <input matInput [(ngModel)]="titre" placeholder="Ex: Réparation fuite d'eau" />
      </mat-form-field>
      <mat-form-field appearance="outline" class="full">
        <mat-label>Description (optionnel)</mat-label>
        <textarea matInput [(ngModel)]="description" rows="3" placeholder="Décrivez votre besoin..."></textarea>
      </mat-form-field>
      <mat-form-field appearance="outline" class="full">
        <mat-label>Adresse</mat-label>
        <input matInput [(ngModel)]="adresse" placeholder="Votre adresse" />
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="null">Annuler</button>
      <button mat-flat-button color="primary" [mat-dialog-close]="{ titre, description, adresse }" [disabled]="!titre">
        Envoyer la demande
      </button>
    </mat-dialog-actions>
  `,
  styles: [`.full { width: 100%; display: block; margin-top: 8px; }`],
})
export class CreerDemandeDialogComponent {
  titre = '';
  description = '';
  adresse = '';
  constructor(
    public dialogRef: MatDialogRef<CreerDemandeDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { prestataireId: string; prestataireNom: string; categorie: string }
  ) {}
}

// ── Page recherche ──────────────────────────────────────────────────────────
@Component({
  selector: 'app-recherche',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatSelectModule, MatInputModule,
    MatChipsModule, MatProgressSpinnerModule, MatSnackBarModule, MatDialogModule,
  ],
  template: `
    <div class="page-header">
      <h2>Trouver un prestataire</h2>
    </div>

    <div class="filters">
      <mat-form-field appearance="outline" class="cat-filter">
        <mat-label>Catégorie</mat-label>
        <mat-select [formControl]="categorieCtrl" (selectionChange)="search()">
          <mat-option value="">Toutes les catégories</mat-option>
          <mat-option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</mat-option>
        </mat-select>
      </mat-form-field>

      <button mat-flat-button color="primary" (click)="locateAndSearch()" [disabled]="locating">
        <mat-icon>my_location</mat-icon>
        {{ locating ? 'Localisation...' : 'Autour de moi' }}
      </button>

      <span *ngIf="locationLabel" class="location-label">
        <mat-icon>place</mat-icon> {{ locationLabel }}
      </span>
    </div>

    <div *ngIf="loading" class="center"><mat-spinner diameter="48"></mat-spinner></div>

    <div *ngIf="!loading && services.length === 0 && searched" class="empty">
      <mat-icon>search_off</mat-icon>
      <p>Aucun prestataire trouvé dans votre zone.</p>
    </div>

    <div *ngIf="!loading" class="cards-grid">
      <mat-card *ngFor="let s of services" class="service-card">
        <mat-card-header>
          <div mat-card-avatar class="avatar">{{ s.prestataireNom[0]?.toUpperCase() }}</div>
          <mat-card-title>
            {{ s.prestataireNom }}
            <mat-icon *ngIf="s.prestataireVerifie" class="verifie-icon" title="Vérifié">verified</mat-icon>
          </mat-card-title>
          <mat-card-subtitle>
            <mat-chip class="categorie-chip">{{ getCategorieLabel(s.categorie) }}</mat-chip>
          </mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <p class="titre">{{ s.titre }}</p>
          <p *ngIf="s.description" class="description">{{ s.description }}</p>
          <div class="meta">
            <span class="tarif">{{ s.tarif ? (s.tarif + ' FCFA/h') : 'Prix à discuter' }}</span>
            <span *ngIf="s.distanceKm != null" class="distance">
              <mat-icon>place</mat-icon>
              {{ s.distanceKm < 1 ? ((s.distanceKm * 1000 | number:'1.0-0') + ' m') : ((s.distanceKm | number:'1.1-1') + ' km') }}
            </span>
          </div>
        </mat-card-content>

        <mat-card-actions align="end">
          <button mat-flat-button color="primary" (click)="ouvrirDemande(s)">
            <mat-icon>send</mat-icon> Faire une demande
          </button>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 24px; }
    .page-header h2 { margin: 0; }
    .filters { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .cat-filter { min-width: 220px; }
    .location-label { display: flex; align-items: center; gap: 4px; color: var(--k-text-2); font-size: 14px; }
    .location-label mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .center { display: flex; justify-content: center; padding: 48px; }
    .empty { display: flex; flex-direction: column; align-items: center; padding: 64px; color: var(--k-text-3); }
    .empty mat-icon { font-size: 64px; width: 64px; height: 64px; margin-bottom: 16px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 20px; }
    .avatar { background: var(--k-primary-600); color: var(--k-on-primary); display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: bold; border-radius: 50%; width: 40px; height: 40px; }
    .verifie-icon { color: var(--k-success); font-size: 18px; vertical-align: middle; margin-left: 4px; }
    .categorie-chip { font-size: 11px; height: 22px; }
    .titre { font-weight: 600; margin: 8px 0 4px; }
    .description { color: var(--k-text-2); font-size: 13px; margin: 4px 0; }
    .meta { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
    .tarif { color: var(--k-primary-600); font-weight: 600; font-size: 14px; }
    .distance { display: flex; align-items: center; gap: 2px; font-size: 12px; color: var(--k-text-3); }
    .distance mat-icon { font-size: 14px; width: 14px; height: 14px; }
  `],
})
export class RechercheComponent implements OnInit {
  services: any[] = [];
  loading = false;
  locating = false;
  searched = false;
  locationLabel = '';
  categories = CATEGORIES;
  categorieCtrl = new FormControl('');

  private lat = 0;
  private lon = 0;

  constructor(
    private api: ApiService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.locateAndSearch();
  }

  locateAndSearch(): void {
    if (!navigator.geolocation) {
      this.search();
      return;
    }
    this.locating = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.lat = pos.coords.latitude;
        this.lon = pos.coords.longitude;
        this.locationLabel = `${this.lat.toFixed(4)}, ${this.lon.toFixed(4)}`;
        this.locating = false;
        this.search();
      },
      () => { this.locating = false; this.search(); }
    );
  }

  search(): void {
    this.loading = true;
    this.searched = true;
    let params = new HttpParams().set('lat', this.lat).set('lon', this.lon).set('rayon', 50);
    const cat = this.categorieCtrl.value;
    if (cat) params = params.set('categorie', cat);

    this.api.get<any[]>('/services/search', params).subscribe({
      next: (data) => { this.services = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  ouvrirDemande(service: any): void {
    const ref = this.dialog.open(CreerDemandeDialogComponent, {
      width: '480px',
      data: { prestataireId: service.prestataireId, prestataireNom: service.prestataireNom, categorie: service.categorie },
    });

    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      this.api.post('/demandes', {
        prestataireId: service.prestataireId,
        categorie: service.categorie,
        titre: result.titre,
        description: result.description || null,
        adresse: result.adresse || null,
      }).subscribe({
        next: () => this.snackBar.open('Demande envoyée !', 'OK', { duration: 3000 }),
        error: () => this.snackBar.open('Erreur lors de l\'envoi', 'OK', { duration: 3000 }),
      });
    });
  }

  getCategorieLabel(value: string): string {
    return CATEGORIES.find(c => c.value === value)?.label ?? value;
  }
}
