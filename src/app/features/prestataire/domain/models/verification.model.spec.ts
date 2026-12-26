import { StatutKyc } from '../../../../shared/kyc/statut-kyc';
import { presentationVerification } from './verification.model';

describe('Vérification d’identité (KYC) — badge', () => {
  it("accorde le badge « Identité vérifiée » seulement quand l'équipe a validé la pièce (APPROVED)", () => {
    expect(presentationVerification('APPROVED')).toEqual({
      verifie: true, libelle: 'Identité vérifiée', icone: 'verified', ton: 'succes',
    });
  });

  it("signale l'examen en cours sans accorder le badge (PENDING)", () => {
    expect(presentationVerification('PENDING')).toEqual({
      verifie: false, libelle: 'Vérification en cours', icone: 'hourglass_top', ton: 'info',
    });
  });

  it('signale une pièce refusée sans accorder le badge (REJECTED)', () => {
    expect(presentationVerification('REJECTED')).toEqual({
      verifie: false, libelle: "Pièce d'identité refusée", icone: 'gpp_maybe', ton: 'neutre',
    });
  });

  it("dit qu'aucune pièce n'a été soumise (NOT_SUBMITTED)", () => {
    expect(presentationVerification('NOT_SUBMITTED')).toEqual({
      verifie: false, libelle: 'Identité non vérifiée', icone: 'gpp_maybe', ton: 'neutre',
    });
  });

  it("n'accorde jamais le badge à un statut inconnu (ajouté au backend plus tard)", () => {
    expect(presentationVerification('SUSPENDED' as StatutKyc).verifie).toBeFalse();
    expect(presentationVerification('SUSPENDED' as StatutKyc).libelle).toBe('Identité non vérifiée');
  });
});
