import { ClasseRetention, classeRetention } from './classe-retention.model';
import { FenetreJalon, RetentionCohortes, RetentionJalon, SegmentCohortes } from './cohortes.model';
import { Mois } from './mois.model';
import { PlageCohortes } from './plage-cohortes.model';

/**
 * Vue des cohortes pour un segment : ce que la matrice de rétention montre (une ligne par mois d'inscription, une colonne
 * par jalon). Le filtre par type d'utilisateur se fait sans autre requête : chaque cohorte porte ses trois segments.
 */

export interface CelluleRetention {
  readonly fenetre: FenetreJalon;
  readonly retention: RetentionJalon;
  /** Inscrits du segment ce mois-là : la base du taux, écrite à côté de lui. */
  readonly inscrits: number;
  /** Classe de couleur d'une mesure ; `null` pour un jalon en cours ou sans inscrit (aucun taux). */
  readonly classe: ClasseRetention | null;
}

export interface LigneCohorte {
  readonly mois: Mois;
  readonly inscrits: number;
  readonly cellules: readonly CelluleRetention[];
}

export interface VueCohortes {
  readonly segment: SegmentCohortes;
  readonly plage: PlageCohortes;
  /** Colonnes : les jalons annoncés par le serveur, dans son ordre. */
  readonly jalons: readonly FenetreJalon[];
  /** Du plus ancien au plus récent mois (ordre du serveur) : les jalons en cours forment le triangle du bas. */
  readonly lignes: readonly LigneCohorte[];
  /** Inscrits du segment sur toute la plage. */
  readonly inscrits: number;
}

export function vueCohortes(retention: RetentionCohortes, segment: SegmentCohortes): VueCohortes {
  const jalons = retention.regles.jalons;
  const lignes = retention.cohortes.map((cohorte): LigneCohorte => {
    const { inscrits, retention: mesures } = cohorte[segment];
    return { mois: cohorte.mois, inscrits, cellules: jalons.map((fenetre, i) => cellule(fenetre, mesures[i], inscrits)) };
  });
  return {
    segment,
    plage: retention.plage,
    jalons,
    lignes,
    inscrits: lignes.reduce((total, l) => total + l.inscrits, 0),
  };
}

function cellule(fenetre: FenetreJalon, retention: RetentionJalon | undefined, inscrits: number): CelluleRetention {
  if (retention === undefined || retention.jalon !== fenetre.jalon) {
    throw new Error(`Cohortes : la mesure du jalon ${fenetre.jalon} manque ou n'est pas à sa place.`);
  }
  return { fenetre, retention, inscrits, classe: retention.statut === 'MESUREE' ? classeRetention(retention.taux) : null };
}
