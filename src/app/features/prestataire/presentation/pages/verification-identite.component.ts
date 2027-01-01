import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
} from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { permetSoumission } from '../../../../shared/kyc/statut-kyc';
import { peutReessayer } from '../../domain/models/echec-kyc.model';
import { CarteStatutKycComponent } from '../components/carte-statut-kyc.component';
import { ApercuPieceComponent } from '../components/apercu-piece.component';
import { ZoneDepotPieceComponent } from '../components/zone-depot-piece.component';
import { AnnonceKyc, EtapePiece, SuiviVerificationIdentite } from '../suivi-verification-identite';
import { TEXTES_KYC, echecDossier, echecEnvoi, echecPiece, progressionEnvoi } from '../libelles-kyc';

/**
 * Vérification d'identité du prestataire (issue #9) : l'état de son dossier, puis le choix de sa pièce (sélecteur ou
 * glisser-déposer), son aperçu et son envoi avec progression ; un refus montre son motif et permet un nouvel envoi.
 *
 * La page ne fait que présenter : l'état vit dans {@link SuiviVerificationIdentite}, fourni ici (il meurt avec la page,
 * et avec lui la pièce et tout échange en cours). Accessibilité : la zone de dépôt est un bouton ; les étapes sont
 * annoncées par une zone polie ; les échecs, par des alertes ; le focus suit l'action (bouton d'envoi quand la pièce
 * est prête, zone après un retrait ou un fichier refusé, titre du statut après l'issue d'un envoi).
 */
