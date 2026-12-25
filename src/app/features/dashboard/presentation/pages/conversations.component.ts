import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { ApiService } from '../../../../core/http/api.service';

interface MessageSummary {
  id: string;
  auteurNom: string;
  contenu: string;
  createdAt: string;
}

interface ConversationSummary {
  id: string;
  clientNom: string;
  prestataireNom: string;
  dernierMessage?: MessageSummary;
  createdAt: string;
}

@Component({
  selector: 'app-conversations',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatChipsModule,
  ],
  template: `
    <h2>Suivi des conversations</h2>

    <div *ngIf="loading" class="center">
      <mat-spinner diameter="48"></mat-spinner>
    </div>

    <table *ngIf="!loading" mat-table [dataSource]="conversations" class="full-width">

      <ng-container matColumnDef="client">
        <th mat-header-cell *matHeaderCellDef>Client</th>
        <td mat-cell *matCellDef="let c">{{ c.clientNom }}</td>
      </ng-container>

      <ng-container matColumnDef="prestataire">
        <th mat-header-cell *matHeaderCellDef>Prestataire</th>
        <td mat-cell *matCellDef="let c">{{ c.prestataireNom }}</td>
      </ng-container>

      <ng-container matColumnDef="dernierMessage">
        <th mat-header-cell *matHeaderCellDef>Dernier message</th>
        <td mat-cell *matCellDef="let c">
          <span *ngIf="c.dernierMessage; else aucun">
            <strong>{{ c.dernierMessage.auteurNom }}</strong> :
            {{ c.dernierMessage.contenu | slice:0:60 }}
            <span *ngIf="c.dernierMessage.contenu.length > 60">...</span>
          </span>
          <ng-template #aucun>
            <span class="aucun">Aucun message</span>
          </ng-template>
        </td>
      </ng-container>

      <ng-container matColumnDef="date">
        <th mat-header-cell *matHeaderCellDef>Créée le</th>
        <td mat-cell *matCellDef="let c">
          {{ c.createdAt | date:'dd/MM/yyyy HH:mm' }}
        </td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"></tr>
    </table>

    <p *ngIf="!loading && conversations.length === 0" class="empty">
      Aucune conversation pour le moment.
    </p>
  `,
  styles: [`
    .full-width { width: 100%; }
    .center { display:flex; justify-content:center; padding:48px; }
    .empty { text-align:center; color: var(--k-text-3); padding:32px; }
    .aucun { color: var(--k-text-3); }
    h2 { margin-bottom: 24px; }
  `],
})
export class ConversationsComponent implements OnInit {
  conversations: ConversationSummary[] = [];
  loading = false;
  columns = ['client', 'prestataire', 'dernierMessage', 'date'];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    // L'admin voit toutes les conversations via un endpoint dédié
    // Pour l'instant on utilise le même endpoint (à adapter côté backend si besoin)
    this.loading = true;
    this.api.get<ConversationSummary[]>('/chat/conversations').subscribe({
      next: (data) => { this.conversations = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }
}
