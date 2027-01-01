import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { EtatChargement } from '../../../../shared/etat/etat-chargement';
import { DossierKyc } from '../../domain/models/verification.model';
import { TEXTES_KYC, iconeStatut, lienTuile, resumeTuile, tonStatut } from '../libelles-kyc';

/** Chemin de la page de vérification d'identité, sous le profil (le menu « Mon profil » reste actif). */
export const CHEMIN_VERIFICATION_IDENTITE = '/prestataire/profil/verification-identite';

/**
 * Tuile « Vérification d'identité » du profil du prestataire : le statut de son dossier en une ligne et l'accès à la
 * page d'envoi de sa pièce (comme la tuile du profil mobile). Elle ne lit rien : le profil lui passe l'état du dossier.
 */
@Component({
  selector: 'app-tuile-verification',
  standalone: true,
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="tv" aria-labelledby="tv-titre">
      <span [class]="'tv__icone tv__icone--' + ton" aria-hidden="true"><mat-icon>{{ icone }}</mat-icon></span>
      <div class="tv__texte">
        <h2 id="tv-titre" class="tv__titre">{{ textes.titreTuile }}</h2>
        <p class="tv__resume">{{ resume }}</p>
      </div>
      <a class="tv__lien" [routerLink]="chemin">
        <span class="tv__lien-texte">{{ action }}</span>
        <mat-icon aria-hidden="true">arrow_forward</mat-icon>
      </a>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .tv {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 16px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      padding: 16px 20px;
    }
    .tv__icone {
      flex-shrink: 0;
      width: 44px; height: 44px;
      border-radius: 13px;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .tv__icone mat-icon { font-size: 24px; width: 24px; height: 24px; }
    .tv__icone--attention { background: var(--k-warning-bg); color: var(--k-warning-text); }
    .tv__icone--succes { background: var(--k-success-bg); color: var(--k-success-text); }
    .tv__icone--danger { background: var(--k-danger-bg); color: var(--k-danger-strong); box-shadow: inset 0 0 0 1px var(--k-danger-border); }
    .tv__icone--neutre { background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .tv__texte { flex: 1 1 180px; min-width: 0; }
    .tv__titre {
      margin: 0;
      font-family: var(--fd, inherit); font-size: 16px; font-weight: 700; letter-spacing: -0.01em;
      color: var(--k-text-strong);
    }
    .tv__resume { margin: 2px 0 0; font-size: 14px; color: var(--k-text-2); overflow-wrap: anywhere; }
    .tv__lien {
      display: inline-flex; align-items: center; gap: 6px;
      min-height: 44px;
      padding: 0 16px;
      border: 1px solid var(--k-on-primary-tint-2);
      border-radius: 12px;
      font-size: 14px; font-weight: 600;
      color: var(--k-on-primary-tint-2);
      text-decoration: none;
    }
    .tv__lien mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .tv__lien:hover { background: rgba(var(--k-primary-rgb), 0.08); }
    .tv__lien:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
  `],
})
export class TuileVerificationComponent {
  @Input({ required: true }) etat!: EtatChargement<DossierKyc>;

  readonly textes = TEXTES_KYC;
  readonly chemin = CHEMIN_VERIFICATION_IDENTITE;

  get resume(): string {
    return resumeTuile(this.etat);
  }

  get action(): string {
    return lienTuile(this.etat);
  }

  get ton(): string {
    return this.etat.statut === 'pret' ? tonStatut(this.etat.donnees.statut) : 'neutre';
  }

  get icone(): string {
    return this.etat.statut === 'pret' ? iconeStatut(this.etat.donnees.statut) : 'badge';
  }
}
