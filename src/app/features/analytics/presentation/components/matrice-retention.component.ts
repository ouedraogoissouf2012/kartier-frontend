import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { ecrireMois } from '../../domain/models/mois.model';
import { CelluleRetention, VueCohortes } from '../../domain/models/vue-cohortes.model';
import { libelleMois, majuscule } from '../format-analytics';
import { libelleJalon, nombreInscrits, texteCellule, titreMatrice } from '../libelles-cohortes';

interface CelluleAffichee {
  readonly classe: string;
  readonly valeur: string;
  readonly detail: string | null;
}

interface LigneAffichee {
  readonly cle: string;
  readonly mois: string;
  readonly inscrits: string;
  readonly cellules: readonly CelluleAffichee[];
}

interface MatriceAffichee {
  readonly titre: string;
  readonly colonnes: readonly string[];
  readonly lignes: readonly LigneAffichee[];
}

/**
 * Matrice de rétention : une ligne par mois d'inscription (du plus ancien au plus récent), une colonne par jalon (J+30,
 * J+60, J+90). C'est un VRAI tableau (`caption`, en-têtes de colonnes et de lignes) : la même structure sert à l'œil et
 * au lecteur d'écran, aucune alternative ne peut diverger du graphique.
 *
 * Chaque cellule écrit sa valeur (taux, puis actifs sur inscrits) : la teinte (classe fixe de 20 points, rampe
 * séquentielle `--k-retention-<n>`) ne fait que la répéter. Un jalon « en cours » est hachuré (neutre, jamais une
 * teinte de l'échelle) et dit sa date ; « aucun inscrit » n'a ni teinte ni hachure, seulement un contour pointillé.
 */
