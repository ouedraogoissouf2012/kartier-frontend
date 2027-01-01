import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HORLOGE } from '../../../../core/temps/horloge';
import { DemandeEvaluee, nomAutrePartie } from '../demande-evaluee';
import { TonAnnonce, annonceNotation, echecLecture } from '../libelles-revue';
import { SuiviRevue, peutReessayer } from '../suivi-revue';
import { ContenuRevueComponent } from './contenu-revue.component';

/** Ce que la page transmet à la boîte d'évaluation. */
export interface DonneesBoiteRevue {
  readonly demande: DemandeEvaluee;
}

const ICONES_ANNONCE: Readonly<Record<TonAnnonce, string>> = { succes: 'check_circle', attention: 'info', danger: 'error' };

/**
 * Évaluation en double aveugle d'une demande terminée, côté client comme côté prestataire (équivalent de la feuille du
 * client mobile). La revue est lue sur le serveur à l'ouverture ; le serveur fait autorité (voir {@link SuiviRevue}).
 *
 * Accessibilité : l'issue d'une note est annoncée dans une zone vivante présente dès l'ouverture, placée hors de la zone
 * qui défile (toujours visible) ; quand l'état change et que le focus a disparu avec le formulaire, il revient au titre
 * du nouvel état.
 */
@Component({
  selector: 'app-boite-revue',
  standalone: true,
  imports: [NgIf, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, ContenuRevueComponent],
  providers: [SuiviRevue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="br__titre">Évaluation</h2>
    <mat-dialog-content class="br__contenu">
      <div class="br__sujet">
        <p class="br__demande">{{ demande.titre }}</p>
        <p *ngIf="nomAutre() as nom" class="br__avec">Prestation avec {{ nom }}</p>
      </div>

      <div *ngIf="etat().statut === 'chargement'" class="br__attente" role="status">
        <mat-spinner diameter="32"></mat-spinner>
        <span>Chargement de l’évaluation…</span>
      </div>

      <div *ngIf="echec() as e" class="br__echec">
        <mat-icon aria-hidden="true">{{ e.cause === 'HORS_LIGNE' ? 'cloud_off' : 'error_outline' }}</mat-icon>
        <div role="alert">
          <p class="br__echec-titre">{{ e.titre }}</p>
          <p class="br__echec-message">{{ e.message }}</p>
        </div>
        <button *ngIf="e.reessayer" mat-stroked-button type="button" class="br__reessayer" (click)="suivi.reessayer()">Réessayer</button>
      </div>

      <app-contenu-revue
        *ngIf="chargee() as c"
        [revue]="c.revue"
        [envoiEnCours]="c.envoiEnCours"
        [maintenant]="maintenant()"
        (noter)="suivi.noter($event)"
      ></app-contenu-revue>
    </mat-dialog-content>

    <div class="br__annonce" role="status" aria-live="polite" aria-atomic="true">
      <p *ngIf="annonce() as a" [class]="'br__bandeau br__bandeau--' + a.ton">
        <mat-icon aria-hidden="true">{{ icone(a.ton) }}</mat-icon>
        <span>{{ a.message }}</span>
      </p>
    </div>

    <mat-dialog-actions align="end" class="br__actions">
      <button mat-button type="button" class="br__fermer" mat-dialog-close>Fermer</button>
    </mat-dialog-actions>
  `,
  styles: [`
    :host { display: block; }
    .br__titre { color: var(--k-text-strong); }
    .br__contenu { display: flex; flex-direction: column; gap: 20px; }
    .br__sujet { display: flex; flex-direction: column; gap: 2px; }
    .br__demande {
      margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; color: var(--k-text-strong); overflow-wrap: anywhere;
    }
    .br__avec { margin: 0; font-size: 14px; color: var(--k-text-2); overflow-wrap: anywhere; }

    .br__attente {
      display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 24px 8px;
      font-size: 14px; color: var(--k-text-2);
    }
    .br__echec {
      display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 16px 8px; text-align: center;
      color: var(--k-text-strong);
    }
    .br__echec > mat-icon { font-size: 40px; width: 40px; height: 40px; color: var(--k-text-2); }
    .br__echec-titre { margin: 0; font-size: 16px; font-weight: 700; }
    .br__echec-message { margin: 4px 0 0; font-size: 14px; color: var(--k-text-2); }
    .br__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: var(--k-on-primary-tint-2);
    }

    /* Zone vivante toujours présente (une annonce insérée dans une zone créée au même moment n'est pas toujours lue). */
    .br__annonce { padding: 0 24px; }
    .br__bandeau {
      margin: 12px 0 0; padding: 10px 12px;
      display: flex; align-items: flex-start; gap: 8px;
      border-radius: 12px; font-size: 14px; line-height: 1.5; overflow-wrap: anywhere;
    }
    .br__bandeau mat-icon { flex-shrink: 0; font-size: 20px; width: 20px; height: 20px; }
    .br__bandeau--succes { background: var(--k-success-bg); color: var(--k-success-text); }
    .br__bandeau--attention { background: var(--k-warning-bg); color: var(--k-warning-text); }
    .br__bandeau--danger { background: var(--k-danger-bg); color: var(--k-danger-strong); border: 1px solid var(--k-danger-border); }

    .br__actions { --mat-dialog-actions-padding: 8px 24px 20px; }
    /* Libellé lisible (AA) dans les deux thèmes : la couleur primaire brute ne l'est pas (#32). */
    .br__fermer { --mdc-text-button-label-text-color: var(--k-text-2); }
  `],
})
export class BoiteRevueComponent implements OnInit {
  readonly suivi = inject(SuiviRevue);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly demande = inject<DonneesBoiteRevue>(MAT_DIALOG_DATA).demande;

  readonly etat = this.suivi.etat;
  /** Instant présent, pour n'écrire l'année d'une date que si elle diffère. */
  readonly maintenant = signal(inject(HORLOGE)());

  readonly chargee = computed(() => {
    const etat = this.etat();
    return etat.statut === 'chargee' ? etat : null;
  });
  readonly echec = computed(() => {
    const etat = this.etat();
    return etat.statut === 'echec' ? { cause: etat.cause, ...echecLecture(etat.cause), reessayer: peutReessayer(etat.cause) } : null;
  });
  /** Nom de l'autre partie, une fois le rôle du lecteur connu (il vient du serveur). */
  readonly nomAutre = computed(() => {
    const chargee = this.chargee();
    return chargee === null ? null : nomAutrePartie(this.demande, chargee.revue.role);
  });
  readonly annonce = computed(() => annonceNotation(this.suivi.resultat()));

  constructor() {
    // Après une note, le formulaire peut avoir disparu avec le focus : il revient au titre du nouvel état, une fois rendu.
    effect(() => {
      if (this.suivi.resultat() !== null) {
        setTimeout(() => this.ramenerLeFocus());
      }
    });
  }

  ngOnInit(): void {
    this.suivi.suivre(this.demande.id);
  }

  icone(ton: TonAnnonce): string {
    return ICONES_ANNONCE[ton];
  }

  private ramenerLeFocus(): void {
    const hote = this.hote.nativeElement;
    const actif = document.activeElement;
    if (actif instanceof HTMLElement && actif !== document.body && hote.contains(actif) && !estInerte(actif)) {
      return;
    }
    hote.querySelector<HTMLElement>('h3.cr__titre')?.focus();
  }
}

/** Un élément désactivé ne garde pas le focus : il faut le replacer. */
function estInerte(element: HTMLElement): boolean {
  return element.matches(':disabled');
}
