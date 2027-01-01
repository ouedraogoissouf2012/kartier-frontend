/**
 * Échecs de lecture des cohortes, dans les termes du domaine : l'adaptateur HTTP traduit le statut et le corps
 * `ErrorResponse` du serveur (code stable, backend #94, ADR 0009) ; la page ne voit jamais `HttpErrorResponse`.
 *
 * - HORS_LIGNE : la requête n'a pas abouti (réseau, serveur arrêté).
 * - ACCES_REFUSE : 401 ou 403 ; réservé aux administrateurs ACTIFS, vérifiés en base à chaque lecture. Motif du serveur.
 * - PLAGE_REFUSEE : 400 `PLAGE_COHORTES_INVALIDE` (mois mal écrit, plage à l'envers, trop longue, avant 2000 ou après le
 *   mois en cours du SERVEUR). Le message du serveur ne renvoie jamais la valeur reçue : il peut être montré.
 * - REFUSEE : autre refus (4xx).
 * - INDISPONIBLE : erreur du serveur (5xx) ; son message n'est jamais montré, seule sa référence (`correlationId`) l'est,
 *   pour le support.
 * - REPONSE_ILLISIBLE : la réponse ne respecte pas le contrat (version du serveur incompatible).
 */
export type EchecCohortes =
  | { readonly type: 'HORS_LIGNE' }
  | { readonly type: 'ACCES_REFUSE'; readonly motif: string | null }
  | { readonly type: 'PLAGE_REFUSEE'; readonly motif: string | null }
  | { readonly type: 'REFUSEE'; readonly motif: string | null }
  | { readonly type: 'INDISPONIBLE'; readonly reference: string | null }
  | { readonly type: 'REPONSE_ILLISIBLE' };

const TYPES: ReadonlySet<string> = new Set([
  'HORS_LIGNE', 'ACCES_REFUSE', 'PLAGE_REFUSEE', 'REFUSEE', 'INDISPONIBLE', 'REPONSE_ILLISIBLE',
]);

export function estEchecCohortes(valeur: unknown): valeur is EchecCohortes {
  return (
    typeof valeur === 'object' &&
    valeur !== null &&
    'type' in valeur &&
    typeof (valeur as { type: unknown }).type === 'string' &&
    TYPES.has((valeur as { type: string }).type)
  );
}
