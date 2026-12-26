import { Coordonnees } from '../../../shared/geo/coordonnees';
import { Teinte } from '../domain/models/densite.model';
import { ReglesSatisfaction } from '../domain/models/heatmap.model';
import { VueHeatmap } from '../domain/models/vue-heatmap.model';
import { detailsZone, nomZone } from './libelles-heatmap';

/** Ce que la carte dessine pour un quartier : sa zone, sa teinte de densité et ses textes (déjà rédigés). */
export interface ZoneCarte {
  readonly id: string;
  readonly centre: Coordonnees;
  readonly rayonKm: number;
  /** Demandes pour le filtre, affichées au centre de la zone. */
  readonly demandes: number;
  readonly teinte: Teinte;
  /** Nom accessible du repère : « Angré : 7 demandes ». */
  readonly nom: string;
  /** Lignes de l'infobulle (survol, focus, toucher). */
  readonly details: readonly string[];
}

/**
 * Zones de la carte pour la vue affichée, de la moins à la plus demandée : là où deux zones se chevauchent, la plus
 * demandée est dessinée par-dessus.
 */
export function zonesCarte(vue: VueHeatmap, categorie: string | null, regles: ReglesSatisfaction): readonly ZoneCarte[] {
  return [...vue.lignes].reverse().map((ligne) => ({
    id: ligne.quartier.id,
    centre: ligne.quartier.centre,
    rayonKm: ligne.quartier.rayonKm,
    demandes: ligne.demandes,
    teinte: ligne.classe.teinte,
    nom: nomZone(ligne, categorie),
    details: detailsZone(ligne, categorie, regles),
  }));
}
