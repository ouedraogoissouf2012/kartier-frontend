import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';
import { ThemeToggleComponent } from '../../../../core/theme/theme-toggle.component';
import { CompteurNotifications } from '../../../notifications/presentation/compteur-notifications';
import { AnnonceNonLuesComponent } from '../../../notifications/presentation/components/annonce-non-lues.component';
import { PastilleNonLuesComponent } from '../../../notifications/presentation/components/pastille-non-lues.component';
import { nomLienNotifications } from '../../../notifications/presentation/libelles-notifications';

/**
 * Coque de l'espace administrateur : barre latérale « chrome » (sombre en clair, verre en sombre), devenue sur
 * téléphone une barre du haut avec un menu horizontal défilant (comme les coques prestataire et client, #5). Le contenu
 * porte une marge intérieure, mêmes valeurs que les pages des autres espaces (#31).
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    MatIconModule, MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent,
    PastilleNonLuesComponent, AnnonceNonLuesComponent,
  ],
  // Nombre de non lues : un compteur par coque, arrêté avec elle (déconnexion), lu aussi par la page des notifications.
  providers: [CompteurNotifications],
  template: `
    <div class="ad-shell">

      <!-- ── Sidebar ────────────────────────────────────────────── -->
      <aside class="ad-sidebar">

        <!-- Brand -->
        <div class="ad-brand">
          <div class="ad-brand-icon">
            <mat-icon>location_city</mat-icon>
          </div>
          <div class="ad-brand-text">
            <span class="ad-brand-name">Kartier</span>
            <span class="ad-brand-role">Administration</span>
          </div>
        </div>

        <!-- Navigation -->
        <nav class="ad-nav">
          <p class="ad-nav-label">Menu</p>

          <a routerLink="/dashboard/home" routerLinkActive="ad-nav-item--active" class="ad-nav-item">
            <div class="ad-nav-icon"><mat-icon>dashboard</mat-icon></div>
            <span>Tableau de bord</span>
          </a>

          <a routerLink="/dashboard/heatmap" routerLinkActive="ad-nav-item--active" class="ad-nav-item">
            <div class="ad-nav-icon"><mat-icon>map</mat-icon></div>
            <span>Carte des demandes</span>
          </a>

          <a routerLink="/dashboard/cohortes" routerLinkActive="ad-nav-item--active" class="ad-nav-item">
            <div class="ad-nav-icon"><mat-icon>insights</mat-icon></div>
            <span>Rétention</span>
          </a>

          <a routerLink="/dashboard/users" routerLinkActive="ad-nav-item--active" class="ad-nav-item">
            <div class="ad-nav-icon"><mat-icon>group</mat-icon></div>
            <span>Utilisateurs</span>
          </a>

          <a routerLink="/dashboard/services" routerLinkActive="ad-nav-item--active" class="ad-nav-item">
            <div class="ad-nav-icon"><mat-icon>home_repair_service</mat-icon></div>
            <span>Services</span>
          </a>

          <a routerLink="/dashboard/conversations" routerLinkActive="ad-nav-item--active" class="ad-nav-item">
            <div class="ad-nav-icon"><mat-icon>forum</mat-icon></div>
            <span>Conversations</span>
          </a>

          <a routerLink="/dashboard/notifications" routerLinkActive="ad-nav-item--active" class="ad-nav-item"
             [attr.aria-label]="nomLienNotifications()">
            <div class="ad-nav-icon"><mat-icon>notifications_none</mat-icon></div>
            <span>Notifications</span>
            <app-pastille-non-lues class="ad-nav-pastille" [nombre]="nonLues()"></app-pastille-non-lues>
          </a>
        </nav>
        <app-annonce-non-lues [nombre]="nonLues()"></app-annonce-non-lues>

        <!-- Footer utilisateur -->
        <div class="ad-footer">
          <div class="ad-user">
            <div class="ad-avatar">{{ initial }}</div>
            <div class="ad-user-info">
              <span class="ad-user-name">{{ nom }}</span>
              <span class="ad-user-badge">Admin</span>
            </div>
          </div>
          <app-theme-toggle class="ad-theme"></app-theme-toggle>
          <button mat-icon-button class="ad-logout" (click)="logout()" title="Déconnexion" aria-label="Déconnexion">
            <mat-icon>logout</mat-icon>
          </button>
        </div>

      </aside>

      <!-- ── Contenu ─────────────────────────────────────────────── -->
      <main class="ad-main">
        <router-outlet></router-outlet>
      </main>

    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      --brand: var(--k-primary-500);
      --brand-dk: var(--k-primary-600);
      --admin: var(--k-violet-500);
    }

    .ad-shell {
      display: flex;
      height: 100vh;
      background-color: var(--k-canvas);
      background-image: var(--k-ambiance);
      font-family: var(--fb);
    }

    /* ── Sidebar ────────────────────────────────────────────────── */
    .ad-sidebar {
      width: 264px;
      flex-shrink: 0;
      background: var(--k-chrome);
      backdrop-filter: var(--k-glass-blur);
      display: flex;
      flex-direction: column;
      box-shadow: var(--k-chrome-shadow);
      z-index: 20;
    }

    .ad-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 24px 20px;
      border-bottom: 1px solid rgba(var(--k-on-chrome-rgb), 0.06);
    }
    .ad-brand-icon {
      width: 42px; height: 42px;
      border-radius: 13px;
      background: linear-gradient(135deg, var(--brand), var(--brand-dk));
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(var(--k-primary-rgb), 0.35);
    }
    .ad-brand-icon mat-icon {
      color: var(--k-on-primary);
      font-size: 22px !important;
      width: 22px !important; height: 22px !important;
    }
    .ad-brand-name {
      display: block;
      font-family: var(--fd);
      font-size: 16px;
      font-weight: 700;
      color: rgb(var(--k-on-chrome-rgb));
      letter-spacing: -0.02em;
    }
    .ad-brand-role {
      display: block;
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 600;
      color: var(--admin);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-top: 2px;
    }

    .ad-nav {
      flex: 1;
      padding: 20px 12px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .ad-nav-label {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      color: rgba(var(--k-on-chrome-rgb), 0.25);
      text-transform: uppercase;
      letter-spacing: 0.10em;
      padding: 0 8px;
      margin: 0 0 8px;
    }

    .ad-nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 12px;
      color: rgba(var(--k-on-chrome-rgb), 0.5);
      font-family: var(--fb);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: all 0.18s ease;
    }
    .ad-nav-item:hover {
      background: rgba(var(--k-on-chrome-rgb), 0.06);
      color: rgba(var(--k-on-chrome-rgb), 0.85);
    }
    .ad-nav-item--active {
      background: rgba(var(--k-primary-rgb), 0.12) !important;
      color: var(--brand) !important;
      font-weight: 600;
    }
    .ad-nav-item--active .ad-nav-icon { background: rgba(var(--k-primary-rgb), 0.18) !important; }
    .ad-nav-item--active .ad-nav-icon mat-icon { color: var(--brand) !important; }

    .ad-nav-icon {
      width: 34px; height: 34px;
      border-radius: 9px;
      background: rgba(var(--k-on-chrome-rgb), 0.05);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: background 0.18s;
    }
    .ad-nav-icon mat-icon {
      font-size: 18px !important;
      width: 18px !important; height: 18px !important;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
    }
    .ad-nav-item:hover .ad-nav-icon { background: rgba(var(--k-on-chrome-rgb), 0.08); }
    .ad-nav-item:hover .ad-nav-icon mat-icon { color: rgba(var(--k-on-chrome-rgb), 0.80); }
    .ad-nav-pastille { margin-left: auto; }

    .ad-footer {
      padding: 14px 12px;
      border-top: 1px solid rgba(var(--k-on-chrome-rgb), 0.06);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .ad-user { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .ad-avatar {
      width: 36px; height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, var(--admin), var(--k-violet-600));
      color: rgb(var(--k-on-chrome-rgb));
      font-family: var(--fd);
      font-size: 15px;
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .ad-user-name {
      display: block;
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 600;
      color: rgb(var(--k-on-chrome-rgb));
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ad-user-badge {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 600;
      color: var(--admin);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .ad-logout {
      color: rgba(var(--k-on-chrome-rgb), 0.3) !important;
      transition: color 0.18s !important;
    }
    .ad-logout:hover { color: rgba(var(--k-on-chrome-rgb), 0.80) !important; }
    .ad-theme { color: rgba(var(--k-on-chrome-rgb), 0.45); transition: color 0.18s; }
    .ad-theme:hover { color: rgba(var(--k-on-chrome-rgb), 0.80); }

    .ad-main {
      flex: 1;
      overflow-y: auto;
      padding: 32px 40px;
      /* Les pages partagées avec les autres espaces (notifications) portent leur propre marge : pas ici, elle y est déjà. */
      --marge-page: 0px;
      background-color: var(--k-canvas);
      background-image: var(--k-ambiance);
    }

    /* ── Téléphone (#5, comme les coques prestataire et client) : barre du haut (marque, thème, déconnexion) et menu défilant ── */
    @media (max-width: 767px) {
      .ad-shell { flex-direction: column; height: 100dvh; }
      .ad-sidebar { width: auto; flex-direction: row; flex-wrap: wrap; align-items: center; box-shadow: none; }
      .ad-brand { order: 1; flex: 1; min-width: 0; padding: 12px 16px; border-bottom: 0; }
      .ad-brand-icon { width: 36px; height: 36px; }
      .ad-footer { order: 2; padding: 8px 12px; border-top: 0; }
      .ad-user { display: none; }
      .ad-nav {
        order: 3;
        flex: 1 0 100%;
        flex-direction: row;
        gap: 4px;
        padding: 0 12px 10px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .ad-nav-label { display: none; }
      .ad-nav-item { flex-shrink: 0; gap: 8px; padding: 8px 10px; font-size: 13px; }
      .ad-main { min-height: 0; padding: 20px 16px; }
    }
  `],
})
export class DashboardComponent {
  nom: string;
  initial: string;
  readonly nonLues = inject(CompteurNotifications).nonLues;
  /** « Notifications, 3 non lues » : le nombre exact, dit aux lecteurs d'écran par le nom du lien. */
  readonly nomLienNotifications = computed(() => nomLienNotifications(this.nonLues()));

  constructor(private auth: AuthRepository, private router: Router) {
    this.nom     = this.auth.getCurrentUser()?.nom ?? 'Admin';
    this.initial = this.nom[0]?.toUpperCase() ?? 'A';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
