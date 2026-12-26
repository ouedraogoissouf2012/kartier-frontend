import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor, NgIf, NgSwitch, NgSwitchCase } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { EtatChargement } from '../etat/etat-chargement';
import { REPERES_NIVEAUX } from './niveau-confiance';
import { NiveauConfianceComponent } from './niveau-confiance.component';
import {
  MetriqueTrustScore,
  TrustScore,
  libelleMetrique,
  longueurArcJauge,
  resumeMetrique,
} from './trust-score.model';

const RAYON_JAUGE = 52;
export const CIRCONFERENCE_JAUGE = 2 * Math.PI * RAYON_JAUGE;

/**
 * Qui regarde le score : le prestataire sur son propre profil, ou un client sur le profil public du prestataire. Les
 * textes s'adressent à lui, et seul le client reçoit la lecture en niveaux (« Confiance élevée ») qui l'aide à choisir.
 */
export type PerspectiveTrustScore = 'prestataire' | 'client';

interface TextesPerspective {
  readonly sousTitre: string;
  readonly sansScore: string;
  readonly lectureNiveau: boolean;
}

const TEXTES: Readonly<Record<PerspectiveTrustScore, TextesPerspective>> = {
  prestataire: {
    sousTitre: 'Indice de confiance calculé par Kartier à partir de votre activité',
    sansScore: 'Pas encore de Trust Score : il se calcule dès que vos premières prestations sont évaluées ou clôturées.',
    lectureNiveau: false,
  },
  client: {
    sousTitre: "Indice de confiance calculé par Kartier à partir de l'activité du prestataire",
    sansScore: "Pas encore de score : ce prestataire n'a pas encore assez d'activité sur Kartier. Son Trust Score se calcule "
      + 'dès que ses premières prestations sont évaluées ou clôturées.',
    lectureNiveau: true,
  },
};

/**
 * Trust Score d'un prestataire (backend #6) : jauge circulaire, part des critères appuyée sur des données, et détail des
 * cinq métriques. Le score vient du serveur ; une métrique sans données est dite telle, jamais comptée pour zéro. Vu par
 * un client, le score est aussi lu en niveau de confiance, avec les seuils de cette lecture.
 */