@Component({
  selector: 'app-verification-identite',
  standalone: true,
  imports: [
    NgFor, NgIf, RouterLink,
    MatButtonModule, MatIconModule, MatProgressBarModule, MatProgressSpinnerModule,
    CarteStatutKycComponent, ApercuPieceComponent, ZoneDepotPieceComponent,
  ],
  providers: [SuiviVerificationIdentite],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="vi">
      <a class="vi__retour" routerLink="/prestataire/profil">
        <mat-icon aria-hidden="true">arrow_back</mat-icon>{{ textes.retourProfil }}
      </a>

      <header class="vi__entete">
        <h1 class="vi__titre">{{ textes.titrePage }}</h1>
        <p class="vi__intro">{{ textes.introPage }}</p>
        <!-- Issue d'un envoi : zone présente (et rendue) dès l'ouverture, l'annonce y est insérée. -->
        <div class="vi__annonce" role="status" aria-live="polite">
          <p *ngFor="let a of annonces(); trackBy: parNumero" [class]="'vi__bandeau vi__bandeau--' + a.ton">
            <mat-icon aria-hidden="true">{{ a.ton === 'succes' ? 'check_circle' : 'info' }}</mat-icon>
            <span class="vi__bandeau-texte">{{ a.message }}</span>
          </p>
        </div>
        <!-- Étapes de la pièce (préparation, prête, envoi), pour les lecteurs d'écran. -->
        <p class="vi__masque" role="status" aria-live="polite">{{ annonceEtape() }}</p>
      </header>

      <div *ngIf="etat().type === 'chargement'" class="vi__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>{{ textes.chargement }}</span>
      </div>

      <div *ngIf="echecDossier() as e" class="vi__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <h2 class="vi__erreur-titre">{{ e.titre }}</h2>
        <p class="vi__erreur-message">{{ e.message }}</p>
        <button *ngIf="e.peutReessayer" mat-stroked-button type="button" class="vi__reessayer" (click)="suivi.charger()">
          {{ textes.reessayer }}
        </button>
      </div>

      <ng-container *ngIf="dossier() as d">
        <app-carte-statut-kyc [dossier]="d"></app-carte-statut-kyc>

        <section *ngIf="envoiPermis()" class="vi__piece" aria-labelledby="vi-piece-titre">
          <h2 id="vi-piece-titre" class="vi__titre-section">{{ textes.titreSection }}</h2>
          <p class="vi__texte">{{ textes.conseils }}</p>
          <p class="vi__confidentialite">
            <mat-icon aria-hidden="true">lock</mat-icon>
            <span>{{ textes.confidentialite }}</span>
          </p>

          <ng-container *ngIf="etape() as e">
            <ng-container *ngIf="e.type === 'aucune'">
              <app-zone-depot-piece (fichierChoisi)="suivi.choisir($event)"></app-zone-depot-piece>
              <p *ngIf="e.echec" class="vi__echec" role="alert">
                <mat-icon aria-hidden="true">error_outline</mat-icon>
                <span class="vi__echec-texte">{{ messageEchecPiece(e.echec) }}</span>
              </p>
            </ng-container>

            <div *ngIf="e.type === 'preparation'" class="vi__preparation">
              <mat-spinner diameter="28"></mat-spinner>
              <span>{{ textes.preparation }}</span>
            </div>

            <ng-container *ngIf="e.type === 'prete' || e.type === 'envoi'">
              <app-apercu-piece [piece]="e.piece"></app-apercu-piece>

              <div *ngIf="e.type === 'envoi'" class="vi__progression">
                <mat-progress-bar
                  [mode]="e.part === null ? 'indeterminate' : 'determinate'"
                  [value]="(e.part ?? 0) * 100"
                  [attr.aria-label]="textes.progressionAccessible"
                ></mat-progress-bar>
                <p class="vi__progression-texte">{{ texteProgression(e.part) }}</p>
              </div>

              <p *ngIf="e.type === 'prete' && e.echec" class="vi__echec" role="alert">
                <mat-icon aria-hidden="true">error_outline</mat-icon>
                <span class="vi__echec-texte">{{ messageEchecEnvoi(e) }}</span>
              </p>

              <div class="vi__actions">
                <button
                  #boutonRetirer
                  mat-stroked-button
                  type="button"
                  class="vi__retirer"
                  [attr.aria-disabled]="e.type === 'envoi'"
                  (click)="retirer()"
                >{{ textes.retirer }}</button>
                <button
                  *ngIf="envoyable(e)"
                  #boutonEnvoyer
                  mat-flat-button
                  type="button"
                  class="k-btn-primary vi__envoyer"
                  [attr.aria-disabled]="e.type === 'envoi'"
                  (click)="suivi.envoyer()"
                >
                  <mat-icon aria-hidden="true">send</mat-icon>
                  {{ e.type === 'prete' && e.echec ? textes.reessayerEnvoi : textes.envoyer }}
                </button>
              </div>
            </ng-container>
          </ng-container>
        </section>
      </ng-container>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      display: block;
      padding: 20px 16px;
      font-family: var(--fb);
    }
    .vi { max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; min-width: 0; }

    .vi__retour {
      align-self: flex-start;
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 14px; font-weight: 600; text-decoration: none;
      color: var(--k-on-primary-tint-2);
      border-radius: 8px;
    }
    .vi__retour mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .vi__retour:hover { text-decoration: underline; }
    .vi__retour:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }

    .vi__entete { display: flex; flex-direction: column; gap: 6px; }
    .vi__titre {
      margin: 0;
      font-family: var(--fd); font-size: 26px; font-weight: 700; letter-spacing: -0.03em;
      color: var(--k-text-strong);
    }
    .vi__intro { margin: 0; font-size: 14px; line-height: 1.55; color: var(--k-text-2); }

    .vi__bandeau {
      margin: 4px 0 0;
      display: flex; align-items: flex-start; gap: 10px;
      padding: 12px 16px;
      border-radius: 14px;
      font-size: 14px; line-height: 1.5; font-weight: 600;
      overflow-wrap: anywhere;
    }
    .vi__bandeau mat-icon { flex-shrink: 0; font-size: 20px; width: 20px; height: 20px; }
    .vi__bandeau--succes { background: var(--k-success-bg); color: var(--k-success-text); }
    .vi__bandeau--attention { background: var(--k-warning-bg); color: var(--k-warning-text); }
    .vi__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    .vi__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .vi__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center;
      padding: 40px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .vi__erreur-titre { margin: 0; font-family: var(--fd); font-size: 18px; font-weight: 700; }
    .vi__erreur-message { margin: 0; font-size: 14px; }
    .vi__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    .vi__piece {
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }
    .vi__titre-section {
      margin: 0;
      font-family: var(--fd); font-size: 18px; font-weight: 700; letter-spacing: -0.02em;
      color: var(--k-text-strong);
    }
    .vi__texte { margin: 0; font-size: 14px; line-height: 1.55; color: var(--k-text-2); }
    .vi__confidentialite {
      margin: 0;
      display: flex; align-items: flex-start; gap: 8px;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--k-fill);
      font-size: 13px; line-height: 1.5; color: var(--k-text-2);
    }
    .vi__confidentialite mat-icon { flex-shrink: 0; font-size: 18px; width: 18px; height: 18px; color: var(--k-on-primary-tint-2); }

    .vi__echec {
      margin: 0;
      display: flex; align-items: flex-start; gap: 8px;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      font-size: 14px; line-height: 1.5;
      color: var(--k-danger-strong);
      overflow-wrap: anywhere;
    }
    .vi__echec mat-icon { flex-shrink: 0; font-size: 20px; width: 20px; height: 20px; }

    .vi__preparation {
      display: flex; align-items: center; gap: 12px;
      padding: 24px 16px;
      border: 2px dashed var(--k-card-border);
      border-radius: 18px;
      font-size: 14px; color: var(--k-text-2);
    }

    .vi__progression { display: flex; flex-direction: column; gap: 6px; }
    .vi__progression mat-progress-bar {
      --mdc-linear-progress-active-indicator-color: var(--k-primary-500);
      --mdc-linear-progress-track-color: rgba(var(--k-primary-rgb), 0.18);
      border-radius: 4px;
    }
    .vi__progression-texte { margin: 0; font-size: 13px; color: var(--k-text-2); }

    .vi__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
    .vi__retirer {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: var(--k-on-primary-tint-2);
    }
    .vi__actions [aria-disabled='true'] { opacity: 0.6; cursor: not-allowed; }
    .vi__envoyer mat-icon { font-size: 18px; width: 18px; height: 18px; }

    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .vi__piece { padding: 24px 28px; }
      .vi__titre { font-size: 30px; }
    }
  `],
})
export class VerificationIdentiteComponent implements OnInit {
  readonly suivi = inject(SuiviVerificationIdentite);
  readonly textes = TEXTES_KYC;

  @ViewChild(CarteStatutKycComponent) private carte?: CarteStatutKycComponent;
  @ViewChild(ZoneDepotPieceComponent) private zone?: ZoneDepotPieceComponent;
  @ViewChild('boutonEnvoyer', { read: ElementRef }) private boutonEnvoyer?: ElementRef<HTMLButtonElement>;
  @ViewChild('boutonRetirer', { read: ElementRef }) private boutonRetirer?: ElementRef<HTMLButtonElement>;

  readonly etat = this.suivi.etat;
  readonly dossier = computed(() => {
    const etat = this.etat();
    return etat.type === 'affiche' ? etat.dossier : null;
  });
  readonly etape = computed(() => {
    const etat = this.etat();
    return etat.type === 'affiche' ? etat.etape : null;
  });
  readonly envoiPermis = computed(() => {
    const dossier = this.dossier();
    return dossier !== null && permetSoumission(dossier.statut);
  });
  readonly echecDossier = computed(() => {
    const etat = this.etat();
    return etat.type === 'echec' ? echecDossier(etat.nature) : null;
  });
  readonly annonces = computed<AnnonceKyc[]>(() => {
    const annonce = this.suivi.annonce();
    return annonce === null ? [] : [annonce];
  });
  readonly annonceEtape = computed(() => {
    const etape = this.etape();
    switch (etape?.type) {
      case 'preparation':
        return TEXTES_KYC.preparation;
      case 'prete':
        return etape.echec === null ? TEXTES_KYC.piecePrete : '';
      case 'envoi':
        return progressionEnvoi(null);
      default:
        return '';
    }
  });

  private etapePrecedente: EtapePiece['type'] | null = null;

  constructor() {
    // Le focus suit l'action, une fois le rendu fait (la cible n'existe qu'après la détection de changements).
    effect(() => {
      const etape = this.etape();
      const precedente = this.etapePrecedente;
      this.etapePrecedente = etape?.type ?? null;
      if (precedente === 'preparation' && etape?.type === 'prete') {
        this.apresRendu(() => this.boutonEnvoyer?.nativeElement.focus());
      } else if ((precedente === 'preparation' || precedente === 'prete') && etape?.type === 'aucune') {
        this.apresRendu(() => this.zone?.focaliser());
      } else if (precedente === 'envoi' && etape?.type === 'prete' && !this.envoyable(etape)) {
        // Le bouton d'envoi disparaît (pièce refusée, session expirée…) : le focus va au retrait.
        this.apresRendu(() => this.boutonRetirer?.nativeElement.focus());
      }
    });
    effect(() => {
      if (this.suivi.annonce() !== null) {
        this.apresRendu(() => this.carte?.focaliser());
      }
    });
  }

  ngOnInit(): void {
    this.suivi.charger();
  }

  retirer(): void {
    this.suivi.retirer();
  }

  /** Renvoyer tel quel n'a de sens que si rien n'est reproché à la pièce elle-même ni au compte. */
  envoyable(etape: EtapePiece): boolean {
    return etape.type === 'envoi' || (etape.type === 'prete' && (etape.echec === null || peutReessayer(etape.echec.nature)));
  }

  messageEchecPiece = echecPiece;

  messageEchecEnvoi(etape: EtapePiece): string {
    return etape.type === 'prete' && etape.echec !== null ? echecEnvoi(etape.echec) : '';
  }

  texteProgression(part: number | null): string {
    return progressionEnvoi(part);
  }

  parNumero(_indice: number, annonce: AnnonceKyc): number {
    return annonce.numero;
  }

  private apresRendu(action: () => void): void {
    setTimeout(action);
  }
}
