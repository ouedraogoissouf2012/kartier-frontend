import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../../../../core/http/api.service';

interface AdminStats {
  totalUsers: number; totalPrestataires: number;
  totalClients: number; totalServices: number; totalDemandes: number;
}

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="k-animate">
      <div class="k-page-header">
        <div>
          <h1 class="k-page-title">Tableau de bord</h1>
          <p class="k-page-subtitle">Vue d'ensemble de la plateforme Kartier</p>
        </div>
      </div>

      <div *ngIf="!stats" class="k-center" style="padding:64px">
        <mat-spinner diameter="48"></mat-spinner>
      </div>

      <div *ngIf="stats" class="stats-grid">
        <div class="stat-tile" style="--c:var(--k-primary-600); --c-light:var(--k-primary-50)">
          <div class="stat-icon-wrap"><mat-icon>group</mat-icon></div>
          <div class="stat-value">{{ stats.totalUsers }}</div>
          <div class="stat-label">Utilisateurs total</div>
          <div class="stat-trend">Plateforme</div>
        </div>
        <div class="stat-tile" style="--c:var(--k-info-strong); --c-light:var(--k-info-bg)">
          <div class="stat-icon-wrap"><mat-icon>handyman</mat-icon></div>
          <div class="stat-value">{{ stats.totalPrestataires }}</div>
          <div class="stat-label">Prestataires</div>
          <div class="stat-trend">Actifs</div>
        </div>
        <div class="stat-tile" style="--c:var(--k-violet-strong); --c-light:var(--k-vitrine-tuile-violet)">
          <div class="stat-icon-wrap"><mat-icon>person</mat-icon></div>
          <div class="stat-value">{{ stats.totalClients }}</div>
          <div class="stat-label">Clients</div>
          <div class="stat-trend">Inscrits</div>
        </div>
        <div class="stat-tile" style="--c:var(--k-amber-strong); --c-light:var(--k-warning-bg)">
          <div class="stat-icon-wrap"><mat-icon>home_repair_service</mat-icon></div>
          <div class="stat-value">{{ stats.totalServices }}</div>
          <div class="stat-label">Services publiés</div>
          <div class="stat-trend">En ligne</div>
        </div>
        <div class="stat-tile" style="--c:var(--k-danger); --c-light:var(--k-danger-bg)">
          <div class="stat-icon-wrap"><mat-icon>assignment</mat-icon></div>
          <div class="stat-value">{{ stats.totalDemandes }}</div>
          <div class="stat-label">Demandes</div>
          <div class="stat-trend">Toutes</div>
        </div>
      </div>

      <!-- Conseil rapide -->
      <div *ngIf="stats" class="tip-card">
        <div class="tip-icon"><mat-icon>tips_and_updates</mat-icon></div>
        <div>
          <div class="tip-title">Conseil administrateur</div>
          <div class="tip-text">
            Vérifiez régulièrement les nouveaux prestataires. Les badges de vérification augmentent le taux de conversion.
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 32px;
    }
    .stat-tile {
      background: var(--k-card);
      border-radius: 20px;
      padding: 24px;
      border: 1px solid var(--k-card-border);
      box-shadow: 0 2px 8px rgba(var(--k-shadow-rgb), 0.06);
      transition: all 0.2s;
      position: relative;
      overflow: hidden;
    }
    .stat-tile::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0; height: 3px;
      background: var(--c);
      border-radius: 20px 20px 0 0;
    }
    .stat-tile:hover { transform: translateY(-3px); box-shadow: 0 8px 24px rgba(var(--k-shadow-rgb), 0.12); }
    .stat-icon-wrap {
      width: 48px; height: 48px; border-radius: 14px;
      background: var(--c-light); margin-bottom: 16px;
      display: flex; align-items: center; justify-content: center;
    }
    .stat-icon-wrap mat-icon { color: var(--c); font-size: 22px !important; width: 22px !important; height: 22px !important; }
    .stat-value { font-size: 36px; font-weight: 800; color: var(--k-text-strong); letter-spacing: -0.04em; line-height: 1; margin-bottom: 4px; }
    .stat-label { font-size: 14px; font-weight: 600; color: var(--k-text-2); }
    .stat-trend { font-size: 12px; color: var(--k-text-3); margin-top: 4px; }

    .tip-card {
      display: flex; align-items: flex-start; gap: 16px;
      background: linear-gradient(135deg, var(--k-primary-50), var(--k-bg));
      border: 1px solid var(--k-border);
      border-radius: 16px; padding: 20px 24px;
    }
    .tip-icon {
      width: 44px; height: 44px; border-radius: 12px;
      background: var(--k-primary-600); display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .tip-icon mat-icon { color: var(--k-on-primary); }
    .tip-title { font-weight: 700; font-size: 15px; color: var(--k-on-primary-tint); margin-bottom: 4px; }
    .tip-text { font-size: 14px; color: var(--k-on-primary-tint-2); line-height: 1.5; }
  `],
})
export class DashboardHomeComponent implements OnInit {
  stats: AdminStats | null = null;
  constructor(private api: ApiService) {}
  ngOnInit() { this.api.get<AdminStats>('/admin/stats').subscribe({ next: (d) => this.stats = d }); }
}
