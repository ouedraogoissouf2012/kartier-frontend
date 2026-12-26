/**
 * Vérification d'identité du prestataire (backend #8, `GET /prestataires/kyc`, `StatutKycResponse`).
 *
 * Le badge « Identité vérifiée » suit le statut KYC, comme le prévoit l'issue frontend #7. À distinguer du drapeau
 * `verifie` du compte (bascule administrateur), qui alimente la métrique « vérification » du Trust Score : les deux ne
 * sont pas encore reliés côté backend (`DeciderKycService`, unification prévue par le badge « Artisan Certifié », #38).
 */
export type StatutKyc = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface DossierKyc {
  readonly statut: StatutKyc;
  readonly typeDocument: string | null;
  readonly soumisLe: string | null;
  readonly decideLe: string | null;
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
