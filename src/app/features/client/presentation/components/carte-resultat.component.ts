import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AvatarComponent } from '../../../../shared/avatar/avatar.component';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { libelleTarif } from '../../../../shared/format/montant-fcfa';
import { LIBELLE_COMPTE_VERIFIE } from '../../../../shared/trust-score/trust-score.model';
import {
  LigneExplication,
  ServiceTrouve,
  explicationClassement,
  libelleDistance,
  libelleScore,
} from '../../domain/models/service-trouve.model';

/**
 * Carte d'un résultat de recherche, aux couleurs de sa catégorie : prestataire (photo, compte vérifié, lien vers sa fiche
 * publique), service, tarif, distance, et pertinence avec son explication (score de matching du serveur, jamais
 * recalculé).
 */
@Component({
  selector: 'app-carte-resultat',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, MatButtonModule, MatIconModule, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="cr" [class]="'cr ' + categorie.classe" [attr.aria-labelledby]="'cr-titre-' + service.id">
      <header class="cr__prestataire">
        <app-avatar class="cr__avatar" [nom]="service.prestataireNom" [photoUrl]="service.prestatairePhotoUrl"></app-avatar>
        <div class="cr__identite">
          <p class="cr__nom">
            <a class="cr__lien-fiche" [routerLink]="['/client/prestataires', service.prestataireId]">{{ service.prestataireNom }}</a>
          </p>
          <p *ngIf="service.prestataireVerifie" class="cr__verifie">
            <mat-icon aria-hidden="true">verified</mat-icon>{{ libelleCompteVerifie }}
          </p>
        </div>
        <span class="cr__score"><span class="cr__masque">Pertinence : </span>{{ score }}</span>
      </header>

      <div class="cr__service">
        <span class="k-chip k-chip-categorie cr__categorie"><span aria-hidden="true">{{ categorie.emoji }}</span>{{ categorie.libelle }}</span>
        <h3 class="cr__titre" [id]="'cr-titre-' + service.id">{{ service.titre }}</h3>
        <p *ngIf="service.description" class="cr__description">{{ service.description }}</p>
      </div>

      <dl class="cr__faits">
        <div class="cr__fait">
          <dt><mat-icon aria-hidden="true">payments</mat-icon><span class="cr__masque">Tarif</span></dt>
          <dd class="cr__tarif">{{ tarif }}</dd>
        </div>
        <div *ngIf="distance" class="cr__fait">
          <dt><mat-icon aria-hidden="true">place</mat-icon><span class="cr__masque">Distance</span></dt>
          <dd>{{ distance }}</dd>
        </div>
      </dl>

      <details class="cr__pourquoi">
        <summary>Pourquoi ce classement ?</summary>
        <ul class="cr__explication">
          <li *ngFor="let ligne of explication" class="cr__ligne" [class.cr__ligne--neutre]="ligne.neutre">
            <span class="cr__ligne-libelle">{{ ligne.libelle }}</span>
            <span class="cr__ligne-fait">{{ ligne.fait }}</span>
            <span class="cr__ligne-points">{{ ligne.points }}</span>
          </li>
        </ul>
      </details>

      <button
        mat-flat-button
        type="button"
        class="k-btn-primary cr__demander"
        [attr.aria-label]="'Faire une demande à ' + service.prestataireNom + ' : ' + service.titre"
        (click)="demander.emit(service)"
      >
        <mat-icon aria-hidden="true">send</mat-icon>
        Faire une demande
      </button>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .cr {
      height: 100%;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 18px 20px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-top: 4px solid var(--k-cat);
      border-radius: 18px;
    }
    .cr__prestataire { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .cr__avatar {
      width: 44px; height: 44px; flex-shrink: 0;
      border-radius: 14px;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600));
      color: var(--k-on-primary);
      font-family: var(--fd, sans-serif);
      font-size: 16px;
      font-weight: 700;
    }
    .cr__identite { flex: 1; min-width: 0; }
    .cr__nom { margin: 0; font-size: 14px; font-weight: 700; color: var(--k-text-strong); }
    /* Lien vers la fiche publique : couleur de lien lisible (AA) et soulignement discret. L'ellipse est portée par le
       lien lui-même (et non par le paragraphe) pour que son contour de focus ne soit pas rogné ; la marge basse garde le
       soulignement dans la boîte du lien, que l'ellipse (overflow: hidden) rognerait sinon. */
    .cr__lien-fiche {
      display: inline-block; max-width: 100%; vertical-align: top;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      padding-bottom: 3px;
      color: var(--k-on-primary-tint-2);
      text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 2px;
      text-decoration-color: rgba(var(--k-primary-rgb), 0.45);
      border-radius: 4px;
    }
    .cr__lien-fiche:hover { text-decoration-color: currentColor; }
    .cr__lien-fiche:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .cr__verifie {
      margin: 2px 0 0; display: flex; align-items: center; gap: 4px;
      font-size: 12px; font-weight: 600; color: var(--k-success-text);
    }
    .cr__verifie mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .cr__score {
      flex-shrink: 0;
      padding: 4px 10px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
      color: var(--k-on-primary-tint-2);
      background: var(--k-primary-50);
    }

    .cr__service { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; }
    .cr__categorie { gap: 4px; font-size: 11px; padding: 2px 10px; }
    .cr__titre {
      margin: 0;
      font-family: var(--fd, sans-serif);
      font-size: 16px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .cr__description {
      margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2);
      display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
    }

    .cr__faits { margin: 0; display: flex; flex-wrap: wrap; gap: 8px 18px; }
    .cr__fait { display: flex; align-items: center; gap: 4px; font-size: 13px; color: var(--k-text-strong); }
    .cr__fait dt { display: flex; color: var(--k-text-2); }
    .cr__fait dt mat-icon { font-size: 17px; width: 17px; height: 17px; }
    .cr__fait dd { margin: 0; }
    .cr__tarif { font-weight: 700; }
    .cr__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    .cr__pourquoi { font-size: 13px; color: var(--k-text-2); }
    .cr__pourquoi summary {
      cursor: pointer; font-weight: 600; color: var(--k-on-primary-tint-2);
      width: fit-content; border-radius: 6px;
    }
    .cr__pourquoi summary:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .cr__explication { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    .cr__ligne {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas: "libelle points" "fait fait";
      gap: 0 8px;
      padding: 8px 10px;
      border-radius: 10px;
      background: var(--k-fill);
    }
    .cr__ligne-libelle { grid-area: libelle; font-weight: 700; color: var(--k-text-strong); }
    .cr__ligne-points { grid-area: points; font-weight: 600; color: var(--k-text-strong); white-space: nowrap; }
    .cr__ligne-fait { grid-area: fait; color: var(--k-text-2); }
    .cr__ligne--neutre .cr__ligne-fait { font-style: italic; }

    .cr__demander { margin-top: auto; align-self: stretch; }
    .cr__demander mat-icon { font-size: 18px; width: 18px; height: 18px; }
  `],
})
export class CarteResultatComponent {
  @Input({ required: true }) service!: ServiceTrouve;
  @Output() readonly demander = new EventEmitter<ServiceTrouve>();

  readonly libelleCompteVerifie = LIBELLE_COMPTE_VERIFIE;

  get categorie(): PresentationCategorie {
    return presentationCategorie(this.service.categorie);
  }

  get tarif(): string {
    return libelleTarif(this.service.tarif);
  }

  get distance(): string | null {
    return this.service.distanceKm === null ? null : libelleDistance(this.service.distanceKm);
  }

  get score(): string {
    return libelleScore(this.service.scoreMatching);
  }

  get explication(): readonly LigneExplication[] {
    return explicationClassement(this.service);
  }
}
