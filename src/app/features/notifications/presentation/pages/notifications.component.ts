import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../../../core/http/api.service';

interface Notification {
  id: string;
  titre: string;
  message: string;
  lue: boolean;
  createdAt: string;
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatSnackBarModule,
  ],
  template: `
    <div class="nt">

      <!-- ── En-tête ──────────────────────────────────────────────── -->
      <div class="nt__header">
        <div>
          <h1 class="nt__title">Notifications</h1>
          <p class="nt__sub">
            <span *ngIf="nonLues > 0" class="nt__badge">{{ nonLues }} non lue(s)</span>
            <span *ngIf="nonLues === 0">Tout est à jour</span>
          </p>
        </div>
        <button
          *ngIf="nonLues > 0"
          mat-flat-button
          class="nt__btn-read-all"
          (click)="lireTout()"
          [disabled]="markingAll"
        >
          <mat-spinner *ngIf="markingAll" diameter="16"></mat-spinner>
          <mat-icon *ngIf="!markingAll">done_all</mat-icon>
          <span>Tout marquer comme lu</span>
        </button>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="nt__loader">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <!-- Empty -->
      <div *ngIf="!loading && notifications.length === 0" class="nt__empty">
        <div class="nt__empty-icon">
          <mat-icon>notifications_none</mat-icon>
        </div>
        <p class="nt__empty-title">Aucune notification</p>
        <p class="nt__empty-sub">Vos nouvelles notifications apparaîtront ici</p>
      </div>

      <!-- Liste -->
      <div *ngIf="!loading && notifications.length > 0" class="nt__list">
        <div
          *ngFor="let n of notifications"
          class="nt__item"
          [class.nt__item--unread]="!n.lue"
          (click)="marquerLue(n)"
        >
          <!-- Icône -->
          <div class="nt__item-icon" [class.nt__item-icon--unread]="!n.lue">
            <mat-icon>{{ !n.lue ? 'notifications_active' : 'notifications' }}</mat-icon>
          </div>

          <!-- Contenu -->
          <div class="nt__item-body">
            <p class="nt__item-titre">{{ n.titre }}</p>
            <p class="nt__item-msg">{{ n.message }}</p>
            <p class="nt__item-date">
              <mat-icon>schedule</mat-icon>
              {{ formatDate(n.createdAt) }}
            </p>
          </div>

          <!-- Indicateur non-lu -->
          <div *ngIf="!n.lue" class="nt__dot"></div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      --brand: var(--k-primary-500);
      --brand-dk: var(--k-primary-600);
      display: block;
      padding: 32px 40px;
      font-family: var(--fb);
    }

    /* ── Header ────────────────────────────────────────────────── */
    .nt__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 28px;
    }
    .nt__title {
      font-family: var(--fd);
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      margin: 0 0 6px;
    }
    .nt__sub {
      font-family: var(--fb);
      font-size: 14px;
      color: var(--k-text-3);
      margin: 0;
    }
    .nt__badge {
      display: inline-flex;
      align-items: center;
      background: rgba(var(--k-primary-rgb), 0.12);
      color: var(--brand);
      font-family: var(--fb);
      font-size: 13px;
      font-weight: 700;
      padding: 3px 12px;
      border-radius: 20px;
      border: 1px solid rgba(var(--k-primary-rgb), 0.22);
    }

    .nt__btn-read-all {
      font-family: var(--fb) !important;
      font-size: 13px !important;
      font-weight: 700 !important;
      height: 40px !important;
      border-radius: 11px !important;
      background: var(--k-inverse) !important;
      color: var(--k-on-inverse) !important;
      display: flex !important;
      align-items: center !important;
      gap: 6px;
    }
    .nt__btn-read-all mat-icon {
      font-size: 17px !important;
      width: 17px !important;
      height: 17px !important;
    }

    /* ── Loader / Empty ─────────────────────────────────────────── */
    .nt__loader { display: flex; justify-content: center; padding: 64px; }
    .nt__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 80px 32px;
      text-align: center;
    }
    .nt__empty-icon {
      width: 80px; height: 80px;
      border-radius: 24px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 20px;
    }
    .nt__empty-icon mat-icon {
      font-size: 36px !important;
      width: 36px !important;
      height: 36px !important;
      color: var(--k-text-3);
    }
    .nt__empty-title {
      font-family: var(--fd);
      font-size: 18px;
      font-weight: 700;
      color: var(--k-text-strong);
      margin: 0 0 8px;
    }
    .nt__empty-sub { font-family: var(--fb); font-size: 14px; color: var(--k-text-3); margin: 0; }

    /* ── Liste ──────────────────────────────────────────────────── */
    .nt__list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-width: 780px;
    }

    .nt__item {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      background: var(--k-card);
      border-radius: 16px;
      border: 1px solid var(--k-card-border);
      padding: 16px 20px;
      cursor: pointer;
      transition: box-shadow 0.18s ease, transform 0.18s ease;
      position: relative;
    }
    .nt__item:hover {
      box-shadow: 0 6px 20px rgba(var(--k-shadow-rgb), 0.07);
      transform: translateY(-1px);
    }
    .nt__item--unread {
      background: var(--k-card-highlight);
      border-color: rgba(var(--k-primary-rgb), 0.20);
      border-left: 3px solid var(--brand);
    }

    /* Icon */
    .nt__item-icon {
      width: 42px; height: 42px;
      border-radius: 12px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .nt__item-icon mat-icon {
      font-size: 20px !important;
      width: 20px !important;
      height: 20px !important;
      color: var(--k-text-3);
    }
    .nt__item-icon--unread {
      background: rgba(var(--k-primary-rgb), 0.10);
    }
    .nt__item-icon--unread mat-icon { color: var(--brand); }

    /* Body */
    .nt__item-body { flex: 1; min-width: 0; }
    .nt__item-titre {
      font-family: var(--fd);
      font-size: 14px;
      font-weight: 700;
      color: var(--k-text-strong);
      margin: 0 0 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .nt__item--unread .nt__item-titre { color: var(--k-text-strong); }
    .nt__item-msg {
      font-family: var(--fb);
      font-size: 13px;
      color: var(--k-text-2);
      margin: 0 0 8px;
      line-height: 1.5;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .nt__item-date {
      display: flex;
      align-items: center;
      gap: 4px;
      font-family: var(--fb);
      font-size: 11px;
      color: var(--k-text-3);
      margin: 0;
    }
    .nt__item-date mat-icon {
      font-size: 12px !important;
      width: 12px !important;
      height: 12px !important;
    }

    /* Dot indicator */
    .nt__dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      background: var(--brand);
      flex-shrink: 0;
      margin-top: 4px;
      box-shadow: 0 0 6px rgba(var(--k-primary-rgb), 0.50);
    }

    @media (max-width: 640px) {
      :host { padding: 20px; }
    }
  `],
})
export class NotificationsComponent implements OnInit {
  notifications: Notification[] = [];
  loading = false;
  markingAll = false;
  nonLues = 0;

