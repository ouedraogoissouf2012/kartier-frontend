import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-icon"><mat-icon>location_city</mat-icon></div>
          <div>
            <div class="brand-name">Kartier</div>
            <div class="brand-role">Administration</div>
          </div>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/dashboard/home" routerLinkActive="active" class="nav-item">
            <mat-icon>dashboard</mat-icon><span>Tableau de bord</span>
          </a>
          <a routerLink="/dashboard/users" routerLinkActive="active" class="nav-item">
            <mat-icon>group</mat-icon><span>Utilisateurs</span>
          </a>
          <a routerLink="/dashboard/services" routerLinkActive="active" class="nav-item">
            <mat-icon>home_repair_service</mat-icon><span>Services</span>
          </a>
          <a routerLink="/dashboard/conversations" routerLinkActive="active" class="nav-item">
            <mat-icon>forum</mat-icon><span>Conversations</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-pill">
            <div class="user-avatar">{{ initial }}</div>
            <div class="user-info">
              <span class="user-name">{{ nom }}</span>
              <span class="user-role-label">Admin</span>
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
      width: 256px; flex-shrink: 0; background: #0f172a;
      display: flex; flex-direction: column;
      box-shadow: 4px 0 24px rgba(0,0,0,0.2);
    }
    .sidebar-brand {
      display: flex; align-items: center; gap: 14px;
      padding: 24px 20px; border-bottom: 1px solid rgba(255,255,255,0.07); margin-bottom: 8px;
    }
    .brand-icon {
      width: 44px; height: 44px; border-radius: 14px; flex-shrink: 0;
      background: linear-gradient(135deg, var(--k-primary-600), var(--k-primary-500));
      display: flex; align-items: center; justify-content: center;
    }
    .brand-icon mat-icon { color: white; font-size: 22px !important; width: 22px !important; height: 22px !important; }
    .brand-name { font-size: 16px; font-weight: 700; color: white; }
    .brand-role { font-size: 11px; color: rgba(255,255,255,0.35); text-transform: uppercase; letter-spacing: 0.06em; margin-top: 2px; }
    .sidebar-nav { flex: 1; padding: 8px 12px; display: flex; flex-direction: column; gap: 2px; }
    .nav-item {
      display: flex; align-items: center; gap: 12px; padding: 11px 16px;
      border-radius: 10px; color: rgba(255,255,255,0.5); font-size: 14px; font-weight: 500;
      text-decoration: none; transition: all 0.2s;
    }
    .nav-item mat-icon { font-size: 20px !important; width: 20px !important; height: 20px !important; }
    .nav-item:hover { background: rgba(255,255,255,0.07); color: rgba(255,255,255,0.85); }
    .nav-item.active { background: rgba(224,123,57,0.2); color: var(--k-primary-300); font-weight: 600; }
    .sidebar-footer {
      padding: 16px 12px; border-top: 1px solid rgba(255,255,255,0.07);
      display: flex; align-items: center; gap: 8px;
    }
    .user-pill { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .user-avatar {
      width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0;
      background: linear-gradient(135deg, var(--k-primary-600), var(--k-primary-500));
      color: white; font-weight: 700; font-size: 14px;
      display: flex; align-items: center; justify-content: center;
    }
    .user-info { min-width: 0; }
    .user-name { display: block; font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.9); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-role-label { font-size: 11px; color: rgba(255,255,255,0.35); }
    .logout-btn { color: rgba(255,255,255,0.35) !important; }
    .logout-btn:hover { color: rgba(255,255,255,0.7) !important; }
    .main-content { flex: 1; overflow-y: auto; padding: 40px; }
  `],
})
export class DashboardComponent {
  nom: string; initial: string;
  constructor(private auth: AuthRepository, private router: Router) {
    this.nom = this.auth.getCurrentUser()?.nom ?? 'Admin';
    this.initial = this.nom[0]?.toUpperCase() ?? 'A';
  }
  logout(): void { this.auth.logout(); this.router.navigate(['/auth/login']); }
}
