import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HORLOGE } from '../../../../core/temps/horloge';
import { moisDe } from '../../domain/models/mois.model';
import { MOIS_PAR_DEFAUT, PlageCohortes, plageDesDerniersMois } from '../../domain/models/plage-cohortes.model';
import { LegendeRetentionComponent } from '../components/legende-retention.component';
import { MatriceRetentionComponent } from '../components/matrice-retention.component';
import { PlageCohortesComponent } from '../components/plage-cohortes.component';
import { ResumeCohortesComponent } from '../components/resume-cohortes.component';
import { SegmentCohortesComponent } from '../components/segment-cohortes.component';
import { libellePlage, messageEchec, texteRegle, texteVide } from '../libelles-cohortes';
import { SuiviCohortes } from '../suivi-cohortes';

/**
 * Rétention des inscrits (#13) : filtres (période d'inscription, type d'utilisateur), résumé, légende, puis la matrice de
 * rétention (un vrai tableau : mois d'inscription × jalons J+30, J+60, J+90) et sa règle de lecture. L'état vit dans
 * `SuiviCohortes` (fourni ici, arrêté avec la page) ; les composants sont purs.
 *
 * Pendant un changement de période, la matrice affichée reste (atténuée, `aria-busy`) : pas de saut de mise en page. La
 * page est chargée à la demande (route), avec son seul adaptateur : rien n'alourdit le reste de l'application.
 */
@Component({
  selector: 'app-cohortes',
  standalone: true,
  imports: [
    NgIf, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    PlageCohortesComponent, SegmentCohortesComponent, ResumeCohortesComponent, LegendeRetentionComponent, MatriceRetentionComponent,
  ],
  providers: [SuiviCohortes],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="co">
      <header class="co__entete">
        <div>
          <h1 class="co__titre">Rétention des inscrits</h1>
          <p class="co__sous-titre">Cohortes mensuelles : part des inscrits de chaque mois encore actifs après leur inscription</p>
        </div>
        <button
          *ngIf="suivi.retention() !== null"
          mat-stroked-button
          type="button"
          class="co__actualiser"
          [disabled]="suivi.enCours() !== null"
          (click)="suivi.actualiser()"
        >
          <mat-icon aria-hidden="true">refresh</mat-icon>
          Actualiser
        </button>
      </header>

      <div class="co__filtres">
        <app-plage-cohortes [plage]="plageDuFiltre()" (plageChange)="suivi.choisirPlage($event)"></app-plage-cohortes>
        <app-segment-cohortes
          [segment]="suivi.segment()"
          [inscrits]="suivi.inscrits()"
          (segmentChange)="suivi.choisirSegment($event)"
        ></app-segment-cohortes>
      </div>

      <p class="co__masque" role="status" aria-live="polite">{{ suivi.annonce() }}</p>

      <div *ngIf="echec() as e" class="co__erreur" [class.co__erreur--bandeau]="suivi.retention() !== null" role="alert">
        <mat-icon aria-hidden="true">{{ e.icone }}</mat-icon>
        <p>{{ e.message }}</p>
        <button mat-stroked-button type="button" class="co__reessayer" (click)="suivi.reessayer()">Réessayer</button>
      </div>

      <!-- Pas de rôle « status » ici : la zone d'annonce polie dit déjà le chargement (une seule annonce). -->
      <div *ngIf="suivi.retention() === null && suivi.enCours() !== null" class="co__attente">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement des cohortes…</span>
      </div>

      <ng-container *ngIf="affichage() as a">
        <app-resume-cohortes [retention]="a.retention"></app-resume-cohortes>

        <section class="co__matrice" [class.co__matrice--attente]="suivi.enCours() !== null" [attr.aria-busy]="suivi.enCours() !== null">
          <p *ngIf="a.vide !== null; else matrice" class="co__vide">{{ a.vide }}</p>
          <ng-template #matrice>
            <app-legende-retention></app-legende-retention>
            <app-matrice-retention [vue]="a.vue"></app-matrice-retention>
            <p class="co__regle">{{ a.regle }}</p>
          </ng-template>
        </section>
      </ng-container>
    </div>
  `,
  styles: [`
    /* Positionné : contient la zone d'annonce masquée (.co__masque). */
    :host { display: block; position: relative; font-family: var(--fb, inherit); }
    .co { max-width: 1080px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; min-width: 0; }
    .co__entete { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .co__titre {
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
    }
    .co__sous-titre { margin: 0; font-size: 14px; color: var(--k-text-2); }
    .co__actualiser {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: rgba(var(--k-primary-rgb), 0.45);
    }
    .co__filtres { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 32px; min-width: 0; }

    .co__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .co__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 40px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .co__erreur p { margin: 0; font-size: 14px; overflow-wrap: anywhere; }
    .co__erreur--bandeau { flex-direction: row; flex-wrap: wrap; text-align: left; padding: 12px 16px; border-radius: 14px; }
    .co__erreur--bandeau p { flex: 1 1 220px; }
    .co__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    .co__matrice { display: flex; flex-direction: column; gap: 12px; min-width: 0; transition: opacity 0.2s ease; }
    /* Pendant un changement de période : la matrice précédente reste, atténuée (pas de saut de mise en page). */
    .co__matrice--attente { opacity: 0.55; }
    .co__regle { margin: 0; font-size: 12px; line-height: 1.5; color: var(--k-text-2); }
    .co__vide {
      margin: 0;
      padding: 48px 16px; text-align: center;
      font-size: 15px; font-weight: 600; color: var(--k-text-strong);
      background: var(--k-card); border: 1px dashed var(--k-card-border); border-radius: 18px;
    }

    .co__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    @media (min-width: 768px) {
      .co__titre { font-size: 24px; }
    }
  `],
})
export class CohortesComponent implements OnInit {
  readonly suivi = inject(SuiviCohortes);
  private readonly horloge = inject(HORLOGE);

  /**
   * Plage des filtres : celle des cohortes affichées ; avant la première réponse, les 12 derniers mois du poste (le
   * serveur répond avec SA plage par défaut, qui la remplace).
   */
  readonly plageDuFiltre = computed<PlageCohortes>(
    () => this.suivi.retention()?.plage ?? plageDesDerniersMois(MOIS_PAR_DEFAUT, moisDe(this.horloge())),
  );

  /** Ce qui est affiché : les cohortes reçues, leur vue pour le segment, ou le texte d'un segment sans inscrit. */
  readonly affichage = computed(() => {
    const retention = this.suivi.retention();
    const vue = this.suivi.vue();
    if (retention === null || vue === null) {
      return null;
    }
    return { retention, vue, vide: vue.inscrits === 0 ? texteVide(vue) : null, regle: texteRegle(retention.regles) };
  });

  /** Échec à montrer : en panneau sans matrice, en bandeau au-dessus de la matrice gardée (qui nomme la plage en échec). */
  readonly echec = computed(() => {
    const echec = this.suivi.echec();
    if (echec === null) {
      return null;
    }
    const message = messageEchec(echec.echec);
    const icone = echec.echec.type === 'ACCES_REFUSE' ? 'lock' : echec.echec.type === 'HORS_LIGNE' ? 'cloud_off' : 'error_outline';
    if (this.suivi.retention() === null) {
      return { icone, message };
    }
    const plage = echec.plage === null ? '' : ` ${libellePlage(echec.plage)}`;
    return { icone, message: `Les cohortes${plage} n’ont pas pu être chargées. ${message}` };
  });

  ngOnInit(): void {
    this.suivi.charger();
  }
}
