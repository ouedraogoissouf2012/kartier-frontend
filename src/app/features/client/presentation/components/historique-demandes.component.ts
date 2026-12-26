import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { presentationCategorie } from '../../../../shared/categories/categorie-service';
import { suffixeStatut } from '../../../../shared/demandes/statut-demande';
import { DemandeClient, libelleStatutClient } from '../../domain/models/demande-client.model';
import { BilanDemandes, bilanDemandes, demandesCloses } from '../../domain/models/profil-client.model';

/**
 * Historique des demandes du client, sur son profil : bilan par grande étape, et ses dernières demandes closes
 * (terminées ou annulées), avec un lien vers la liste complète.
 */
@Component({
  selector: 'app-historique-demandes',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl class="hd__bilan">
      <div class="k-stat-card hd__stat">
        <dt class="k-stat-label">Demandes envoyées</dt>
        <dd class="k-stat-value">{{ bilan.total }}</dd>
      </div>
      <div class="k-stat-card hd__stat">
        <dt class="k-stat-label">En attente ou en cours</dt>
        <dd class="k-stat-value">{{ bilan.actives }}</dd>
      </div>
      <div class="k-stat-card hd__stat">
        <dt class="k-stat-label">Terminées</dt>
        <dd class="k-stat-value">{{ bilan.terminees }}</dd>
      </div>
      <div class="k-stat-card hd__stat">
        <dt class="k-stat-label">Annulées</dt>
        <dd class="k-stat-value">{{ bilan.annulees }}</dd>
      </div>
    </dl>

    <ng-container *ngIf="bilan.total > 0; else aucune">
      <h3 class="hd__sous-titre">Dernières demandes closes</h3>
      <ul *ngIf="closes.length > 0; else aucuneClose" class="hd__liste">
        <li *ngFor="let d of closes" class="hd__demande">
          <span class="hd__icone" aria-hidden="true">{{ emoji(d) }}</span>
          <span class="hd__infos">
            <span class="hd__titre">{{ d.titre }}</span>
            <span class="hd__meta">
              {{ d.prestataireNom ?? 'Sans prestataire désigné' }}
              <ng-container *ngIf="d.updatedAt"> · le <time [attr.datetime]="d.updatedAt">{{ d.updatedAt | date: 'dd/MM/yyyy' }}</time></ng-container>
            </span>
          </span>
          <span [class]="'k-chip hd__statut k-chip-' + suffixe(d)">{{ statut(d) }}</span>
        </li>
      </ul>
      <ng-template #aucuneClose>
        <p class="hd__texte">Aucune demande terminée ou annulée pour l’instant.</p>
      </ng-template>
      <a routerLink="/client/demandes" class="hd__lien">
        Voir toutes mes demandes <mat-icon aria-hidden="true">arrow_forward</mat-icon>
      </a>
    </ng-container>
    <ng-template #aucune>
      <p class="hd__texte">Vous n’avez encore envoyé aucune demande.</p>
      <a routerLink="/client/recherche" class="hd__lien">
        Trouver un prestataire <mat-icon aria-hidden="true">arrow_forward</mat-icon>
      </a>
    </ng-template>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 14px; }
    .hd__bilan { margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .hd__stat { padding: 14px; gap: 6px; }
    .hd__stat dd { margin: 0; font-family: var(--fd, sans-serif); font-size: 26px; }
    .hd__stat dt { order: 2; }
    .hd__sous-titre { margin: 6px 0 0; font-size: 14px; font-weight: 700; color: var(--k-text-strong); }
    .hd__liste { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .hd__demande {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 12px; border-radius: 12px; background: var(--k-fill-2); border: 1px solid var(--k-divider);
    }
    .hd__icone { font-size: 20px; flex-shrink: 0; }
    .hd__infos { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .hd__titre { font-size: 13px; font-weight: 700; color: var(--k-text-strong); overflow-wrap: anywhere; }
    .hd__meta { font-size: 12px; color: var(--k-text-2); overflow-wrap: anywhere; }
    .hd__statut { flex-shrink: 0; }
    .hd__texte { margin: 0; font-size: 13px; color: var(--k-text-2); }
    .hd__lien {
      align-self: flex-start;
      display: inline-flex; align-items: center; gap: 4px;
      font-size: 13px; font-weight: 700; text-decoration: none;
      color: var(--k-on-primary-tint-2);
      border-radius: 6px;
    }
    .hd__lien:hover { text-decoration: underline; }
    .hd__lien:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .hd__lien mat-icon { font-size: 16px; width: 16px; height: 16px; }

    @media (min-width: 520px) {
      .hd__bilan { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
  `],
})
export class HistoriqueDemandesComponent {
  @Input({ required: true }) demandes: readonly DemandeClient[] = [];

  get bilan(): BilanDemandes {
    return bilanDemandes(this.demandes);
  }

  get closes(): readonly DemandeClient[] {
    return demandesCloses(this.demandes);
  }

  emoji(demande: DemandeClient): string {
    return presentationCategorie(demande.categorie).emoji;
  }

  suffixe(demande: DemandeClient): string {
    return suffixeStatut(demande.statut);
  }

  statut(demande: DemandeClient): string {
    return libelleStatutClient(demande.statut);
  }
}
