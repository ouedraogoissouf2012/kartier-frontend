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
 * Coque de l'espace client : barre latérale blanche et épurée en thème clair (verre en sombre, comme les autres
 * coques), devenue sur téléphone une barre du haut avec un menu horizontal défilant (comme la coque prestataire).
 */
@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [
    MatIconModule, MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent,
    PastilleNonLuesComponent, AnnonceNonLuesComponent,
  ],
  // Nombre de non lues : un compteur par coque, arrêté avec elle (déconnexion), lu aussi par la page des notifications.
  providers: [CompteurNotifications],
  template: `
    <div class="cd-shell">

      <!-- ── Sidebar ────────────────────────────────────────────── -->
      <aside class="cd-sidebar">

        <!-- Brand -->
        <div class="cd-brand">
          <div class="cd-brand-icon">
            <mat-icon>location_city</mat-icon>
          </div>
          <div class="cd-brand-text">
            <span class="cd-brand-name">Kartier</span>
            <span class="cd-brand-role">Espace Client</span>
          </div>
        </div>

        <!-- Navigation -->
        <nav class="cd-nav">
          <p class="cd-nav-label">Menu</p>

          <a routerLink="/client/recherche" routerLinkActive="cd-nav-item--active" class="cd-nav-item">
            <div class="cd-nav-icon"><mat-icon>search</mat-icon></div>
            <span>Trouver un service</span>
          </a>

          <a routerLink="/client/demandes" routerLinkActive="cd-nav-item--active" class="cd-nav-item">
            <div class="cd-nav-icon"><mat-icon>inbox</mat-icon></div>
            <span>Mes demandes</span>
          </a>

          <a routerLink="/client/profil" routerLinkActive="cd-nav-item--active" class="cd-nav-item">
            <div class="cd-nav-icon"><mat-icon>person_outline</mat-icon></div>
            <span>Mon profil</span>
          </a>

          <a routerLink="/client/conversations" routerLinkActive="cd-nav-item--active" class="cd-nav-item">
            <div class="cd-nav-icon"><mat-icon>chat_bubble_outline</mat-icon></div>
            <span>Messages</span>
          </a>

          <a routerLink="/client/notifications" routerLinkActive="cd-nav-item--active" class="cd-nav-item"
             [attr.aria-label]="nomLienNotifications()">
            <div class="cd-nav-icon"><mat-icon>notifications_none</mat-icon></div>
            <span>Notifications</span>
            <app-pastille-non-lues class="cd-nav-pastille" [nombre]="nonLues()"></app-pastille-non-lues>
          </a>
        </nav>
        <app-annonce-non-lues [nombre]="nonLues()"></app-annonce-non-lues>

        <!-- Footer utilisateur -->
        <div class="cd-footer">
          <div class="cd-user">
            <div class="cd-avatar">{{ initial }}</div>
            <div class="cd-user-info">
              <span class="cd-user-name">{{ nom }}</span>
              <span class="cd-user-badge">Client</span>
            </div>
          </div>
          <app-theme-toggle class="cd-theme"></app-theme-toggle>
          <button mat-icon-button class="cd-logout" (click)="logout()" title="Déconnexion" aria-label="Déconnexion">
            <mat-icon>logout</mat-icon>
          </button>
        </div>

      </aside>

      <!-- ── Contenu principal ───────────────────────────────────── -->
      <main class="cd-main">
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
      --accent: var(--k-accent);
    }

    .cd-shell {
      display: flex;
      height: 100vh;
      background-color: var(--k-canvas);
      background-image: var(--k-ambiance);
      font-family: var(--fb);
    }

    /* ── Sidebar : blanche et épurée (verre en sombre) ─────────────── */
    .cd-sidebar {
      width: 264px;
      flex-shrink: 0;
      background: var(--k-nav-bg);
      backdrop-filter: var(--k-glass-blur);
      border-right: 1px solid var(--k-nav-border);
      display: flex;
      flex-direction: column;
      box-shadow: var(--k-nav-shadow);
      z-index: 20;
    }

    /* Brand */
    .cd-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 24px 20px;
      border-bottom: 1px solid var(--k-nav-border);
    }
    .cd-brand-icon {
      width: 42px; height: 42px;
      border-radius: 13px;
      background: linear-gradient(135deg, var(--brand), var(--brand-dk));
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(var(--k-primary-rgb), 0.35);
    }
    .cd-brand-icon mat-icon {
      color: var(--k-on-primary);
      font-size: 22px !important;
      width: 22px !important; height: 22px !important;
    }
    .cd-brand-text { min-width: 0; }
    .cd-brand-name {
      display: block;
      font-family: var(--fd);
      font-size: 16px;
      font-weight: 700;
      color: var(--k-text-strong);
      letter-spacing: -0.02em;
    }
    .cd-brand-role {
      display: block;
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      color: var(--k-accent-text);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-top: 2px;
    }

    /* Nav */
    .cd-nav {
      flex: 1;
      padding: 20px 12px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .cd-nav-label {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      color: var(--k-text-2);
      text-transform: uppercase;
      letter-spacing: 0.10em;
      padding: 0 8px;
      margin: 0 0 8px;
    }

    .cd-nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 12px;
      color: var(--k-text-2);
      font-family: var(--fb);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: background 0.18s ease, color 0.18s ease;
    }
    .cd-nav-item:hover {
      background: var(--k-fill);
      color: var(--k-text-strong);
    }
    .cd-nav-item:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .cd-nav-item--active,
    .cd-nav-item--active:hover {
      background: rgba(var(--k-primary-rgb), 0.12);
      color: var(--k-on-primary-tint-2);
      font-weight: 600;
    }
    .cd-nav-item--active .cd-nav-icon { background: rgba(var(--k-primary-rgb), 0.18); }
    .cd-nav-item--active .cd-nav-icon mat-icon,
    .cd-nav-item--active:hover .cd-nav-icon mat-icon { color: var(--k-on-primary-tint-2); }

    .cd-nav-icon {
      width: 34px; height: 34px;
      border-radius: 9px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: background 0.18s;
    }
    .cd-nav-icon mat-icon {
      font-size: 18px !important;
      width: 18px !important; height: 18px !important;
      color: var(--k-text-2);
      transition: color 0.18s;
    }
    .cd-nav-item:hover .cd-nav-icon mat-icon { color: var(--k-text-strong); }
    .cd-nav-pastille { margin-left: auto; }

    /* Footer */
    .cd-footer {
      padding: 14px 12px;
      border-top: 1px solid var(--k-nav-border);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .cd-user { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .cd-avatar {
      width: 36px; height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, var(--accent), var(--k-accent-dk));
      color: rgb(var(--k-on-chrome-rgb));
      font-family: var(--fd);
      font-size: 15px;
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .cd-user-info { min-width: 0; }
    .cd-user-name {
      display: block;
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 600;
      color: var(--k-text-strong);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cd-user-badge {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      color: var(--k-accent-text);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .cd-logout {
      color: var(--k-text-2) !important;
      transition: color 0.18s !important;
    }
    .cd-logout:hover { color: var(--k-text-strong) !important; }
    .cd-theme { color: var(--k-text-2); transition: color 0.18s; }
    .cd-theme:hover { color: var(--k-text-strong); }

    /* ── Contenu ─────────────────────────────────────────────────── */
    .cd-main {
      flex: 1;
      overflow-y: auto;
      background-color: var(--k-canvas);
      background-image: var(--k-ambiance);
    }

    /* ── Téléphone (#4, comme la coque prestataire) : barre du haut (marque, thème, déconnexion) et menu défilant ── */
    @media (max-width: 767px) {
      .cd-shell { flex-direction: column; height: 100dvh; }
      .cd-sidebar {
        width: auto;
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        border-right: 0;
        border-bottom: 1px solid var(--k-nav-border);
        box-shadow: none;
      }
      .cd-brand { order: 1; flex: 1; min-width: 0; padding: 12px 16px; border-bottom: 0; }
      .cd-brand-icon { width: 36px; height: 36px; }
      .cd-footer { order: 2; padding: 8px 12px; border-top: 0; }
      .cd-user { display: none; }
      .cd-nav {
        order: 3;
        flex: 1 0 100%;
        flex-direction: row;
        gap: 4px;
        padding: 0 12px 10px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .cd-nav-label { display: none; }
      .cd-nav-item { flex-shrink: 0; gap: 8px; padding: 8px 10px; font-size: 13px; }
      .cd-main { min-height: 0; }
    }
  `],
})
export class ClientDashboardComponent {
  nom: string;
  initial: string;
  readonly nonLues = inject(CompteurNotifications).nonLues;
  /** « Notifications, 3 non lues » : le nombre exact, dit aux lecteurs d'écran par le nom du lien. */
  readonly nomLienNotifications = computed(() => nomLienNotifications(this.nonLues()));

  constructor(private auth: AuthRepository, private router: Router) {
    this.nom     = this.auth.getCurrentUser()?.nom ?? '';
    this.initial = this.nom[0]?.toUpperCase() ?? 'C';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