@Component({
  selector: 'app-trust-score',
  standalone: true,
  imports: [NgIf, NgFor, NgSwitch, NgSwitchCase, MatButtonModule, MatIconModule, MatProgressSpinnerModule, NiveauConfianceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="k-stat-card ts" aria-labelledby="ts-titre">
      <header class="ts__tete">
        <div class="ts__icone" aria-hidden="true"><mat-icon>shield</mat-icon></div>
        <div>
          <h2 id="ts-titre" class="ts__titre">Trust Score</h2>
          <p class="ts__sous-titre">{{ textes.sousTitre }}</p>
        </div>
      </header>

      <ng-container [ngSwitch]="etat.statut">
        <div *ngSwitchCase="'chargement'" class="ts__attente" role="status">
          <mat-spinner diameter="28"></mat-spinner>
          <span>Calcul du Trust Score…</span>
        </div>

        <div *ngSwitchCase="'erreur'" class="ts__erreur" role="alert">
          <p>{{ messageErreur }}</p>
          <button mat-stroked-button type="button" class="ts__reessayer" (click)="reessayer.emit()">Réessayer</button>
        </div>

        <div *ngSwitchCase="'pret'" class="ts__corps">
          <div class="ts__synthese">
            <div class="ts__jauge" role="img" [attr.aria-label]="libelleJauge">
              <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                <circle class="ts__piste" cx="60" cy="60" [attr.r]="rayon"></circle>
                <!-- Pas d'arc de longueur nulle : son extrémité arrondie dessinerait un point trompeur. -->
                <circle
                  *ngIf="longueurArc > 0"
                  class="ts__arc"
                  cx="60"
                  cy="60"
                  [attr.r]="rayon"
                  [attr.stroke-dasharray]="longueurArc + ' ' + circonference"
                ></circle>
              </svg>
              <div class="ts__valeur" aria-hidden="true">
                <span class="ts__score">{{ score ?? '—' }}</span>
                <span class="ts__sur">/ 100</span>
              </div>
            </div>
            <div class="ts__explication" [class.ts__explication--lecture]="textes.lectureNiveau">
              <app-niveau-confiance *ngIf="textes.lectureNiveau" [score]="score"></app-niveau-confiance>
              <p *ngIf="score === null">{{ textes.sansScore }}</p>
              <p *ngIf="score !== null && couverture < 100">
                Calculé sur {{ couverture }} % des critères ; les autres manquent encore de données.
              </p>
              <p *ngIf="textes.lectureNiveau && score !== null" class="ts__reperes">{{ reperes }}</p>
            </div>
          </div>

          <ul class="ts__metriques">
            <li
              *ngFor="let m of metriques"
              class="ts__metrique"
              [class.ts__metrique--absente]="!estRetenue(m)"
            >
              <div class="ts__m-ligne">
                <span class="ts__m-libelle">{{ libelle(m) }} <span class="ts__m-poids">{{ m.poids }} %</span></span>
                <span class="ts__m-valeur">{{ resume(m) }}</span>
              </div>
              <div *ngIf="estRetenue(m)" class="ts__m-barre" aria-hidden="true">
                <span class="ts__m-remplissage" [style.width.%]="m.valeur"></span>
              </div>
            </li>
          </ul>
        </div>
      </ng-container>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .ts { gap: 20px; height: 100%; }

    .ts__tete { display: flex; align-items: flex-start; gap: 14px; }
    .ts__icone {
      width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      background: rgba(var(--k-primary-rgb), 0.10);
    }
    .ts__icone mat-icon { color: var(--k-primary-500); }
    .ts__titre {
      font-family: var(--fd); font-size: 17px; font-weight: 700; letter-spacing: -0.02em;
      color: var(--k-text-strong); margin: 0 0 4px;
    }
    .ts__sous-titre { font-size: 13px; color: var(--k-text-2); margin: 0; }

    .ts__attente, .ts__erreur {
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
      font-size: 14px; color: var(--k-text-2);
    }
    .ts__erreur p { margin: 0; flex: 1 1 200px; color: var(--k-danger-strong); }
    .ts__reessayer { --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2); }

    .ts__corps { display: flex; flex-direction: column; gap: 20px; }
    .ts__synthese { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
    .ts__jauge { position: relative; width: 120px; height: 120px; flex-shrink: 0; }
    .ts__jauge svg { width: 100%; height: 100%; transform: rotate(-90deg); }
    .ts__piste { fill: none; stroke: var(--k-fill); stroke-width: 10; }
    .ts__arc {
      fill: none; stroke: var(--k-primary-500); stroke-width: 10; stroke-linecap: round;
      transition: stroke-dasharray 0.6s ease;
    }
    .ts__valeur {
      position: absolute; inset: 0;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .ts__score {
      font-family: var(--fd); font-size: 32px; font-weight: 700; line-height: 1;
      letter-spacing: -0.03em; color: var(--k-text-strong);
    }
    .ts__sur { font-size: 12px; color: var(--k-text-2); margin-top: 2px; }
    .ts__explication { flex: 1 1 180px; font-size: 13px; line-height: 1.5; color: var(--k-text-2); }
    .ts__explication p { margin: 0; }
    .ts__explication--lecture { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
    .ts__reperes { font-size: 12px; }

    .ts__metriques { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
    .ts__m-ligne { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; }
    .ts__m-libelle { color: var(--k-text-strong); font-weight: 600; }
    .ts__m-poids { color: var(--k-text-2); font-weight: 400; margin-left: 4px; }
    .ts__m-valeur { color: var(--k-text-2); text-align: right; white-space: nowrap; }
    .ts__metrique--absente .ts__m-valeur { font-style: italic; }
    .ts__m-barre { height: 6px; border-radius: 3px; background: var(--k-fill); margin-top: 6px; overflow: hidden; }
    .ts__m-remplissage { display: block; height: 100%; border-radius: 3px; background: var(--k-primary-500); }
  `],
})
export class TrustScoreComponent {
  @Input({ required: true }) etat!: EtatChargement<TrustScore>;
  @Input({ required: true }) perspective!: PerspectiveTrustScore;
  @Output() readonly reessayer = new EventEmitter<void>();

  readonly rayon = RAYON_JAUGE;
  readonly circonference = CIRCONFERENCE_JAUGE;
  readonly reperes = REPERES_NIVEAUX;

  get textes(): TextesPerspective {
    return TEXTES[this.perspective];
  }

  get messageErreur(): string {
    return this.etat.statut === 'erreur' ? this.etat.message : '';
  }

  private get trustScore(): TrustScore | null {
    return this.etat.statut === 'pret' ? this.etat.donnees : null;
  }

  /** Score affiché : `null` tant que le serveur ne l'a pas calculé. */
  get score(): number | null {
    const ts = this.trustScore;
    return ts !== null && ts.statut === 'CALCULE' ? ts.score : null;
  }

  get couverture(): number {
    return this.trustScore?.couverture ?? 0;
  }

  get metriques(): readonly MetriqueTrustScore[] {
    return this.trustScore?.metriques ?? [];
  }

  get longueurArc(): number {
    return longueurArcJauge(this.score, CIRCONFERENCE_JAUGE);
  }

  get libelleJauge(): string {
    return this.score === null ? 'Trust Score pas encore calculé' : `Trust Score : ${this.score} sur 100`;
  }

  estRetenue(m: MetriqueTrustScore): boolean {
    return m.statut === 'DISPONIBLE' && m.valeur !== null;
  }

  libelle(m: MetriqueTrustScore): string {
    return libelleMetrique(m.code);
  }

  resume(m: MetriqueTrustScore): string {
    return resumeMetrique(m);
  }
}
