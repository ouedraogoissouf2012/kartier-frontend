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

@Component({
  selector: 'app-prestataire-dashboard',
  standalone: true,
  imports: [
    MatIconModule, MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent,
    PastilleNonLuesComponent, AnnonceNonLuesComponent,
  ],
  // Nombre de non lues : un compteur par coque, arrêté avec elle (déconnexion), lu aussi par la page des notifications.
  providers: [CompteurNotifications],
  template: `
    <div class="pd-shell">

      <!-- ── Sidebar ────────────────────────────────────────────── -->
      <aside class="pd-sidebar">

        <!-- Brand -->
        <div class="pd-brand">
          <div class="pd-brand-icon">
            <mat-icon>location_city</mat-icon>
          </div>
          <div class="pd-brand-text">
            <span class="pd-brand-name">Kartier</span>
            <span class="pd-brand-role">Espace Prestataire</span>
          </div>
        </div>

        <!-- Navigation -->
        <nav class="pd-nav">
          <p class="pd-nav-label">Menu</p>

          <a routerLink="/prestataire/profil" routerLinkActive="pd-nav-item--active" class="pd-nav-item">
            <div class="pd-nav-icon"><mat-icon>person_outline</mat-icon></div>
            <span>Mon profil</span>
          </a>

          <a routerLink="/prestataire/services" routerLinkActive="pd-nav-item--active" class="pd-nav-item">
            <div class="pd-nav-icon"><mat-icon>home_repair_service</mat-icon></div>
            <span>Mes services</span>
          </a>

          <a routerLink="/prestataire/demandes" routerLinkActive="pd-nav-item--active" class="pd-nav-item">
            <div class="pd-nav-icon"><mat-icon>inbox</mat-icon></div>
            <span>Demandes reçues</span>
          </a>

          <a routerLink="/prestataire/conversations" routerLinkActive="pd-nav-item--active" class="pd-nav-item">
            <div class="pd-nav-icon"><mat-icon>chat_bubble_outline</mat-icon></div>
            <span>Messages</span>
          </a>

          <a routerLink="/prestataire/notifications" routerLinkActive="pd-nav-item--active" class="pd-nav-item"
             [attr.aria-label]="nomLienNotifications()">
            <div class="pd-nav-icon"><mat-icon>notifications_none</mat-icon></div>
            <span>Notifications</span>
            <app-pastille-non-lues class="pd-nav-pastille" [nombre]="nonLues()"></app-pastille-non-lues>
          </a>
        </nav>
        <app-annonce-non-lues [nombre]="nonLues()"></app-annonce-non-lues>

        <!-- Footer utilisateur -->
        <div class="pd-footer">
          <div class="pd-user">
            <div class="pd-avatar">{{ initial }}</div>
            <div class="pd-user-info">
              <span class="pd-user-name">{{ nom }}</span>
              <span class="pd-user-badge">Prestataire</span>
            </div>
          </div>
          <app-theme-toggle class="pd-theme"></app-theme-toggle>
          <button mat-icon-button class="pd-logout" (click)="logout()" title="Déconnexion">
            <mat-icon>logout</mat-icon>
          </button>
        </div>

      </aside>

      <!-- ── Contenu principal ───────────────────────────────────── -->
      <main class="pd-main">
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
    }

    .pd-shell {
      display: flex;
      height: 100vh;
      background-color: var(--k-canvas);
      background-image: var(--k-ambiance);
      font-family: var(--fb);
    }

    /* ── Sidebar ────────────────────────────────────────────────── */
    .pd-sidebar {
      width: 264px;
      flex-shrink: 0;
      background: var(--k-chrome);
      backdrop-filter: var(--k-glass-blur);
      display: flex;
      flex-direction: column;
      box-shadow: var(--k-chrome-shadow);
      z-index: 20;
    }

    /* Brand */
    .pd-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 24px 20px;
      border-bottom: 1px solid rgba(var(--k-on-chrome-rgb), 0.06);
    }
    .pd-brand-icon {
      width: 42px; height: 42px;
      border-radius: 13px;
      background: linear-gradient(135deg, var(--brand), var(--brand-dk));
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(var(--k-primary-rgb), 0.35);
    }
    .pd-brand-icon mat-icon {
      color: var(--k-on-primary);
      font-size: 22px !important;
      width: 22px !important; height: 22px !important;
    }
    .pd-brand-text { min-width: 0; }
    .pd-brand-name {
      display: block;
      font-family: var(--fd);
      font-size: 16px;
      font-weight: 700;
      color: rgb(var(--k-on-chrome-rgb));
      letter-spacing: -0.02em;
    }
    .pd-brand-role {
      display: block;
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 600;
      color: var(--brand);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-top: 2px;
    }

    /* Nav */
    .pd-nav {
      flex: 1;
      padding: 20px 12px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .pd-nav-label {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 700;
      color: rgba(var(--k-on-chrome-rgb), 0.25);
      text-transform: uppercase;
      letter-spacing: 0.10em;
      padding: 0 8px;
      margin: 0 0 8px;
    }

    .pd-nav-item {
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
    .pd-nav-item:hover {
      background: rgba(var(--k-on-chrome-rgb), 0.06);
      color: rgba(var(--k-on-chrome-rgb), 0.85);
    }
    .pd-nav-item--active {
      background: rgba(var(--k-primary-rgb), 0.12) !important;
      color: var(--brand) !important;
      font-weight: 600;
    }
    .pd-nav-item--active .pd-nav-icon { background: rgba(var(--k-primary-rgb), 0.18) !important; }
    .pd-nav-item--active .pd-nav-icon mat-icon { color: var(--brand) !important; }

    .pd-nav-icon {
      width: 34px; height: 34px;
      border-radius: 9px;
      background: rgba(var(--k-on-chrome-rgb), 0.05);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: background 0.18s;
    }
    .pd-nav-icon mat-icon {
      font-size: 18px !important;
      width: 18px !important; height: 18px !important;
      color: rgba(var(--k-on-chrome-rgb), 0.45);
      transition: color 0.18s;
    }
    .pd-nav-item:hover .pd-nav-icon { background: rgba(var(--k-on-chrome-rgb), 0.08); }
    .pd-nav-item:hover .pd-nav-icon mat-icon { color: rgba(var(--k-on-chrome-rgb), 0.80); }
    .pd-nav-pastille { margin-left: auto; }

    /* Footer */
    .pd-footer {
      padding: 14px 12px;
      border-top: 1px solid rgba(var(--k-on-chrome-rgb), 0.06);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .pd-user { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .pd-avatar {
      width: 36px; height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, var(--brand), var(--brand-dk));
      color: var(--k-on-primary);
      font-family: var(--fd);
      font-size: 15px;
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .pd-user-info { min-width: 0; }
    .pd-user-name {
      display: block;
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 600;
      color: rgb(var(--k-on-chrome-rgb));
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pd-user-badge {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 600;
      color: var(--brand);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .pd-logout {
      color: rgba(var(--k-on-chrome-rgb), 0.3) !important;
      transition: color 0.18s !important;
    }
    .pd-logout:hover { color: rgba(var(--k-on-chrome-rgb), 0.80) !important; }
    .pd-theme { color: rgba(var(--k-on-chrome-rgb), 0.45); transition: color 0.18s; }
    .pd-theme:hover { color: rgba(var(--k-on-chrome-rgb), 0.80); }

    /* ── Contenu ─────────────────────────────────────────────────── */
    .pd-main {
      flex: 1;
      overflow-y: auto;
      background-color: var(--k-canvas);
      background-image: var(--k-ambiance);
    }

    /* ── Téléphone (#3) : barre du haut (marque, thème, déconnexion) et menu horizontal défilant ── */
    @media (max-width: 767px) {
      .pd-shell { flex-direction: column; height: 100dvh; }
      .pd-sidebar { width: auto; flex-direction: row; flex-wrap: wrap; align-items: center; box-shadow: none; }
      .pd-brand { order: 1; flex: 1; min-width: 0; padding: 12px 16px; border-bottom: 0; }
      .pd-brand-icon { width: 36px; height: 36px; }
      .pd-footer { order: 2; padding: 8px 12px; border-top: 0; }
      .pd-user { display: none; }
      .pd-nav {
        order: 3;
        flex: 1 0 100%;
        flex-direction: row;
        gap: 4px;
        padding: 0 12px 10px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .pd-nav-label { display: none; }
      .pd-nav-item { flex-shrink: 0; gap: 8px; padding: 8px 10px; font-size: 13px; }
      .pd-main { min-height: 0; }
    }
  `],
})
export class PrestataireDashboardComponent {
  nom: string;
  initial: string;
  readonly nonLues = inject(CompteurNotifications).nonLues;
  /** « Notifications, 3 non lues » : le nombre exact, dit aux lecteurs d'écran par le nom du lien. */
  readonly nomLienNotifications = computed(() => nomLienNotifications(this.nonLues()));

  constructor(private auth: AuthRepository, private router: Router) {
    this.nom     = this.auth.getCurrentUser()?.nom ?? '';
    this.initial = this.nom[0]?.toUpperCase() ?? 'P';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