  constructor(
    private api: ApiService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void { this.charger(); }

  charger(): void {
    this.loading = true;
    this.api.get<Notification[]>('/notifications').subscribe({
      next: (data) => {
        this.notifications = data;
        this.nonLues = data.filter(n => !n.lue).length;
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  marquerLue(n: Notification): void {
    if (n.lue) return;
    this.api.put(`/notifications/${n.id}/lire`, {}).subscribe({
      next: () => {
        n.lue = true;
        this.nonLues = Math.max(0, this.nonLues - 1);
      },
    });
  }

  lireTout(): void {
    this.markingAll = true;
    this.api.put('/notifications/lire-toutes', {}).subscribe({
      next: () => {
        this.notifications.forEach(n => n.lue = true);
        this.nonLues = 0;
        this.markingAll = false;
        this.snackBar.open('Toutes les notifications sont marquées comme lues', 'OK', { duration: 3000 });
      },
      error: () => {
        this.markingAll = false;
        this.snackBar.open('Erreur', 'OK', { duration: 3000 });
      },
    });
  }

  formatDate(dateStr: string): string {
    const dt = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now.getTime() - dt.getTime()) / 1000);
    if (diff < 60) return 'à l\'instant';
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
    if (diff < 604800) return `il y a ${Math.floor(diff / 86400)} j`;
    return dt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
}
