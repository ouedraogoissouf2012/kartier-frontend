import { formaterFcfa } from '../../../../shared/format/montant-fcfa';

/**
 * Statuts d'un séquestre (backend #5, `StatutSequestre.java`) : PENDING (devis accepté, aucun fonds reçu), HELD (fonds
 * détenus par Kartier), RELEASED / REFUNDED / SPLIT (fonds attribués, définitivement), CANCELLED (demande annulée avant
 * tout paiement).
 */
export const STATUTS_SEQUESTRE = ['PENDING', 'HELD', 'RELEASED', 'REFUNDED', 'SPLIT', 'CANCELLED'] as const;
export type StatutSequestre = (typeof STATUTS_SEQUESTRE)[number];

/** Ce que les litiges imposent aux fonds (`EtatFondsLitige.java`). */
export type EtatFondsLitige = 'LIBRE' | 'BLOQUE' | 'DECISION_A_APPLIQUER';

/** Pourquoi le séquestre a été clos (`MotifCloture.java`). */
export type MotifCloture = 'CONFIRMATION_CLIENT' | 'LIBERATION_AUTOMATIQUE' | 'DECISION_LITIGE' | 'DEMANDE_ANNULEE';

/** Transmission de l'ordre de règlement au prestataire de paiement : jamais la preuve que l'argent est arrivé. */
export type StatutReglement = 'A_TRANSMETTRE' | 'TRANSMIS';

/** Séquestre des fonds d'une demande (`SequestreResponse`, `GET /demandes/{id}/sequestre`). */
export interface Sequestre {
  readonly id: string;
  readonly demandeId: string;
  readonly devisId: string;
  /** Montant du devis accepté, figé à l'ouverture. */
  readonly montantXof: number;
  readonly statut: StatutSequestre | string;
  readonly creeLe: string;
  readonly encaisseLe: string | null;
  readonly motifCloture: MotifCloture | string | null;
  readonly closLe: string | null;
  readonly partPrestataireXof: number | null;
  readonly partClientXof: number | null;
  readonly reglement: StatutReglement | string | null;
  readonly reglementTransmisLe: string | null;
  readonly etatLitige: EtatFondsLitige | string;
  /** Date de libération au prestataire si rien ne change ; `null` si aucune n'est prévue. */
  readonly liberationAutomatiqueLe: string | null;
}

/**
 * Le client peut confirmer la prestation et libérer les fonds au prestataire seulement si Kartier les détient, que la
 * prestation est terminée et qu'aucun litige n'est en cours ni tranché (`Sequestre.libererSurConfirmation`). Le
 * serveur reste l'autorité : il refuse (409) une libération devenue impossible entre-temps.
 */
export function peutLiberer(sequestre: Sequestre, statutDemande: string): boolean {
  return sequestre.statut === 'HELD' && statutDemande === 'TERMINEE' && sequestre.etatLitige === 'LIBRE';
}

export type TonSequestre = 'attente' | 'detenu' | 'regle' | 'neutre';

export interface PresentationSequestre {
  readonly libelle: string;
  readonly ton: TonSequestre;
  readonly explication: string;
}

const MOTIFS: Readonly<Record<MotifCloture, string>> = {
  CONFIRMATION_CLIENT: 'sur votre confirmation',
  LIBERATION_AUTOMATIQUE: 'à la fin du délai de signalement',
  DECISION_LITIGE: 'selon la décision du litige',
  DEMANDE_ANNULEE: 'la demande ayant été annulée',
};

function motif(sequestre: Sequestre): string {
  const code = sequestre.motifCloture;
  return code !== null && code in MOTIFS ? ` (${MOTIFS[code as MotifCloture]})` : '';
}

/** Ce que le client doit comprendre de l'état de ses fonds. */
export function presentationSequestre(sequestre: Sequestre): PresentationSequestre {
  switch (sequestre.statut) {
    case 'PENDING':
      return {
        libelle: 'Paiement attendu',
        ton: 'attente',
        explication: 'Le devis est accepté. Kartier n’a encore reçu aucun paiement pour cette demande.',
      };
    case 'HELD':
      return {
        libelle: 'Fonds détenus par Kartier',
        ton: 'detenu',
        explication: 'Votre paiement est conservé par Kartier jusqu’à la fin de la prestation.',
      };
    case 'RELEASED':
      return { libelle: 'Versé au prestataire', ton: 'regle', explication: `Les fonds ont été attribués au prestataire${motif(sequestre)}.` };
    case 'REFUNDED':
      return { libelle: 'Remboursé', ton: 'regle', explication: `Les fonds vous ont été attribués en remboursement${motif(sequestre)}.` };
    case 'SPLIT':
      return {
        libelle: 'Réparti',
        ton: 'regle',
        explication: `Les fonds ont été répartis entre vous et le prestataire${motif(sequestre)}.`,
      };
    case 'CANCELLED':
      return { libelle: 'Annulé', ton: 'neutre', explication: 'La demande a été annulée avant tout paiement : aucun paiement n’est attendu.' };
    default:
      return { libelle: sequestre.statut, ton: 'neutre', explication: '' };
  }
}

/** Avertissement imposé par les litiges ; `null` quand les règles ordinaires s'appliquent. */
export function avertissementLitige(sequestre: Sequestre): string | null {
  switch (sequestre.etatLitige) {
    case 'BLOQUE':
      return 'Un litige est en cours : les fonds restent bloqués jusqu’à sa résolution.';
    case 'DECISION_A_APPLIQUER':
      return 'Un litige a été tranché : les fonds suivent sa décision.';
    default:
      return null;
  }
}

/** Répartition des fonds attribués, une ligne par bénéficiaire servi. Vide tant que rien n'est attribué. */
export function repartition(sequestre: Sequestre): readonly string[] {
  const lignes: string[] = [];
  if (sequestre.partPrestataireXof !== null && sequestre.partPrestataireXof > 0) {
    lignes.push(`Prestataire : ${formaterFcfa(sequestre.partPrestataireXof)}`);
  }
  if (sequestre.partClientXof !== null && sequestre.partClientXof > 0) {
    lignes.push(`Vous : ${formaterFcfa(sequestre.partClientXof)}`);
  }
  return lignes;
}
