import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { ApiService } from '../../../../core/http/api.service';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';

const CATEGORIES = [
  { value: 'PLOMBERIE',         label: 'Plomberie' },
  { value: 'ELECTRICITE',       label: 'Electricité' },
  { value: 'JARDINAGE',         label: 'Jardinage' },
  { value: 'MENAGE',            label: 'Ménage' },
  { value: 'GARDIENNAGE',       label: 'Gardiennage' },
  { value: 'COURS_PARTICULIERS',label: 'Cours particuliers' },
  { value: 'DEMENAGEMENT',      label: 'Déménagement' },
  { value: 'PEINTURE',          label: 'Peinture' },
  { value: 'INFORMATIQUE',      label: 'Informatique' },
  { value: 'CUISINE',           label: 'Cuisine' },
  { value: 'BABY_SITTING',      label: 'Baby-sitting' },
  { value: 'AUTRE',             label: 'Autre' },
];

@Component({
  selector: 'app-mes-services',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatDialogModule, MatSnackBarModule, MatChipsModule,
  ],
  template: `
    <div class="page-header">
      <h2>Mes services</h2>
      <button mat-flat-button color="primary" (click)="showForm = !showForm">
        <mat-icon>add</mat-icon> Ajouter un service
      </button>
    </div>

    <!-- Formulaire d'ajout -->
    <div *ngIf="showForm" class="form-card">
      <h3>Nouveau service</h3>
      <form [formGroup]="form" (ngSubmit)="createService()" class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>Catégorie</mat-label>
          <mat-select formControlName="categorie">
            <mat-option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Tarif horaire (FCFA)</mat-label>
          <input matInput type="number" formControlName="tarif" placeholder="Laisser vide = à discuter" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Titre</mat-label>
          <input matInput formControlName="titre" placeholder="Ex: Réparation plomberie" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Description (optionnel)</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
        </mat-form-field>

        <div class="form-actions full">
          <button mat-button type="button" (click)="showForm = false">Annuler</button>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving">
            <mat-spinner *ngIf="saving" diameter="20"></mat-spinner>
            <span *ngIf="!saving">Publier</span>
          </button>
        </div>
      </form>
    </div>

    <!-- Liste -->
    <div *ngIf="loading" class="center"><mat-spinner diameter="48"></mat-spinner></div>

    <table *ngIf="!loading" mat-table [dataSource]="services" class="full-width">
      <ng-container matColumnDef="titre">
        <th mat-header-cell *matHeaderCellDef>Service</th>
        <td mat-cell *matCellDef="let s">
          <strong>{{ s.titre }}</strong>
          <div *ngIf="s.description" style="font-size:12px;color:#888;margin-top:2px">{{ s.description }}</div>
        </td>
      </ng-container>

      <ng-container matColumnDef="categorie">
        <th mat-header-cell *matHeaderCellDef>Catégorie</th>
        <td mat-cell *matCellDef="let s">
          <mat-chip>{{ getCategorieLabel(s.categorie) }}</mat-chip>
        </td>
      </ng-container>

      <ng-container matColumnDef="tarif">
        <th mat-header-cell *matHeaderCellDef>Tarif</th>
        <td mat-cell *matCellDef="let s">{{ s.tarif ? (s.tarif + ' FCFA/h') : 'À discuter' }}</td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"></tr>
    </table>

    <div *ngIf="!loading && services.length === 0" class="empty">
      <mat-icon>home_repair_service</mat-icon>
      <p>Aucun service publié. Ajoutez votre premier service.</p>
    </div>
  `,
  styles: [`
    .page-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:24px; }
    .page-header h2 { margin: 0; }
    .form-card { background:#fafafa; border:1px solid #e0e0e0; border-radius:12px; padding:24px; margin-bottom:32px; }
    .form-card h3 { margin:0 0 20px; }
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
    .full { grid-column: 1 / -1; }
    .form-actions { display:flex; gap:12px; justify-content:flex-end; }
    .full-width { width:100%; }
    .center { display:flex; justify-content:center; padding:48px; }
    .empty { display:flex; flex-direction:column; align-items:center; padding:64px; color:#999; }
    .empty mat-icon { font-size:64px; width:64px; height:64px; margin-bottom:16px; }
  `],
})
export class MesServicesComponent implements OnInit {
  services: any[] = [];
  loading = false;
  saving = false;
  showForm = false;
  categories = CATEGORIES;
  columns = ['titre', 'categorie', 'tarif'];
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

  ngOnInit(): void {
    this.loadServices();
  }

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
        this.snackBar.open('Service publié', 'OK', { duration: 3000 });
        this.loadServices();
      },
      error: () => {
        this.saving = false;
        this.snackBar.open('Erreur lors de la création', 'OK', { duration: 3000 });
      },
    });
  }

  getCategorieLabel(value: string): string {
    return CATEGORIES.find(c => c.value === value)?.label ?? value;
  }
}
