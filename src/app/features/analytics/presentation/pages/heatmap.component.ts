import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CarteDensiteComponent } from '../components/carte-densite.component';
import { FiltresHeatmapComponent } from '../components/filtres-heatmap.component';
import { LegendeDensiteComponent } from '../components/legende-densite.component';
import { ResumeHeatmapComponent } from '../components/resume-heatmap.component';
import { TableauQuartiersComponent } from '../components/tableau-quartiers.component';
import { libellePeriode, messageEchec, titreMesure } from '../libelles-heatmap';
import { SuiviHeatmap } from '../suivi-heatmap';
import { zonesCarte } from '../zones-carte';

/**
 * Carte des demandes par quartier (#11) : filtres (période, catégorie), résumé, carte des densités et sa légende, puis
 * le tableau des quartiers, alternative textuelle complète de la carte. L'état vit dans `SuiviHeatmap` (fourni ici,
 * arrêté avec la page) ; les composants sont purs.
 *
 * Pendant un changement de période, la carte affichée reste (atténuée, `aria-busy`) : pas de saut de mise en page. La
 * page est chargée à la demande (route), Leaflet avec elle : rien de la carte n'alourdit le reste de l'application.
 */
@Component({
  selector: 'app-heatmap',
  standalone: true,
  imports: [
    NgIf, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    FiltresHeatmapComponent, ResumeHeatmapComponent, CarteDensiteComponent, LegendeDensiteComponent, TableauQuartiersComponent,
  ],
  providers: [SuiviHeatmap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hm">
      <header class="hm__entete">
        <div>
          <h1 class="hm__titre">Carte des demandes</h1>
          <p class="hm__sous-titre">Demandes par quartier, catégorie dominante et satisfaction des clients</p>
        </div>
        <button
          *ngIf="suivi.heatmap() !== null"
          mat-stroked-button
          type="button"
          class="hm__actualiser"
          [disabled]="suivi.enCours() !== null"
          (click)="suivi.actualiser()"
        >
          <mat-icon aria-hidden="true">refresh</mat-icon>
          Actualiser
        </button>
      </header>

      <app-filtres-heatmap
        [periode]="suivi.periode()"
        [categorie]="suivi.categorie()"
        [choix]="suivi.choix()"
        (periodeChange)="suivi.choisirPeriode($event)"
        (categorieChange)="suivi.choisirCategorie($event)"
      ></app-filtres-heatmap>

      <p class="hm__masque" role="status" aria-live="polite">{{ suivi.annonce() }}</p>

      <div *ngIf="echec() as e" class="hm__erreur" [class.hm__erreur--bandeau]="suivi.heatmap() !== null" role="alert">
        <mat-icon aria-hidden="true">{{ e.icone }}</mat-icon>
        <p>{{ e.message }}</p>
        <button mat-stroked-button type="button" class="hm__reessayer" (click)="suivi.reessayer()">Réessayer</button>
      </div>

      <!-- Pas de rôle « status » ici : la zone d'annonce polie dit déjà le chargement (une seule annonce). -->
      <div *ngIf="suivi.heatmap() === null && suivi.enCours() !== null" class="hm__attente">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement de la carte…</span>
      </div>

      <ng-container *ngIf="affichage() as a">
        <app-resume-heatmap [heatmap]="a.heatmap" [vue]="a.vue" [categorie]="suivi.categorie()"></app-resume-heatmap>

        <div *ngIf="a.heatmap.quartiers.length === 0; else carteEtTableau" class="hm__vide">
          <p class="hm__vide-titre">Aucun quartier dans le référentiel</p>
          <p class="hm__vide-texte">La carte se remplira dès que des quartiers seront enregistrés.</p>
        </div>

        <ng-template #carteEtTableau>
          <section class="hm__carte" [class.hm__carte--attente]="suivi.enCours() !== null" [attr.aria-busy]="suivi.enCours() !== null">
            <button type="button" class="hm__evitement" (click)="allerAuTableau()">Aller au tableau des quartiers</button>
            <app-carte-densite [zones]="a.zones" [libelle]="libelleCarte()"></app-carte-densite>
            <app-legende-densite [echelle]="a.vue.echelle" [titre]="titreLegende()"></app-legende-densite>
          </section>

          <app-tableau-quartiers
            [lignes]="a.vue.lignes"
            [categorie]="suivi.categorie()"
            [regles]="a.heatmap.regles"
            [periode]="a.heatmap.periode"
          ></app-tableau-quartiers>
        </ng-template>
      </ng-container>
    </div>
  `,
  styles: [`
    /* Positionné : contient la zone d'annonce masquée (.hm__masque). */
    :host { display: block; position: relative; font-family: var(--fb, inherit); }
    .hm { max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; min-width: 0; }
    .hm__entete { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .hm__titre {
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
    }
    .hm__sous-titre { margin: 0; font-size: 14px; color: var(--k-text-2); }
    .hm__actualiser, .hm__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: rgba(var(--k-primary-rgb), 0.45);
    }

    .hm__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .hm__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 40px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .hm__erreur p { margin: 0; font-size: 14px; overflow-wrap: anywhere; }
    .hm__erreur--bandeau { flex-direction: row; flex-wrap: wrap; text-align: left; padding: 12px 16px; border-radius: 14px; }
    .hm__erreur--bandeau p { flex: 1 1 220px; }
    .hm__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    .hm__carte {
      position: relative;
      display: flex; flex-direction: column; gap: 12px;
      transition: opacity 0.2s ease;
    }
    /* Pendant un changement de période : la carte précédente reste, atténuée (pas de saut de mise en page). */
    .hm__carte--attente { opacity: 0.55; }
    .hm__evitement {
      position: absolute; top: 8px; left: 56px; z-index: 2;
      padding: 8px 12px;
      border: 0; border-radius: 10px;
      background: var(--k-inverse); color: var(--k-on-inverse);
      font: inherit; font-size: 13px; font-weight: 600;
      cursor: pointer;
      /* Visible seulement au focus clavier (premier arrêt de la section, avant la carte). */
      clip-path: inset(50%);
      width: 1px; height: 1px; overflow: hidden; white-space: nowrap;
    }
    .hm__evitement:focus-visible, .hm__evitement:focus {
      clip-path: none; width: auto; height: auto; overflow: visible;
      outline: 3px solid var(--k-primary-500); outline-offset: 2px;
    }

    .hm__vide {
      padding: 48px 16px; text-align: center;
      background: var(--k-card); border: 1px dashed var(--k-card-border); border-radius: 18px;
    }
    .hm__vide-titre { margin: 0 0 6px; font-size: 16px; font-weight: 700; color: var(--k-text-strong); }
    .hm__vide-texte { margin: 0; font-size: 14px; color: var(--k-text-2); }

    .hm__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    @media (min-width: 768px) {
      .hm__titre { font-size: 24px; }
    }
  `],
})
export class HeatmapComponent implements OnInit {
  readonly suivi = inject(SuiviHeatmap);

  @ViewChild(TableauQuartiersComponent) private readonly tableau?: TableauQuartiersComponent;

  /** Ce qui est affiché : la heatmap reçue, sa vue pour le filtre, et les zones de la carte. */
  readonly affichage = computed(() => {
    const heatmap = this.suivi.heatmap();
    const vue = this.suivi.vue();
    if (heatmap === null || vue === null) {
      return null;
    }
    return { heatmap, vue, zones: zonesCarte(vue, this.suivi.categorie(), heatmap.regles) };
  });

  /** Échec à montrer : en panneau sans carte, en bandeau au-dessus de la carte gardée (qui nomme la période en échec). */
  readonly echec = computed(() => {
    const echec = this.suivi.echec();
    if (echec === null) {
      return null;
    }
    const message = messageEchec(echec.echec);
    const icone = echec.echec.type === 'ACCES_REFUSE' ? 'lock' : 'cloud_off';
    const avecCarte = this.suivi.heatmap() !== null;
    return {
      icone,
      message: avecCarte ? `La carte des ${libellePeriode(echec.periode)} n’a pas pu être chargée. ${message}` : message,
    };
  });

  readonly libelleCarte = computed(() => {
    const heatmap = this.suivi.heatmap();
    const periode = heatmap === null ? '' : ` (${libellePeriode(heatmap.periode)})`;
    return `Carte des demandes par quartier${periode}`;
  });

  readonly titreLegende = computed(() => `${titreMesure(this.suivi.categorie())} par quartier`);

  ngOnInit(): void {
    this.suivi.charger();
  }

  /** Lien d'évitement : passe la carte (et ses repères) et amène le focus au tableau. */
  allerAuTableau(): void {
    this.tableau?.focaliser();
  }
}