@Component({
  selector: 'app-matrice-retention',
  standalone: true,
  imports: [NgFor, NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table class="mr">
      <caption class="mr__titre">{{ matrice.titre }}</caption>
      <thead>
        <tr>
          <th scope="col" class="mr__entete mr__entete--cohorte">Mois d’inscription</th>
          <th *ngFor="let colonne of matrice.colonnes" scope="col" class="mr__entete mr__entete--jalon">{{ colonne }}</th>
        </tr>
      </thead>
      <tbody>
        <tr *ngFor="let ligne of matrice.lignes; trackBy: parMois">
          <th scope="row" class="mr__cohorte">
            <span class="mr__mois">{{ ligne.mois }}</span>
            <span class="mr__inscrits">{{ ligne.inscrits }}</span>
          </th>
          <td *ngFor="let cellule of ligne.cellules" [class]="cellule.classe">
            <span class="mr__valeur">{{ cellule.valeur }}</span>
            <span *ngIf="cellule.detail !== null" class="mr__detail">{{ cellule.detail }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
      container: matrice / inline-size;
      padding: 12px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 16px;
    }
    .mr {
      width: 100%;
      table-layout: fixed;
      /* La surface sépare les cellules : deux teintes voisines ne se fondent jamais. */
      border-collapse: separate;
      border-spacing: 3px;
      font-variant-numeric: tabular-nums;
    }
    .mr__titre {
      padding: 0 3px 10px;
      text-align: left;
      font-size: 14px;
      font-weight: 700;
      line-height: 1.4;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .mr__entete {
      padding: 6px 4px;
      font-size: 12px;
      font-weight: 700;
      color: var(--k-text-2);
    }
    .mr__entete--cohorte { width: 34%; text-align: left; }
    .mr__entete--jalon { text-align: center; }
    .mr__cohorte {
      padding: 8px 4px;
      text-align: left;
      vertical-align: middle;
      font-weight: inherit;
    }
    .mr__mois {
      display: block;
      font-size: 14px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .mr__inscrits { display: block; font-size: 12px; color: var(--k-text-2); }

    .mr__cellule {
      padding: 8px 4px;
      border-radius: 8px;
      text-align: center;
      vertical-align: middle;
      line-height: 1.25;
    }
    .mr__valeur { display: block; font-size: 15px; font-weight: 800; letter-spacing: -0.01em; }
    .mr__detail { display: block; margin-top: 2px; font-size: 11px; font-weight: 600; overflow-wrap: anywhere; }

    /* Mesures : la teinte de leur classe, et l'encre choisie pour elle (contraste AA vérifié dans chaque thème). */
    .mr__cellule--n1 { background: var(--k-retention-1); color: var(--k-retention-encre-1); }
    .mr__cellule--n2 { background: var(--k-retention-2); color: var(--k-retention-encre-2); }
    .mr__cellule--n3 { background: var(--k-retention-3); color: var(--k-retention-encre-3); }
    .mr__cellule--n4 { background: var(--k-retention-4); color: var(--k-retention-encre-4); }
    .mr__cellule--n5 { background: var(--k-retention-5); color: var(--k-retention-encre-5); }

    /* Jalon pas encore mesurable : hachures neutres (jamais une teinte de l'échelle), texte de la carte. */
    .mr__cellule--en-cours {
      background-color: var(--k-retention-en-cours-fond);
      background-image: repeating-linear-gradient(
        135deg,
        var(--k-retention-en-cours-trait) 0 2px,
        transparent 2px 7px
      );
      color: var(--k-text-2);
    }
    .mr__cellule--en-cours .mr__valeur { font-size: 13px; font-weight: 700; color: var(--k-text-strong); }

    /* Aucun inscrit : rien à mesurer, ni teinte ni hachure (distinct d'une mesure à 0 %). */
    .mr__cellule--sans-inscrit {
      border: 1px dashed var(--k-retention-sans-inscrit);
      color: var(--k-text-2);
    }
    .mr__cellule--sans-inscrit .mr__valeur { font-size: 12px; font-weight: 600; }

    /* Place réduite (téléphone, barre latérale) : marges et textes resserrés, sans défilement horizontal. */
    @container matrice (max-width: 420px) {
      .mr { border-spacing: 2px; }
      .mr__entete--cohorte { width: 30%; }
      .mr__mois { font-size: 13px; }
      .mr__inscrits { font-size: 11px; }
      .mr__cellule { padding: 6px 2px; }
      .mr__valeur { font-size: 13px; }
      .mr__cellule--en-cours .mr__valeur, .mr__cellule--sans-inscrit .mr__valeur { font-size: 11px; }
      .mr__detail { font-size: 10.5px; }
    }

    /* Couleurs forcées (contraste élevé de Windows) : fonds et hachures disparaissent, chaque cellule garde un contour. */
    @media (forced-colors: active) {
      .mr__cellule { border: 1px solid CanvasText; }
      .mr__cellule--sans-inscrit { border-style: dashed; }
    }
  `],
})
export class MatriceRetentionComponent {
  matrice: MatriceAffichee = { titre: '', colonnes: [], lignes: [] };

  @Input({ required: true }) set vue(vue: VueCohortes) {
    this.matrice = {
      titre: titreMatrice(vue.segment, vue.plage),
      colonnes: vue.jalons.map(libelleJalon),
      lignes: vue.lignes.map((ligne) => ({
        cle: ecrireMois(ligne.mois),
        mois: majuscule(libelleMois(ligne.mois)),
        inscrits: nombreInscrits(ligne.inscrits),
        cellules: ligne.cellules.map(celluleAffichee),
      })),
    };
  }

  parMois(_indice: number, ligne: LigneAffichee): string {
    return ligne.cle;
  }
}

function celluleAffichee(cellule: CelluleRetention): CelluleAffichee {
  const { valeur, detail } = texteCellule(cellule);
  return { classe: `mr__cellule ${classeEtat(cellule)}`, valeur, detail };
}

function classeEtat(cellule: CelluleRetention): string {
  if (cellule.classe !== null) {
    return `mr__cellule--n${cellule.classe.niveau}`;
  }
  return cellule.retention.statut === 'EN_COURS' ? 'mr__cellule--en-cours' : 'mr__cellule--sans-inscrit';
}
