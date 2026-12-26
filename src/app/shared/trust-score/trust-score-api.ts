import { Facultatif, nombreFacultatif as nombre } from '../../core/http/champs-facultatifs';
import { CodeMetrique, MetriqueTrustScore, StatutMetrique, StatutTrustScore, TrustScore } from './trust-score.model';

/**
 * Contrat JSON de `GET /prestataires/{id}/trust-score` (`TrustScoreResponse`, backend main) et sa traduction en modèle,
 * partagés par les espaces qui lisent le Trust Score complet (prestataire, client). Un champ facultatif absent devient
 * `null`.
 */
export interface TrustScoreApi {
  prestataireId: string;
  statut: StatutTrustScore;
  score?: Facultatif<number>;
  couverture: number;
  metriques?: Facultatif<
    { code: CodeMetrique; poids: number; statut: StatutMetrique; valeur?: Facultatif<number>; observations?: Facultatif<number> }[]
  >;
}

export function versTrustScore(t: TrustScoreApi): TrustScore {
  return {
    prestataireId: t.prestataireId,
    statut: t.statut,
    score: nombre(t.score),
    couverture: t.couverture,
    metriques: (t.metriques ?? []).map(
      (m): MetriqueTrustScore => ({
        code: m.code,
        poids: m.poids,
        statut: m.statut,
        valeur: nombre(m.valeur),
        observations: nombre(m.observations),
      }),
    ),
  };
}
