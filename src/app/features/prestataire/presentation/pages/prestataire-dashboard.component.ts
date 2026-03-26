import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';

@Component({
  selector: 'app-prestataire-dashboard',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-icon"><mat-icon>location_city</mat-icon></div>
          <div>
            <div class="brand-name">Kartier</div>
            <div class="brand-role">Espace Prestataire</div>
          </div>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/prestataire/profil" routerLinkActive="active" class="nav-item">
            <mat-icon>person_outline</mat-icon><span>Mon profil</span>
          </a>
          <a routerLink="/prestataire/services" routerLinkActive="active" class="nav-item">
            <mat-icon>home_repair_service</mat-icon><span>Mes services</span>
          </a>
          <a routerLink="/prestataire/demandes" routerLinkActive="active" class="nav-item">
            <mat-icon>inbox</mat-icon><span>Demandes reçues</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-pill">
            <div class="user-avatar">{{ initial }}</div>
            <div class="user-info">
              <span class="user-name">{{ nom }}</span>
              <span class="user-role-label">Prestataire</span>
            </div>
          </div>
          <button mat-icon-button class="logout-btn" (click)="logout()" title="Déconnexion">
            <mat-icon>logout</mat-icon>
          </button>
        </div>
      </aside>

      <main class="main-content"><router-outlet></router-outlet></main>
    </div>
  `,
  styles: [`
    .shell { display: flex; height: 100vh; background: var(--k-bg); }
    .sidebar {
      width: 256px; flex-shrink: 0;
      background: linear-gradient(180deg, #064e3b 0%, #065f46 100%);
      display: flex; flex-direction: column;
      box-shadow: 4px 0 24px rgba(6,78,59,0.3);
    }
    .sidebar-brand {
      display: flex; align-items: center; gap: 14px;
      padding: 24px 20px; border-bottom: 1px solid rgba(255,255,255,0.1); margin-bottom: 8px;
    }
    .brand-icon {
      width: 44px; height: 44px; border-radius: 14px; flex-shrink: 0;
      background: rgba(255,255,255,0.15); backdrop-filter: blur(8px);
      display: flex; align-items: center; justify-content: center;
    }
    .brand-icon mat-icon { color: white; font-size: 22px !important; width: 22px !important; height: 22px !important; }
    .brand-name { font-size: 16px; font-weight: 700; color: white; }
    .brand-role { font-size: 11px; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.06em; margin-top: 2px; }
    .sidebar-nav { flex: 1; padding: 8px 12px; display: flex; flex-direction: column; gap: 2px; }
    .nav-item {
      display: flex; align-items: center; gap: 12px; padding: 11px 16px;
      border-radius: 10px; color: rgba(255,255,255,0.6); font-size: 14px; font-weight: 500;
      text-decoration: none; transition: all 0.2s;
    }
    .nav-item mat-icon { font-size: 20px !important; width: 20px !important; height: 20px !important; }
    .nav-item:hover { background: rgba(255,255,255,0.1); color: white; }
    .nav-item.active { background: rgba(255,255,255,0.18); color: white; font-weight: 600; }
    .sidebar-footer {
      padding: 16px 12px; border-top: 1px solid rgba(255,255,255,0.1);
      display: flex; align-items: center; gap: 8px;
    }
    .user-pill { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .user-avatar {
      width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0;
      background: rgba(255,255,255,0.2);
      color: white; font-weight: 700; font-size: 14px;
      display: flex; align-items: center; justify-content: center;
    }
    .user-info { min-width: 0; }
    .user-name { display: block; font-size: 13px; font-weight: 600; color: white; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-role-label { font-size: 11px; color: rgba(255,255,255,0.45); }
    .logout-btn { color: rgba(255,255,255,0.45) !important; }
    .logout-btn:hover { color: white !important; }
    .main-content { flex: 1; overflow-y: auto; padding: 40px; }
  `],
})
export class PrestataireDashboardComponent {
  nom: string; initial: string;
  constructor(private auth: AuthRepository, private router: Router) {
    this.nom = this.auth.getCurrentUser()?.nom ?? '';
    this.initial = this.nom[0]?.toUpperCase() ?? 'P';
  }
  logout(): void { this.auth.logout(); this.router.navigate(['/auth/login']); }
}
