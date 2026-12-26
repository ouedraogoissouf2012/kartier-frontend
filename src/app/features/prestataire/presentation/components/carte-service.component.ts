import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { formaterFcfa } from '../../../../shared/format/montant-fcfa';
import { ServicePrestataire } from '../../domain/models/profil-prestataire.model';

/** Tarif horaire affiché sur une carte de service ; sans tarif, le prix se discute avec le client. */
export function libelleTarif(tarif: number | null): string {
  return tarif === null ? 'À discuter' : `${formaterFcfa(tarif)}\u00A0/\u00A0h`;
}

/** Carte d'un service publié, aux couleurs de sa catégorie (`.k-cat-*` du design system). */
@Component({
  selector: 'app-carte-service',
  standalone: true,
  imports: [NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="cs" [class]="'cs ' + categorie.classe">
      <div class="cs__tete">
        <div class="cs__icone" aria-hidden="true">{{ categorie.emoji }}</div>
        <div class="cs__meta">
          <h3 class="cs__titre">{{ service.titre }}</h3>
          <span class="k-chip k-chip-categorie cs__categorie">{{ categorie.libelle }}</span>
        </div>
        <span class="cs__tarif">{{ tarif }}</span>
      </div>
      <p *ngIf="service.description" class="cs__description">{{ service.description }}</p>
      <p class="cs__dispo" [class.cs__dispo--non]="!service.disponible">
        <span class="cs__pastille" aria-hidden="true"></span>
        {{ service.disponible ? 'Disponible' : 'Indisponible' }}
      </p>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .cs {
      height: 100%;
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 18px 20px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-top: 4px solid var(--k-cat);
      border-radius: 18px;
      transition: box-shadow 0.2s, transform 0.2s;
    }
    .cs:hover { box-shadow: 0 8px 24px rgba(var(--k-shadow-rgb), 0.08); transform: translateY(-1px); }
    .cs__tete { display: flex; align-items: flex-start; gap: 12px; }
    .cs__icone {
      width: 44px; height: 44px; flex-shrink: 0;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-size: 22px;
      background: var(--k-cat-bg);
    }
    .cs__meta { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
    .cs__titre {
      margin: 0;
      font-family: var(--fd);
      font-size: 15px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .cs__categorie { font-size: 11px; padding: 2px 10px; }
    .cs__tarif {
      flex-shrink: 0;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
      color: var(--k-on-primary-tint-2);
      background: var(--k-primary-50);
      border-radius: 8px;
      padding: 4px 10px;
    }
    .cs__description {
      margin: 0;
      font-size: 13px;
      line-height: 1.5;
      color: var(--k-text-2);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .cs__dispo {
      margin: auto 0 0;
      display: flex; align-items: center; gap: 6px;
      font-size: 12px; font-weight: 600;
      color: var(--k-text-2);
    }
    .cs__pastille { width: 8px; height: 8px; border-radius: 50%; background: var(--k-disponible); }
    .cs__dispo--non .cs__pastille { background: var(--k-neutral); }
  `],
})
export class CarteServiceComponent {
  @Input({ required: true }) service!: ServicePrestataire;

  get categorie(): PresentationCategorie {
    return presentationCategorie(this.service.categorie);
  }

  get tarif(): string {
    return libelleTarif(this.service.tarif);
  }
}
