import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet],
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

          <a routerLink="/client/notifications" routerLinkActive="cd-nav-item--active" class="cd-nav-item">
            <div class="cd-nav-icon"><mat-icon>notifications_none</mat-icon></div>
            <span>Notifications</span>
          </a>
        </nav>

        <!-- Footer utilisateur -->
        <div class="cd-footer">
          <div class="cd-user">
            <div class="cd-avatar">{{ initial }}</div>
            <div class="cd-user-info">
              <span class="cd-user-name">{{ nom }}</span>
              <span class="cd-user-badge">Client</span>
            </div>
          </div>
          <button mat-icon-button class="cd-logout" (click)="logout()" title="Déconnexion">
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
      --navy: #0D0D1A;
      --brand: #E07B39;
      --brand-dk: #C0622A;
      --accent: #7DA87B;
    }

    .cd-shell {
      display: flex;
      height: 100vh;
      background: #F7F4F0;
      font-family: var(--fb);
    }

    /* ── Sidebar ────────────────────────────────────────────────── */
    .cd-sidebar {
      width: 264px;
      flex-shrink: 0;
      background: var(--navy);
      display: flex;
      flex-direction: column;
      box-shadow: 4px 0 32px rgba(0,0,0,0.25);
      z-index: 20;
    }

    /* Brand */
    .cd-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 24px 20px;
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .cd-brand-icon {
      width: 42px; height: 42px;
      border-radius: 13px;
      background: linear-gradient(135deg, var(--brand), var(--brand-dk));
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(224,123,57,0.35);
    }
    .cd-brand-icon mat-icon {
      color: white;
      font-size: 22px !important;
      width: 22px !important; height: 22px !important;
    }
    .cd-brand-text { min-width: 0; }
    .cd-brand-name {
      display: block;
      font-family: var(--fd);
      font-size: 16px;
      font-weight: 700;
      color: white;
      letter-spacing: -0.02em;
    }
    .cd-brand-role {
      display: block;
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 600;
      color: var(--accent);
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
      color: rgba(255,255,255,0.25);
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
      color: rgba(255,255,255,0.5);
      font-family: var(--fb);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      transition: all 0.18s ease;
    }
    .cd-nav-item:hover {
      background: rgba(255,255,255,0.06);
      color: rgba(255,255,255,0.85);
    }
    .cd-nav-item--active {
      background: rgba(224,123,57,0.12) !important;
      color: var(--brand) !important;
      font-weight: 600;
    }
    .cd-nav-item--active .cd-nav-icon { background: rgba(224,123,57,0.18) !important; }
    .cd-nav-item--active .cd-nav-icon mat-icon { color: var(--brand) !important; }

    .cd-nav-icon {
      width: 34px; height: 34px;
      border-radius: 9px;
      background: rgba(255,255,255,0.05);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: background 0.18s;
    }
    .cd-nav-icon mat-icon {
      font-size: 18px !important;
      width: 18px !important; height: 18px !important;
      color: rgba(255,255,255,0.45);
      transition: color 0.18s;
    }
    .cd-nav-item:hover .cd-nav-icon { background: rgba(255,255,255,0.08); }
    .cd-nav-item:hover .cd-nav-icon mat-icon { color: rgba(255,255,255,0.80); }

    /* Footer */
    .cd-footer {
      padding: 14px 12px;
      border-top: 1px solid rgba(255,255,255,0.06);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .cd-user { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .cd-avatar {
      width: 36px; height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, var(--accent), #5A8A58);
      color: white;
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
      color: white;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cd-user-badge {
      font-family: var(--fb);
      font-size: 10px;
      font-weight: 600;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .cd-logout {
      color: rgba(255,255,255,0.3) !important;
      transition: color 0.18s !important;
    }
    .cd-logout:hover { color: rgba(255,255,255,0.80) !important; }

    /* ── Contenu ─────────────────────────────────────────────────── */
    .cd-main {
      flex: 1;
      overflow-y: auto;
      background: #F7F4F0;
    }
  `],
})
export class ClientDashboardComponent {
  nom: string;
  initial: string;

  constructor(private auth: AuthRepository, private router: Router) {
    this.nom     = this.auth.getCurrentUser()?.nom ?? '';
    this.initial = this.nom[0]?.toUpperCase() ?? 'C';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
