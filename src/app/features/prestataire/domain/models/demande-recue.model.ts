import { CategorieService } from '../../../../shared/categories/categorie-service';

/**
 * Statuts d'une demande, ceux du backend (`domain/model/StatutDemande.java`). OUVERTE → EN_COURS | ANNULEE ;
 * EN_COURS → TERMINEE ; TERMINEE et ANNULEE sont définitifs.
 */
export const STATUTS_DEMANDE = ['OUVERTE', 'EN_COURS', 'TERMINEE', 'ANNULEE'] as const;
export type StatutDemande = (typeof STATUTS_DEMANDE)[number];

/** Une demande reçue par le prestataire connecté (`DemandeResponse` de `GET /demandes/recues`). */
export interface DemandeRecue {
  readonly id: string;
  readonly clientId: string;
  readonly clientNom: string;
  readonly prestataireId: string;
  readonly prestataireNom: string;
  /** Code de catégorie ; une catégorie inconnue reste affichable (voir `presentationCategorie`). */
  readonly categorie: CategorieService | string;
  readonly titre: string;
  readonly description: string | null;
  readonly adresse: string | null;
  readonly statut: StatutDemande;
  /** Date-heure locale du serveur, ISO 8601 sans fuseau (`LocalDateTime`). */
  readonly createdAt: string;
  readonly updatedAt: string | null;
}

/** Nature visuelle d'une action : principale, destructive ou d'achèvement. */
export type TonAction = 'principal' | 'danger' | 'succes';

/** Statut qu'une transition peut atteindre : aucune ne ramène une demande à OUVERTE. */
export type StatutCible = Exclude<StatutDemande, 'OUVERTE'>;

export interface ActionPrestataire {
  readonly cible: StatutCible;
  readonly libelle: string;
  readonly icone: string;
  readonly ton: TonAction;
}

const ACCEPTER: ActionPrestataire = { cible: 'EN_COURS', libelle: 'Accepter', icone: 'check', ton: 'principal' };
const REFUSER: ActionPrestataire = { cible: 'ANNULEE', libelle: 'Refuser', icone: 'close', ton: 'danger' };
const TERMINER: ActionPrestataire = { cible: 'TERMINEE', libelle: 'Marquer terminée', icone: 'done_all', ton: 'succes' };

/**
 * Actions rapides que le prestataire peut faire sur une demande dans ce statut : les transitions de
 * `StatutDemande.suivantsPossibles()` qu'il est autorisé à faire (`autorisesVers`, côté backend). Le backend reste
 * l'autorité : il refuse (409) une transition devenue impossible entre-temps.
 */
export function actionsPrestataire(statut: StatutDemande): readonly ActionPrestataire[] {
  switch (statut) {
    case 'OUVERTE':
      return [ACCEPTER, REFUSER];
    case 'EN_COURS':
      return [TERMINER];
    default:
      return [];
  }
}

/** Filtre de la liste : toutes les demandes, ou un statut. */
export const FILTRES_STATUT = ['TOUTES', ...STATUTS_DEMANDE] as const;
export type FiltreStatut = (typeof FILTRES_STATUT)[number];

export function filtrerParStatut(demandes: readonly DemandeRecue[], filtre: FiltreStatut): readonly DemandeRecue[] {
  return filtre === 'TOUTES' ? demandes : demandes.filter((d) => d.statut === filtre);
}

export type CompteParFiltre = Readonly<Record<FiltreStatut, number>>;

export function compterParStatut(demandes: readonly DemandeRecue[]): CompteParFiltre {
  const compte: Record<FiltreStatut, number> = { TOUTES: demandes.length, OUVERTE: 0, EN_COURS: 0, TERMINEE: 0, ANNULEE: 0 };
  for (const d of demandes) {
    if (estStatutConnu(d.statut)) {
      compte[d.statut] += 1;
    }
  }
  return compte;
}

const LIBELLES_STATUT: Readonly<Record<StatutDemande, string>> = {
  OUVERTE: 'Ouverte',
  EN_COURS: 'En cours',
  TERMINEE: 'Terminée',
  ANNULEE: 'Annulée',
};

const LIBELLES_FILTRE: Readonly<Record<FiltreStatut, string>> = {
  TOUTES: 'Toutes',
  OUVERTE: 'Ouvertes',
  EN_COURS: 'En cours',
  TERMINEE: 'Terminées',
  ANNULEE: 'Annulées',
};

export function libelleStatut(statut: string): string {
  return estStatutConnu(statut) ? LIBELLES_STATUT[statut] : statut;
}

export function libelleFiltre(filtre: FiltreStatut): string {
  return LIBELLES_FILTRE[filtre];
}

const MESSAGES_TRANSITION: Readonly<Record<StatutCible, string>> = {
  EN_COURS: 'Demande acceptée',
  ANNULEE: 'Demande refusée',
  TERMINEE: 'Prestation marquée terminée',
};

export function messageApresTransition(cible: StatutCible): string {
  return MESSAGES_TRANSITION[cible];
}

export function estStatutConnu(statut: string): statut is StatutDemande {
  return (STATUTS_DEMANDE as readonly string[]).includes(statut);
}
