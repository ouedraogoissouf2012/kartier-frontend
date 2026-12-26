import { CategorieService } from '../../../../shared/categories/categorie-service';
import { StatutDemande, estStatutConnu } from '../../../../shared/demandes/statut-demande';

/** Une demande du client connecté (`DemandeResponse` de `GET /demandes/mes-demandes`). */
export interface DemandeClient {
  readonly id: string;
  /** Prestataire sollicité ; `null` pour une demande sans prestataire désigné (le backend l'autorise). */
  readonly prestataireId: string | null;
  readonly prestataireNom: string | null;
  /** Code de catégorie ; une catégorie inconnue reste affichable (voir `presentationCategorie`). */
  readonly categorie: CategorieService | string;
  readonly titre: string;
  readonly description: string | null;
  readonly adresse: string | null;
  /** Statut du backend ; un statut inconnu (ajouté au backend avant le frontend) reste affichable. */
  readonly statut: StatutDemande | string;
  /**
   * Date-heure locale du serveur, ISO 8601 sans fuseau (`LocalDateTime`). `null` dans les réponses de `POST /demandes`
   * et `PUT /demandes/{id}/statut` : le backend y renvoie des horodatages vides (mesuré sur le jar de main), seule la
   * liste les donne.
   */
  readonly createdAt: string | null;
  /**
   * Dernière écriture de la demande. Seuls la création et les changements de statut écrivent une demande (backend main :
   * `CreateDemandeService`, `UpdateDemandeStatutService`) : hors statut OUVERTE, c'est la date du dernier changement de
   * statut. Les dates des statuts intermédiaires ne sont pas conservées (backend #56).
   */
  readonly updatedAt: string | null;
}

/** Demande envoyée depuis un résultat de recherche (`POST /demandes`, `CreateDemandeRequest`). */
export interface NouvelleDemande {
  readonly prestataireId: string;
  readonly categorie: CategorieService | string;
  readonly titre: string;
  readonly description: string | null;
  readonly adresse: string | null;
}

/** Contraintes du backend (`CreateDemandeRequest`), reprises par le formulaire. */
export const CONTRAINTES_DEMANDE = { titreMax: 150, descriptionMax: 1000, adresseMax: 255 } as const;

/**
 * Le client peut annuler sa demande tant qu'elle est ouverte : c'est la seule transition qui lui est permise
 * (`StatutDemande.autorisesVers(ANNULEE)` contient CLIENT depuis OUVERTE). Le serveur reste l'autorité (409 sinon).
 */
export function peutEtreAnnulee(statut: string): boolean {
  return statut === 'OUVERTE';
}

const LIBELLES_STATUT: Readonly<Record<StatutDemande, string>> = {
  OUVERTE: 'En attente',
  EN_COURS: 'En cours',
  TERMINEE: 'Terminée',
  ANNULEE: 'Annulée',
};

/**
 * Libellé d'un statut pour le client. ANNULEE se dit « Annulée » et non « Refusée » : le refus du prestataire et
 * l'annulation par le client aboutissent au même statut, et rien ne permet de les distinguer (backend #56).
 */
export function libelleStatutClient(statut: string): string {
  return estStatutConnu(statut) ? LIBELLES_STATUT[statut] : statut;
}

// ── Frise du statut ────────────────────────────────────────────────────────────────────────────────────────────────

export type CodeEtape = 'ENVOYEE' | 'ACCEPTEE' | 'TERMINEE' | 'ANNULEE' | 'INCONNUE';

/** Une étape du parcours d'une demande. */
export interface EtapeSuivi {
  readonly code: CodeEtape;
  readonly libelle: string;
  /** Étape franchie (la demande y est passée ou s'y trouve). */
  readonly atteinte: boolean;
  /** Étape où se trouve la demande. */
  readonly courante: boolean;
  /** Date connue de l'étape ; `null` si elle n'est pas encore atteinte ou si le backend ne l'a pas conservée. */
  readonly date: string | null;
}

function etape(code: CodeEtape, libelle: string, etat: 'passee' | 'courante' | 'a-venir', date: string | null = null): EtapeSuivi {
  return { code, libelle, atteinte: etat !== 'a-venir', courante: etat === 'courante', date: etat === 'a-venir' ? null : date };
}

/**
 * Parcours d'une demande, déduit de son statut et de la machine d'états du backend : une demande annulée n'a jamais
 * été acceptée (ANNULEE ne vient que d'OUVERTE), une demande terminée l'a forcément été (TERMINEE ne vient que
 * d'EN_COURS). Dates : l'envoi (`createdAt`) et l'étape courante (`updatedAt`, dernier changement de statut) ; la date
 * d'une étape intermédiaire franchie n'est pas conservée par le backend (#56) et reste `null`.
 */
export function etapesSuivi(demande: DemandeClient): readonly EtapeSuivi[] {
  const envoi = demande.createdAt;
  const dernierChangement = demande.updatedAt;
  switch (demande.statut) {
    case 'OUVERTE':
      return [
        etape('ENVOYEE', 'Demande envoyée', 'courante', envoi),
        etape('ACCEPTEE', 'Acceptée', 'a-venir'),
        etape('TERMINEE', 'Terminée', 'a-venir'),
      ];
    case 'EN_COURS':
      return [
        etape('ENVOYEE', 'Demande envoyée', 'passee', envoi),
        etape('ACCEPTEE', 'Acceptée', 'courante', dernierChangement),
        etape('TERMINEE', 'Terminée', 'a-venir'),
      ];
    case 'TERMINEE':
      return [
        etape('ENVOYEE', 'Demande envoyée', 'passee', envoi),
        etape('ACCEPTEE', 'Acceptée', 'passee'),
        etape('TERMINEE', 'Terminée', 'courante', dernierChangement),
      ];
    case 'ANNULEE':
      return [
        etape('ENVOYEE', 'Demande envoyée', 'passee', envoi),
        etape('ANNULEE', 'Annulée', 'courante', dernierChangement),
      ];
    default:
      return [
        etape('ENVOYEE', 'Demande envoyée', 'passee', envoi),
        etape('INCONNUE', demande.statut, 'courante', dernierChangement),
      ];
  }
}
