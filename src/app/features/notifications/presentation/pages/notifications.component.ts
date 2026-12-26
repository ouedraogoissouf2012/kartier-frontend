import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, computed, inject } from '@angular/core';
import { DOCUMENT, NgIf } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HORLOGE } from '../../../../core/temps/horloge';
import { peutReessayer } from '../../domain/models/echec-notifications.model';
import { NotificationRecue, nombreNonLues } from '../../domain/models/notification-recue.model';
import { BarreNonLuesComponent } from '../components/barre-non-lues.component';
import { ListeNotificationsComponent } from '../components/liste-notifications.component';
import { echecLecture, messageResultat, texteBoiteVide } from '../libelles-notifications';
import { regrouperParJour } from '../regroupement-notifications';
import { SuiviNotifications } from '../suivi-notifications';

const AUCUNE: readonly NotificationRecue[] = [];

/**
 * Centre de notifications, commun aux trois espaces (client, prestataire, administration) : boîte de réception groupée
 * par jour, nombre de non lues et « Tout marquer comme lu », « Actualiser » (le « tirer pour actualiser » du mobile).
 * Chargement, boîte vide et échec sont trois états distincts (un échec n'est jamais présenté comme une boîte vide, #19).
 *
 * La page dépend des ports liés par la route (`provideNotifications`) et du `CompteurNotifications` de la coque, relu
 * après chaque lecture de la boîte et après un marquage pour que la pastille du menu dise la même chose que la page.
 */
