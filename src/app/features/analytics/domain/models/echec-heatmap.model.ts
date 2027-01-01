/**
 * Échecs de lecture de la heatmap, dans les termes du domaine : l'adaptateur HTTP traduit le statut et le corps
 * `ErrorResponse` du serveur ; la page ne voit jamais `HttpErrorResponse`.
 *
 * - HORS_LIGNE : la requête n'a pas abouti (réseau, serveur arrêté).
 * - ACCES_REFUSE : 401 ou 403 ; réservé aux administrateurs ACTIFS, vérifiés en base à chaque lecture (un compte
 *   désactivé est refusé même si sa session est ouverte). Le motif est celui du serveur, s'il en donne un.
 * - REFUSEE : autre refus (4xx), par exemple une période que le serveur n'accepterait plus.
 * - INDISPONIBLE : erreur du serveur (5xx) ; son message n'est jamais montré.
 * - REPONSE_ILLISIBLE : la réponse ne respecte pas le contrat (version du serveur incompatible).
 */
export type EchecHeatmap =
  | { readonly type: 'HORS_LIGNE' }
  | { readonly type: 'ACCES_REFUSE'; readonly motif: string | null }
  | { readonly type: 'REFUSEE'; readonly motif: string | null }
  | { readonly type: 'INDISPONIBLE' }
  | { readonly type: 'REPONSE_ILLISIBLE' };

const TYPES: ReadonlySet<string> = new Set(['HORS_LIGNE', 'ACCES_REFUSE', 'REFUSEE', 'INDISPONIBLE', 'REPONSE_ILLISIBLE']);

export function estEchecHeatmap(valeur: unknown): valeur is EchecHeatmap {
  return (
    typeof valeur === 'object' &&
    valeur !== null &&
    'type' in valeur &&
    typeof (valeur as { type: unknown }).type === 'string' &&
    TYPES.has((valeur as { type: string }).type)
  );
}
