import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { ServiceRepository } from '../../data/repositories/service.repository';
import {
  ServiceOffert,
  CategorieService,
  CATEGORIE_LABELS,
} from '../../domain/models/service.model';

@Component({
  selector: 'app-services-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatSelectModule,
    MatFormFieldModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatButtonModule,
  ],
  template: `
    <div class="page-header">
      <h2>Services enregistrés</h2>
      <div class="filters">
        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Catégorie</mat-label>
          <mat-select [(ngModel)]="selectedCategorie" (ngModelChange)="onCategorieChange($event)">
            <mat-option [value]="null">Toutes</mat-option>
            <mat-option *ngFor="let cat of categories" [value]="cat.value">
              {{ cat.label }}
            </mat-option>
          </mat-select>
        </mat-form-field>
      </div>
    </div>

    <div *ngIf="loading" class="center">
      <mat-spinner diameter="48"></mat-spinner>
    </div>

    <div *ngIf="error" class="error-msg">{{ error }}</div>

    <table *ngIf="!loading && !error" mat-table [dataSource]="services" class="full-width">
      <!-- Prestataire -->
      <ng-container matColumnDef="prestataire">
        <th mat-header-cell *matHeaderCellDef>Prestataire</th>
        <td mat-cell *matCellDef="let s">{{ s.prestataireNom }}</td>
      </ng-container>

      <!-- Catégorie -->
      <ng-container matColumnDef="categorie">
        <th mat-header-cell *matHeaderCellDef>Catégorie</th>
        <td mat-cell *matCellDef="let s">
          <mat-chip>{{ getLabel(s.categorie) }}</mat-chip>
        </td>
      </ng-container>

      <!-- Titre -->
      <ng-container matColumnDef="titre">
        <th mat-header-cell *matHeaderCellDef>Service</th>
        <td mat-cell *matCellDef="let s">{{ s.titre }}</td>
      </ng-container>

      <!-- Tarif -->
      <ng-container matColumnDef="tarif">
        <th mat-header-cell *matHeaderCellDef>Tarif</th>
        <td mat-cell *matCellDef="let s">
          {{ s.tarif ? (s.tarif + ' FCFA/h') : 'À discuter' }}
        </td>
      </ng-container>

      <!-- Statut -->
      <ng-container matColumnDef="disponible">
        <th mat-header-cell *matHeaderCellDef>Statut</th>
        <td mat-cell *matCellDef="let s">
          <mat-chip [color]="s.disponible ? 'primary' : 'warn'">
            {{ s.disponible ? 'Disponible' : 'Indisponible' }}
          </mat-chip>
        </td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"></tr>
    </table>

    <p *ngIf="!loading && services.length === 0" class="empty">
      Aucun service trouvé dans cette zone.
    </p>
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
    .filter-field { width: 200px; }
    .full-width { width: 100%; }
    .center { display: flex; justify-content: center; padding: 48px; }
    .error-msg { color: var(--k-danger); padding: 16px; }
    .empty { text-align: center; color: var(--k-text-3); padding: 32px; }
  `],
})
export class ServicesListComponent implements OnInit {
  services: ServiceOffert[] = [];
  loading = false;
  error = '';
  selectedCategorie: CategorieService | null = null;
  columns = ['prestataire', 'categorie', 'titre', 'tarif', 'disponible'];

  // Coordonnées par défaut (centre de la ville — à rendre configurable)
  private readonly defaultLat = 3.8480;
  private readonly defaultLon = 11.5021; // Yaoundé

  categories = Object.entries(CATEGORIE_LABELS).map(([value, label]) => ({
    value: value as CategorieService,
    label,
  }));

  constructor(private serviceRepo: ServiceRepository) {}

  ngOnInit(): void {
    this.load();
  }

  onCategorieChange(cat: CategorieService | null): void {
    this.load(cat ?? undefined);
  }

  getLabel(cat: CategorieService): string {
    return CATEGORIE_LABELS[cat] ?? cat;
  }

  private load(categorie?: CategorieService): void {
    this.loading = true;
    this.error = '';

    this.serviceRepo.searchNearby(this.defaultLat, this.defaultLon, 50, categorie).subscribe({
      next: (data) => {
        this.services = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Erreur lors du chargement des services';
        this.loading = false;
      },
    });
  }
}
