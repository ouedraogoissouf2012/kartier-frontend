import { CODES_CATEGORIE_SERVICE } from '../../../../shared/categories/categorie-service';
import { ClasseDensite, EchelleDensite, classeDe, echelleDensite } from './densite.model';
import { Heatmap, QuartierHeatmap, demandesDe } from './heatmap.model';

/**
 * Vue de la heatmap pour un filtre de catégorie : ce que la carte, sa légende et le tableau montrent ensemble (mêmes
 * nombres partout). Le filtre se fait sans autre requête, sur la répartition par catégorie que le serveur renvoie en
 * entier (ADR 0004 du backend).
 */

/** Un quartier dans la vue : ses demandes pour le filtre et leur classe de densité. */
export interface LigneQuartier {
  readonly quartier: QuartierHeatmap;
  readonly demandes: number;
  readonly classe: ClasseDensite;
}

export interface VueHeatmap {
  /** Du plus demandé au moins demandé, puis par nom (ordre alphabétique français), puis par identifiant. */
  readonly lignes: readonly LigneQuartier[];
  readonly echelle: EchelleDensite;
  /** Demandes rattachées à un quartier pour le filtre (les demandes hors carte n'ont pas de catégorie ici). */
  readonly demandesSurCarte: number;
  readonly quartiersAvecDemandes: number;
}

/** Une catégorie proposée par le filtre, avec ses demandes sur la carte pendant la période. */
export interface ChoixCategorie {
  readonly code: string;
  readonly demandes: number;
}

const ORDRE_DES_NOMS = new Intl.Collator('fr', { sensitivity: 'base' });

export function vueHeatmap(heatmap: Heatmap, categorie: string | null): VueHeatmap {
  const comptes = heatmap.quartiers.map((quartier) => ({ quartier, demandes: demandesDe(quartier, categorie) }));
  const echelle = echelleDensite(comptes.reduce((max, c) => Math.max(max, c.demandes), 0));
  const lignes = comptes
    .sort(
      (a, b) =>
        b.demandes - a.demandes ||
        ORDRE_DES_NOMS.compare(a.quartier.nom, b.quartier.nom) ||
        (a.quartier.id < b.quartier.id ? -1 : a.quartier.id > b.quartier.id ? 1 : 0),
    )
    .map((c) => ({ ...c, classe: classeDe(c.demandes, echelle) }));
  return {
    lignes,
    echelle,
    demandesSurCarte: lignes.reduce((total, l) => total + l.demandes, 0),
    quartiersAvecDemandes: lignes.filter((l) => l.demandes > 0).length,
  };
}

/**
 * Catégories du filtre : les douze du backend dans son ordre (même sans demande sur la période : le choix ne change pas
 * d'une période à l'autre), puis celles que cette version du web ne connaît pas encore, par code.
 */
export function choixCategories(heatmap: Heatmap): readonly ChoixCategorie[] {
  const demandes = new Map<string, number>();
  for (const quartier of heatmap.quartiers) {
    for (const { categorie, demandes: nombre } of quartier.categories) {
      demandes.set(categorie, (demandes.get(categorie) ?? 0) + nombre);
    }
  }
  const connues: readonly string[] = CODES_CATEGORIE_SERVICE;
  const inconnues = [...demandes.keys()].filter((code) => !connues.includes(code)).sort();
  return [...connues, ...inconnues].map((code) => ({ code, demandes: demandes.get(code) ?? 0 }));
}
