import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-explorer',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule, HttpClientModule,
    MatIconModule, MatButtonModule, MatInputModule, MatFormFieldModule,
    MatChipsModule, MatCardModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="explorer-page">

      <!-- NAVBAR -->
      <nav class="explorer-nav">
        <div class="nav-logo">
          <mat-icon>location_city</mat-icon>
          <span>Kartier</span>
        </div>
        <div class="nav-actions">
          <a routerLink="/auth/login" class="btn-login">Se connecter</a>
          <a routerLink="/auth/register" class="btn-register">Créer un compte</a>
        </div>
      </nav>

      <!-- HERO -->
      <section class="hero">
        <div class="hero-content">
          <h1>Les meilleurs prestataires<br><span>près de chez vous</span></h1>
          <p>Plombiers, électriciens, ménage, jardinage… trouvez le bon professionnel en quelques secondes.</p>
          <div class="hero-search">
            <mat-icon class="search-icon">search</mat-icon>
            <input
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterServices()"
              type="text"
              placeholder="Recherchez un service (ex: plombier, électricien…)"
              class="search-input"
            />
          </div>
        </div>
        <div class="hero-decoration">
          <div class="hero-circle c1"></div>
          <div class="hero-circle c2"></div>
        </div>
      </section>

      <!-- CATÉGORIES -->
      <section class="categories">
        <div class="section-inner">
          <div class="category-chips">
            <button
              *ngFor="let cat of categories"
              class="chip"
              [class.active]="activeCategory === cat"
              (click)="selectCategory(cat)"
            >{{ cat }}</button>
          </div>
        </div>
      </section>

      <!-- SERVICES -->
      <section class="services-section">
        <div class="section-inner">
          <div *ngIf="loading" class="loading-state">
            <mat-spinner diameter="40"></mat-spinner>
            <p>Chargement des services…</p>
          </div>

          <div *ngIf="!loading && filteredServices.length === 0" class="empty-state">
            <mat-icon>search_off</mat-icon>
            <p>Aucun service trouvé</p>
          </div>

          <div class="services-grid" *ngIf="!loading && filteredServices.length > 0">
            <div class="service-card" *ngFor="let s of filteredServices">
              <div class="card-header">
                <div class="category-badge">{{ s.categorie }}</div>
                <div class="price">{{ s.tarif | currency:'XOF':'symbol':'1.0-0' }} / h</div>
              </div>
              <h3 class="service-title">{{ s.titre }}</h3>
              <p class="service-desc">{{ s.description | slice:0:100 }}{{ s.description?.length > 100 ? '…' : '' }}</p>
              <div class="card-footer">
                <div class="prestataire-info">
                  <div class="avatar">{{ s.prestataireNom?.charAt(0)?.toUpperCase() }}</div>
                  <span>{{ s.prestataireNom }}</span>
                </div>
                <button class="btn-demander" (click)="demanderService(s)">
                  Demander
                  <mat-icon>arrow_forward</mat-icon>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- CTA LOGIN -->
      <section class="cta-section">
        <div class="cta-card">
          <h2>Vous souhaitez proposer vos services ?</h2>
          <p>Rejoignez des centaines de prestataires qui développent leur activité sur Kartier.</p>
          <div class="cta-actions">
            <a routerLink="/auth/register" class="btn-cta-primary">Devenir prestataire</a>
            <a routerLink="/auth/login" class="btn-cta-secondary">J'ai déjà un compte</a>
          </div>
        </div>
      </section>

    </div>
  `,
  styles: [`
    * { box-sizing: border-box; }

    .explorer-page {
      min-height: 100vh;
      background: var(--k-bg);
      font-family: 'Inter', sans-serif;
    }

    /* ── NAVBAR ──────────────────────────────── */
    .explorer-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 40px;
      height: 64px;
      background: white;
      border-bottom: 1px solid var(--k-border);
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: var(--k-shadow-sm);
    }
    .nav-logo {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 20px;
      font-weight: 800;
      color: var(--k-primary-600);
      letter-spacing: -0.02em;
    }
    .nav-logo mat-icon { color: var(--k-primary-500); }
    .nav-actions { display: flex; align-items: center; gap: 12px; }
    .btn-login {
      padding: 8px 20px;
      border-radius: 10px;
      border: 1.5px solid var(--k-primary-500);
      color: var(--k-primary-600);
      font-weight: 600;
      font-size: 14px;
      text-decoration: none;
      transition: var(--k-transition);
    }
    .btn-login:hover { background: var(--k-primary-50); }
    .btn-register {
      padding: 8px 20px;
      border-radius: 10px;
      background: var(--k-primary-500);
      color: white;
      font-weight: 600;
      font-size: 14px;
      text-decoration: none;
      transition: var(--k-transition);
    }
    .btn-register:hover { background: var(--k-primary-600); }

    /* ── HERO ─────────────────────────────────── */
    .hero {
      background: linear-gradient(150deg, var(--k-primary-700) 0%, var(--k-primary-500) 100%);
      padding: 80px 40px;
      position: relative;
      overflow: hidden;
    }
    .hero-content {
      position: relative;
      z-index: 2;
      max-width: 700px;
      margin: 0 auto;
      text-align: center;
      color: white;
    }
    .hero-content h1 {
      font-size: clamp(32px, 5vw, 52px);
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.1;
      margin: 0 0 16px;
    }
    .hero-content h1 span { opacity: 0.85; }
    .hero-content p {
      font-size: 17px;
      opacity: 0.9;
      margin: 0 0 40px;
      line-height: 1.6;
    }
    .hero-search {
      display: flex;
      align-items: center;
      background: white;
      border-radius: 16px;
      padding: 4px 4px 4px 20px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.15);
      gap: 12px;
    }
    .search-icon { color: var(--k-primary-500); flex-shrink: 0; }
    .search-input {
      flex: 1;
      border: none;
      outline: none;
      font-size: 16px;
      font-family: 'Inter', sans-serif;
      color: var(--k-text);
      background: transparent;
      padding: 12px 0;
    }
    .search-input::placeholder { color: var(--k-text-3); }
    .hero-decoration { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
    .hero-circle {
      position: absolute;
      border-radius: 50%;
      background: rgba(255,255,255,0.06);
    }
    .c1 { width: 500px; height: 500px; right: -100px; top: -200px; }
    .c2 { width: 300px; height: 300px; left: -80px; bottom: -100px; }

    /* ── CATÉGORIES ───────────────────────────── */
    .categories {
      padding: 24px 40px;
      background: white;
      border-bottom: 1px solid var(--k-border);
    }
    .section-inner { max-width: 1200px; margin: 0 auto; }
    .category-chips { display: flex; gap: 10px; flex-wrap: wrap; }
    .chip {
      padding: 8px 18px;
      border-radius: 20px;
      border: 1.5px solid var(--k-border);
      background: white;
      color: var(--k-text-2);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: var(--k-transition);
      font-family: 'Inter', sans-serif;
    }
    .chip:hover, .chip.active {
      background: var(--k-primary-50);
      border-color: var(--k-primary-500);
      color: var(--k-primary-700);
    }

    /* ── SERVICES ────────────────────────────── */
    .services-section {
      padding: 40px;
    }
    .loading-state, .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 80px 0;
      color: var(--k-text-2);
    }
    .empty-state mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; }
    .services-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
    }
    .service-card {
      background: white;
      border-radius: 16px;
      padding: 24px;
      border: 1px solid var(--k-border);
      box-shadow: var(--k-shadow-sm);
      transition: var(--k-transition);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .service-card:hover {
      box-shadow: var(--k-shadow);
      transform: translateY(-2px);
      border-color: var(--k-primary-300);
    }
    .card-header { display: flex; justify-content: space-between; align-items: center; }
    .category-badge {
      padding: 4px 12px;
      background: var(--k-primary-50);
      color: var(--k-primary-700);
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .price {
      font-weight: 700;
      color: var(--k-primary-600);
      font-size: 15px;
    }
    .service-title {
      font-size: 17px;
      font-weight: 700;
      color: var(--k-text);
      margin: 0;
      line-height: 1.3;
    }
    .service-desc {
      font-size: 14px;
      color: var(--k-text-2);
      margin: 0;
      line-height: 1.5;
      flex: 1;
    }
    .card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 12px;
      border-top: 1px solid var(--k-border);
    }
    .prestataire-info { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--k-text-2); }
    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--k-primary-500);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 700;
    }
    .btn-demander {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 8px 16px;
      background: var(--k-primary-500);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: var(--k-transition);
      font-family: 'Inter', sans-serif;
    }
    .btn-demander:hover { background: var(--k-primary-600); }
    .btn-demander mat-icon { font-size: 16px; width: 16px; height: 16px; }

    /* ── CTA ──────────────────────────────────── */
    .cta-section { padding: 60px 40px; }
    .cta-card {
      max-width: 700px;
      margin: 0 auto;
      background: linear-gradient(135deg, var(--k-primary-600), var(--k-primary-700));
      border-radius: 24px;
      padding: 48px;
      text-align: center;
      color: white;
    }
    .cta-card h2 { font-size: 28px; font-weight: 800; margin: 0 0 12px; letter-spacing: -0.02em; }
    .cta-card p { font-size: 16px; opacity: 0.9; margin: 0 0 32px; }
    .cta-actions { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; }
    .btn-cta-primary {
      padding: 14px 28px;
      background: white;
      color: var(--k-primary-700);
      border-radius: 12px;
      font-weight: 700;
      font-size: 15px;
      text-decoration: none;
      transition: var(--k-transition);
    }
    .btn-cta-primary:hover { opacity: 0.9; transform: translateY(-1px); }
    .btn-cta-secondary {
      padding: 14px 28px;
      background: rgba(255,255,255,0.15);
      color: white;
      border-radius: 12px;
      font-weight: 600;
      font-size: 15px;
      text-decoration: none;
      border: 1.5px solid rgba(255,255,255,0.3);
      transition: var(--k-transition);
    }
    .btn-cta-secondary:hover { background: rgba(255,255,255,0.25); }

    @media (max-width: 768px) {
      .explorer-nav { padding: 0 20px; }
      .hero { padding: 60px 20px; }
      .categories, .services-section, .cta-section { padding-left: 20px; padding-right: 20px; }
      .cta-card { padding: 32px 24px; }
      .nav-actions .btn-login { display: none; }
    }
  `],
})
export class ExplorerComponent implements OnInit {
  services: any[] = [];
  filteredServices: any[] = [];
  loading = true;
  searchTerm = '';
  activeCategory = 'Tous';

  categories = ['Tous', 'Plomberie', 'Électricité', 'Ménage', 'Jardinage', 'Informatique', 'Peinture', 'Maçonnerie'];

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.http.get<any[]>(`${environment.apiUrl}/services`).subscribe({
      next: (data) => {
        this.services = data || [];
        this.filteredServices = this.services;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.services = [];
        this.filteredServices = [];
      },
    });
  }

  selectCategory(cat: string): void {
    this.activeCategory = cat;
    this.filterServices();
  }

  filterServices(): void {
    let result = this.services;
    if (this.activeCategory !== 'Tous') {
      result = result.filter(s => s.categorie === this.activeCategory);
    }
    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      result = result.filter(s =>
        s.titre?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q) ||
        s.categorie?.toLowerCase().includes(q)
      );
    }
    this.filteredServices = result;
  }

  demanderService(_service: any): void {
    // Toujours rediriger vers le login — l'utilisateur crée un compte puis fait sa demande
    this.router.navigate(['/auth/login']);
  }
}
