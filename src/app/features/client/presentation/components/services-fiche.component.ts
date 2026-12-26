import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { disponiblesDabord } from '../../../../shared/services-publies/disponibilite';
import { libelleTarif } from '../../../../shared/format/montant-fcfa';
import { ServiceFiche } from '../../domain/models/fiche-prestataire.model';

/**
 * Services publiés par un prestataire, sur sa fiche publique : disponibles d'abord, aux couleurs de leur catégorie,
 * avec leur tarif (ou « À discuter ») et leur disponibilité dite en toutes lettres.
 */
@Component({
  selector: 'app-services-fiche',
  standalone: true,
  imports: [NgFor, NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul *ngIf="services.length > 0; else aucun" class="sf">
      <li *ngFor="let s of tries" [class]="'sf__service ' + categorie(s).classe">
        <span class="sf__emoji" aria-hidden="true">{{ categorie(s).emoji }}</span>
        <span class="sf__texte">
          <span class="sf__titre">{{ s.titre }}</span>
          <span class="sf__detail">{{ categorie(s).libelle }} · {{ tarif(s) }}</span>
          <span *ngIf="s.description" class="sf__description">{{ s.description }}</span>
        </span>
        <span class="k-chip sf__dispo" [class.sf__dispo--non]="!s.disponible">
          {{ s.disponible ? 'Disponible' : 'Indisponible pour le moment' }}
        </span>
      </li>
    </ul>
    <ng-template #aucun><p class="sf__vide">Aucun service publié pour le moment.</p></ng-template>
  `,
  styles: [`
    :host { display: block; }
    .sf { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .sf__service {
      display: flex; align-items: flex-start; flex-wrap: wrap; gap: 10px 12px;
      padding: 12px 14px; border-radius: 14px;
      border: 1px solid var(--k-card-border);
      border-left: 4px solid var(--k-cat);
    }
    .sf__emoji {
      width: 40px; height: 40px; flex-shrink: 0; border-radius: 12px;
      display: flex; align-items: center; justify-content: center; font-size: 20px;
      background: var(--k-cat-bg);
    }
    .sf__texte { flex: 1 1 180px; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .sf__titre { font-size: 14px; font-weight: 700; color: var(--k-text-strong); overflow-wrap: anywhere; }
    .sf__detail { font-size: 12px; color: var(--k-text-2); }
    .sf__description {
      margin-top: 4px; font-size: 13px; line-height: 1.5; color: var(--k-text-2); overflow-wrap: anywhere;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .sf__dispo { flex-shrink: 0; padding: 2px 10px; font-size: 11px; background: var(--k-success-bg); color: var(--k-success-text); }
    .sf__dispo--non { background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .sf__vide { margin: 0; font-size: 14px; color: var(--k-text-2); }
  `],
})
export class ServicesFicheComponent {
  @Input({ required: true }) services: readonly ServiceFiche[] = [];

  get tries(): readonly ServiceFiche[] {
    return disponiblesDabord(this.services);
  }

  categorie(service: ServiceFiche): PresentationCategorie {
    return presentationCategorie(service.categorie);
  }

  tarif(service: ServiceFiche): string {
    return libelleTarif(service.tarif);
  }
}
