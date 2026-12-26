import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { AvisRecu } from '../../domain/models/profil-client.model';

const ETOILES = [1, 2, 3, 4, 5] as const;

/**
 * Avis des prestataires sur le client (revue en double aveugle, backend #7) : seuls les avis déjà révélés existent
 * côté API ; un avis encore caché n'apparaît nulle part, et le texte l'explique.
 */
@Component({
  selector: 'app-avis-recus',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul *ngIf="avis.length > 0; else aucun" class="ar">
      <li *ngFor="let a of avis" class="ar__avis">
        <div class="ar__tete">
          <span class="ar__etoiles" role="img" [attr.aria-label]="'Note : ' + a.note + ' sur 5'">
            <mat-icon *ngFor="let e of etoiles" aria-hidden="true" class="ar__etoile" [class.ar__etoile--pleine]="e <= a.note">star</mat-icon>
          </span>
          <span class="ar__auteur">{{ a.evaluateurNom }}</span>
          <time class="ar__date" [attr.datetime]="a.createdAt">{{ a.createdAt | date: 'dd/MM/yyyy' }}</time>
        </div>
        <p *ngIf="a.commentaire" class="ar__commentaire">{{ a.commentaire }}</p>
      </li>
    </ul>
    <ng-template #aucun>
      <p class="ar__vide">
        Aucun avis pour l’instant. Après une prestation terminée, le prestataire peut vous noter : son avis apparaît
        ici une fois révélé (quand vous avez noté vous aussi, ou au plus tard 72 h après la fin de la prestation).
      </p>
    </ng-template>
  `,
  styles: [`
    :host { display: block; }
    .ar { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .ar__avis { padding: 12px 14px; border-radius: 12px; background: var(--k-fill-2); border: 1px solid var(--k-divider); }
    .ar__tete { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
    .ar__etoiles { display: inline-flex; gap: 1px; }
    .ar__etoile { font-size: 16px; width: 16px; height: 16px; color: var(--k-card-border); }
    .ar__etoile--pleine { color: var(--k-star); }
    .ar__auteur { font-size: 13px; font-weight: 700; color: var(--k-text-strong); }
    .ar__date { font-size: 12px; color: var(--k-text-2); margin-left: auto; }
    .ar__commentaire { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--k-text-strong); overflow-wrap: anywhere; }
    .ar__vide { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2); }
  `],
})
export class AvisRecusComponent {
  @Input({ required: true }) avis: readonly AvisRecu[] = [];

  readonly etoiles = ETOILES;
}
