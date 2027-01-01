import { Mois } from './mois.model';
import { PlageCohortes } from './plage-cohortes.model';

/**
 * Rétention des cohortes mensuelles d'inscrits, telle que le serveur la calcule (`GET /admin/analytics/cohorts`, backend
 * #17, ADR 0006). Des comptes seulement : aucun identifiant ni aucune donnée de personne.
 *
 * - Cohorte : les clients et prestataires inscrits pendant un mois civil (comptes désactivés compris, administrateurs
 *   exclus). Toutes les cohortes de la plage sont présentes, même sans inscrit : l'axe des mois est continu.
 * - Actif à J+N : au moins une interaction (action datée faite par l'utilisateur lui-même : demande, message, devis, note,
 *   litige, paiement…) dans les 30 jours qui précèdent J+N. Les connexions ne sont pas enregistrées.
 * - Un jalon n'est mesuré qu'une fois observable pour tout le mois (`observableLe`) : avant, EN_COURS, sans actifs ni
 *   taux (jamais 0 %) ; observable mais sans inscrit : SANS_INSCRIT.
 */

/** Segments d'une cohorte, dans l'ordre du filtre : tous les inscrits, puis par type d'utilisateur. */
export const SEGMENTS_COHORTES = ['ensemble', 'clients', 'prestataires'] as const;

export type SegmentCohortes = (typeof SEGMENTS_COHORTES)[number];

export const SEGMENT_PAR_DEFAUT: SegmentCohortes = 'ensemble';

export function estSegmentCohortes(texte: string): texte is SegmentCohortes {
  return (SEGMENTS_COHORTES as readonly string[]).includes(texte);
}

/** Fenêtre d'activité d'un jalon, en jours après l'inscription : [debutJours, finJours[. */
export interface FenetreJalon {
  /** Code du jalon (`J30`, `J60`, `J90`). */
  readonly jalon: string;
  readonly debutJours: number;
  readonly finJours: number;
}

export interface ReglesRetention {
  /** Durée de la fenêtre d'activité de chaque jalon, en jours (30). */
  readonly fenetreActiviteJours: number;
  /** Jalons mesurés, dans l'ordre (colonnes de la matrice). */
  readonly jalons: readonly FenetreJalon[];
}

interface MesureJalon {
  readonly jalon: string;
  /** Instant à partir duquel le jalon est mesurable pour tout le mois (1er du mois suivant + N jours). */
  readonly observableLe: Date;
}

export type RetentionJalon =
  | (MesureJalon & {
      readonly statut: 'MESUREE';
      readonly actifs: number;
      /** Part des actifs parmi les inscrits, en %, au dixième. */
      readonly taux: number;
    })
  | (MesureJalon & { readonly statut: 'EN_COURS' })
  | (MesureJalon & { readonly statut: 'SANS_INSCRIT' });

export interface SegmentInscrits {
  /** Inscrits du mois dans ce segment, comptes désactivés compris. */
  readonly inscrits: number;
  /** Une mesure par jalon des règles, dans le même ordre. */
  readonly retention: readonly RetentionJalon[];
}

export interface CohorteMensuelle {
  readonly mois: Mois;
  /** Clients et prestataires ensemble (taux de la somme des effectifs, pas moyenne des taux). */
  readonly ensemble: SegmentInscrits;
  readonly clients: SegmentInscrits;
  readonly prestataires: SegmentInscrits;
}

export interface RetentionCohortes {
  readonly plage: PlageCohortes;
  /** Instant du calcul : fixe ce qui est observable. */
  readonly calculeLe: Date;
  /** Jusqu'à quand le serveur sert ce calcul depuis son cache (exclu). */
  readonly valableJusqua: Date;
  readonly regles: ReglesRetention;
  /** Une cohorte par mois de la plage, du plus ancien au plus récent. */
  readonly cohortes: readonly CohorteMensuelle[];
}

/** Inscrits de la plage dans chaque segment. */
export function inscritsParSegment(retention: RetentionCohortes): Readonly<Record<SegmentCohortes, number>> {
  const somme = (segment: SegmentCohortes): number => retention.cohortes.reduce((total, c) => total + c[segment].inscrits, 0);
  return { ensemble: somme('ensemble'), clients: somme('clients'), prestataires: somme('prestataires') };
}