@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [NgIf, MatButtonModule, MatIconModule, MatProgressSpinnerModule, BarreNonLuesComponent, ListeNotificationsComponent],
  providers: [SuiviNotifications],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="nt">
      <header class="nt__entete">
        <div class="nt__entete-texte">
          <h1 #elementTitre class="nt__titre" tabindex="-1">Notifications</h1>
          <p class="nt__sous-titre">Ce que Kartier vous signale, du plus récent au plus ancien.</p>
        </div>
        <button
          *ngIf="boite()"
          mat-stroked-button
          type="button"
          class="nt__actualiser"
          [aria-disabled]="occupee()"
          (click)="actualiser()"
        >
          <mat-spinner *ngIf="actualisationEnCours()" matButtonIcon diameter="18" aria-hidden="true"></mat-spinner>
          <mat-icon *ngIf="!actualisationEnCours()" aria-hidden="true">refresh</mat-icon>
          Actualiser
        </button>
      </header>

      <div *ngIf="etat().statut === 'chargement'" class="nt__attente" role="status">
        <mat-spinner diameter="40" aria-hidden="true"></mat-spinner>
        <span>Chargement des notifications…</span>
      </div>

      <div *ngIf="echec() as e" class="nt__erreur" role="alert">
        <mat-icon class="nt__erreur-icone" aria-hidden="true">{{ e.icone }}</mat-icon>
        <p class="nt__erreur-titre">{{ e.titre }}</p>
        <p class="nt__erreur-texte">{{ e.message }}</p>
        <button *ngIf="e.reessayable" mat-stroked-button type="button" class="nt__reessayer" (click)="suivi.charger()">
          Réessayer
        </button>
      </div>

      <ng-container *ngIf="boite() as b">
        <div *ngIf="b.notifications.length === 0" class="nt__vide">
          <div class="nt__vide-icone" aria-hidden="true"><mat-icon>notifications_none</mat-icon></div>
          <p class="nt__vide-titre">Aucune notification</p>
          <p class="nt__vide-texte">{{ texteVide }}</p>
        </div>

        <ng-container *ngIf="b.notifications.length > 0">
          <app-barre-non-lues
            *ngIf="nonLues() > 0"
            class="nt__barre"
            [nonLues]="nonLues()"
            [indisponible]="occupee()"
            [marquageEnCours]="b.operation === 'marquage'"
            (toutMarquerLu)="suivi.toutMarquerLu()"
          ></app-barre-non-lues>
          <app-liste-notifications [groupes]="groupes()"></app-liste-notifications>
        </ng-container>
      </ng-container>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

    /*
     * Marge intérieure : la page la porte elle-même, comme les autres pages des espaces client et prestataire (leur
     * contenu n'en a pas). La coque administrateur, qui en porte déjà une (#31), pose --marge-page: 0.
     */
    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      display: block;
      padding: var(--marge-page, 20px 16px);
      font-family: var(--fb);
    }

    .nt { max-width: 780px; }

    .nt__entete {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px 16px;
      margin-bottom: 20px;
    }
    .nt__entete-texte { min-width: 0; }
    .nt__titre {
      font-family: var(--fd);
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    /* Titre focalisé par programme (après « Tout marquer comme lu ») : pas un contrôle, pas d'anneau. */
    .nt__titre:focus { outline: none; }
    .nt__sous-titre { font-size: 14px; color: var(--k-text-2); margin: 0; }
    .nt__actualiser {
      --mdc-outlined-button-label-text-color: var(--k-text-strong);
      --mdc-outlined-button-outline-color: var(--k-card-border);
      --mat-outlined-button-icon-color: var(--k-text-strong);
      font-family: var(--fb);
      font-weight: 600;
      border-radius: 11px;
    }
    .nt__actualiser mat-spinner { --mdc-circular-progress-active-indicator-color: var(--k-text-strong); }
    .nt__actualiser[aria-disabled='true'] { opacity: 0.7; cursor: not-allowed; }
    /* Anneau de focus net (le calque d'état de Material se voit à peine). */
    .nt__actualiser:focus-visible, .nt__reessayer:focus-visible { outline: 2px solid var(--k-text-strong); outline-offset: 2px; }

    .nt__barre { display: block; margin-bottom: 16px; }

    .nt__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }

    .nt__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center;
      padding: 40px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .nt__erreur-icone { font-size: 40px; width: 40px; height: 40px; }
    .nt__erreur-titre { margin: 0; font-family: var(--fd); font-size: 17px; font-weight: 700; }
    .nt__erreur-texte { margin: 0 0 8px; font-size: 14px; }
    .nt__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    .nt__vide { display: flex; flex-direction: column; align-items: center; padding: 64px 16px; text-align: center; }
    .nt__vide-icone {
      width: 80px; height: 80px; border-radius: 24px; margin-bottom: 20px;
      display: flex; align-items: center; justify-content: center;
      background: var(--k-fill);
    }
    .nt__vide-icone mat-icon { font-size: 36px; width: 36px; height: 36px; color: var(--k-text-2); }
    .nt__vide-titre { font-family: var(--fd); font-size: 18px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 8px; }
    .nt__vide-texte { font-size: 14px; color: var(--k-text-2); margin: 0; max-width: 420px; }

    @media (min-width: 768px) {
      :host { padding: var(--marge-page, 32px 40px); }
      .nt__titre { font-size: 24px; }
    }
  `],
})
export class NotificationsComponent {
  readonly suivi = inject(SuiviNotifications);
  private readonly horloge = inject(HORLOGE);
  private readonly snackBar = inject(MatSnackBar);
  private readonly document = inject(DOCUMENT);
  @ViewChild('elementTitre', { static: true }) private readonly elementTitre!: ElementRef<HTMLElement>;

  /** Ce dont l'utilisateur sera prévenu, selon l'espace (donnée `espace` de la route). */
  readonly texteVide = texteBoiteVide(inject(ActivatedRoute).snapshot.data['espace']);

  readonly etat = this.suivi.etat;
  readonly boite = computed(() => {
    const etat = this.etat();
    return etat.statut === 'chargee' ? etat : null;
  });
  readonly nonLues = computed(() => nombreNonLues(this.boite()?.notifications ?? AUCUNE));
  /** Rubriques à la date du navigateur au moment où la liste change. */
  readonly groupes = computed(() => regrouperParJour(this.boite()?.notifications ?? AUCUNE, this.horloge()));
  readonly occupee = computed(() => (this.boite()?.operation ?? 'aucune') !== 'aucune');
  readonly actualisationEnCours = computed(() => this.boite()?.operation === 'actualisation');
  readonly echec = computed(() => {
    const etat = this.etat();
    if (etat.statut !== 'echec') {
      return null;
    }
    return {
      ...echecLecture(etat.nature),
      icone: etat.nature === 'HORS_LIGNE' ? 'wifi_off' : 'error_outline',
      reessayable: peutReessayer(etat.nature),
    };
  });

  constructor() {
    this.suivi.resultats.pipe(takeUntilDestroyed()).subscribe((resultat) => {
      if (resultat.action === 'marquage' && resultat.issue === 'reussie') {
        this.ramenerLeFocus();
      }
      const message = messageResultat(resultat);
      if (message !== null) {
        // Messages plus longs que ceux des autres pages : 5 s pour les lire ; annoncés poliment aux lecteurs d'écran.
        this.snackBar.open(message, 'OK', { duration: 5000, politeness: 'polite' });
      }
    });
    this.suivi.charger();
  }

  /**
   * La barre et son bouton, focalisé si l'action a été lancée au clavier, disparaissent : le focus tomberait sur
   * `<body>`. Il revient au titre de la page, sauf si l'utilisateur l'a déjà porté ailleurs.
   */
  private ramenerLeFocus(): void {
    setTimeout(() => {
      const actif = this.document.activeElement;
      if (actif === null || actif === this.document.body) {
        this.elementTitre.nativeElement.focus();
      }
    });
  }

  actualiser(): void {
    if (!this.occupee()) {
      this.suivi.actualiser();
    }
  }
}
