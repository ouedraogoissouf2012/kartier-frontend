import { ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { DossierKyc } from '../../domain/models/verification.model';
import { TEXTES_KYC, TonKyc, descriptionStatut, iconeStatut, titreStatut, tonStatut } from '../libelles-kyc';

/**
 * Statut de la vérification d'identité du prestataire : titre, explication datée, et motif d'un refus tel que
 * l'administrateur l'a écrit (texte brut, sauts de ligne gardés, jamais interprété). Son titre peut recevoir le focus :
 * la page l'y ramène quand le formulaire d'envoi disparaît.
 */
@Component({
  selector: 'app-carte-statut-kyc',
  standalone: true,
  imports: [NgIf, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [class]="'cs cs--' + ton" aria-labelledby="cs-titre">
      <div class="cs__entete">
        <span class="cs__icone" aria-hidden="true"><mat-icon>{{ icone }}</mat-icon></span>
        <div class="cs__titres">
          <p class="cs__surtitre">{{ textes.surtitreStatut }}</p>
          <h2 #elementTitre id="cs-titre" class="cs__titre" tabindex="-1">{{ titre }}</h2>
        </div>
      </div>
      <p class="cs__description">{{ description }}</p>
      <div *ngIf="dossier.statut === 'REJECTED' && dossier.motifRefus" class="cs__motif">
        <p class="cs__motif-titre">{{ textes.titreMotif }}</p>
        <p class="cs__motif-texte">{{ dossier.motifRefus }}</p>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .cs {
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .cs__entete { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .cs__icone {
      flex-shrink: 0;
      width: 48px; height: 48px;
      border-radius: 14px;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .cs__icone mat-icon { font-size: 26px; width: 26px; height: 26px; }
    .cs--attention .cs__icone { background: var(--k-warning-bg); color: var(--k-warning-text); }
    .cs--succes .cs__icone { background: var(--k-success-bg); color: var(--k-success-text); }
    .cs--danger .cs__icone { background: var(--k-danger-bg); color: var(--k-danger-strong); box-shadow: inset 0 0 0 1px var(--k-danger-border); }
    .cs__titres { min-width: 0; }
    .cs__surtitre {
      margin: 0 0 6px;
      font-size: 12px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase;
      color: var(--k-text-2);
    }
    .cs__titre {
      margin: 0;
      font-family: var(--fd, inherit); font-size: 20px; font-weight: 700; letter-spacing: -0.02em;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
      border-radius: 6px;
    }
    .cs__titre:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .cs__description { margin: 0; font-size: 14px; line-height: 1.55; color: var(--k-text-2); overflow-wrap: anywhere; }
    .cs__motif {
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 14px;
      padding: 12px 14px;
    }
    .cs__motif-titre { margin: 0 0 4px; font-size: 13px; font-weight: 700; color: var(--k-danger-strong); }
    .cs__motif-texte {
      margin: 0;
      font-size: 14px; line-height: 1.55;
      color: var(--k-text);
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
    @media (min-width: 768px) {
      .cs { padding: 24px 28px; }
    }
  `],
})
export class CarteStatutKycComponent {
  @Input({ required: true }) dossier!: DossierKyc;

  @ViewChild('elementTitre', { static: true }) private elementTitre!: ElementRef<HTMLElement>;

  readonly textes = TEXTES_KYC;

  get titre(): string {
    return titreStatut(this.dossier.statut);
  }

  get ton(): TonKyc {
    return tonStatut(this.dossier.statut);
  }

  get icone(): string {
    return iconeStatut(this.dossier.statut);
  }

  get description(): string {
    return descriptionStatut(this.dossier);
  }

  focaliser(): void {
    this.elementTitre.nativeElement.focus();
  }
}
