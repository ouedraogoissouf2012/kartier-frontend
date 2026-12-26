import { instantServeur } from '../../../../shared/format/date-serveur';

/**
 * Cycle de vie d'un devis (backend #49, `StatutDevis.java`) : il naît PROPOSE et en sort une seule fois, vers ACCEPTE
 * ou REFUSE (décision du client) ou REMPLACE (nouvelle proposition du prestataire). Ces trois statuts sont définitifs.
 */
export const STATUTS_DEVIS = ['PROPOSE', 'ACCEPTE', 'REFUSE', 'REMPLACE'] as const;
export type StatutDevis = (typeof STATUTS_DEVIS)[number];

/** Un devis d'une demande (`DevisResponse`). */
export interface Devis {
  readonly id: string;
  readonly demandeId: string;
  readonly prestataireId: string;
  /** Montant en francs CFA (entier). Une fois le devis accepté, c'est la seule source du montant à payer. */
  readonly montantXof: number;
  readonly description: string;
  /** Statut du backend ; un statut inconnu reste affichable. */
  readonly statut: StatutDevis | string;
  readonly proposeLe: string;
  /** Au-delà, un devis en attente ne peut plus être accepté (il reste refusable). */
  readonly expireLe: string;
  /** Date d'acceptation, de refus ou de remplacement ; `null` tant que le devis est en attente. */
  readonly clotureLe: string | null;
}

/**
 * Vrai si le devis est en attente et que son échéance est atteinte (`Devis.estExpire` du backend). L'échéance est une
 * heure locale du serveur, comparée à l'heure locale du navigateur : le serveur reste l'autorité (409 sinon).
 */
export function estExpire(devis: Devis, maintenant: Date): boolean {
  const echeance = instantServeur(devis.expireLe);
  return devis.statut === 'PROPOSE' && echeance !== null && maintenant.getTime() >= echeance.getTime();
}

/** Ce que le client peut faire d'un devis, selon les règles du backend (`Devis.accepter`, `Devis.refuser`). */
export interface ActionsDevis {
  /** En attente, non expiré, et demande encore ouverte aux devis (OUVERTE ou EN_COURS). */
  readonly accepter: boolean;
  /** En attente : un devis expiré ou une demande close n'empêchent pas de refuser. */
  readonly refuser: boolean;
}

export function actionsDevis(devis: Devis, statutDemande: string, maintenant: Date): ActionsDevis {
  const enAttente = devis.statut === 'PROPOSE';
  const demandeOuverteAuxDevis = statutDemande === 'OUVERTE' || statutDemande === 'EN_COURS';
  return {
    accepter: enAttente && demandeOuverteAuxDevis && !estExpire(devis, maintenant),
    refuser: enAttente,
  };
}

/** Présentation d'un statut de devis : libellé et puce du design system. */
export interface PresentationStatutDevis {
  readonly libelle: string;
  /** Suffixe de puce `.k-chip-*` (mêmes couleurs sémantiques que les statuts de demande). */
  readonly puce: 'ouverte' | 'en_cours' | 'terminee' | 'annulee';
}

export function presentationStatutDevis(devis: Devis, maintenant: Date): PresentationStatutDevis {
  switch (devis.statut) {
    case 'PROPOSE':
      return estExpire(devis, maintenant)
        ? { libelle: 'Expiré', puce: 'annulee' }
        : { libelle: 'En attente de votre réponse', puce: 'ouverte' };
    case 'ACCEPTE':
      return { libelle: 'Accepté', puce: 'terminee' };
    case 'REFUSE':
      return { libelle: 'Refusé', puce: 'annulee' };
    case 'REMPLACE':
      return { libelle: 'Remplacé', puce: 'annulee' };
    default:
      return { libelle: devis.statut, puce: 'annulee' };
  }
}
