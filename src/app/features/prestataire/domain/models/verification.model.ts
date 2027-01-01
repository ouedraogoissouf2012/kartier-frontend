import { StatutKyc } from '../../../../shared/kyc/statut-kyc';
import { TypeDocumentKyc } from '../../../../shared/kyc/type-document-kyc';

/**
 * Vérification d'identité du prestataire (backend #8, `GET /prestataires/kyc`, `StatutKycResponse`).
 *
 * Le badge « Identité vérifiée » suit le statut KYC, comme le prévoit l'issue frontend #7. À distinguer du drapeau
 * `verifie` du compte (bascule administrateur), qui alimente la métrique « vérification » du Trust Score : les deux ne
 * sont pas encore reliés côté backend (`DeciderKycService`, unification prévue par le badge « Artisan Certifié », #38).
 *
 * Le dossier est tel que le serveur le montre à son prestataire, validé à la lecture (`contrat-kyc-api.ts`) : une
 * pièce envoyée a un format et une date d'envoi, seule une décision a une date de décision, seul un refus a un motif.
 * Ni la pièce elle-même ni l'administrateur qui a décidé n'y figurent.
 */
export interface DossierKyc {
  readonly statut: StatutKyc;
  /** Format reconnu par le serveur aux octets de la pièce ; `null` si rien n'a été envoyé. */
  readonly typeDocument: TypeDocumentKyc | null;
  /** Date-heure du serveur (`LocalDateTime`, sans fuseau), lue par `instantServeur`. */
  readonly soumisLe: string | null;
  /** Date-heure de la validation ou du refus. */
  readonly decideLe: string | null;
  /** Explication d'un refus, rédigée par l'administrateur pour le prestataire. */
  readonly motifRefus: string | null;
}

export type TonVerification = 'succes' | 'info' | 'neutre';

export interface PresentationVerification {
  /** Badge « vérifié » accordé : seulement après validation par l'équipe. */
  readonly verifie: boolean;
  readonly libelle: string;
  readonly icone: string;
  readonly ton: TonVerification;
}

const NON_VERIFIEE: PresentationVerification = {
  verifie: false, libelle: 'Identité non vérifiée', icone: 'gpp_maybe', ton: 'neutre',
};

export function presentationVerification(statut: StatutKyc): PresentationVerification {
  switch (statut) {
    case 'APPROVED':
      return { verifie: true, libelle: 'Identité vérifiée', icone: 'verified', ton: 'succes' };
    case 'PENDING':
      return { verifie: false, libelle: 'Vérification en cours', icone: 'hourglass_top', ton: 'info' };
    case 'REJECTED':
      return { verifie: false, libelle: "Pièce d'identité refusée", icone: 'gpp_maybe', ton: 'neutre' };
    default:
      return NON_VERIFIEE;
  }
}
