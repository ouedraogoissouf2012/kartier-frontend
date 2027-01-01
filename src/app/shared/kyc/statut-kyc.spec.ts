import { STATUTS_KYC, estStatutKyc, permetSoumission } from './statut-kyc';

describe('Statut KYC (source unique, kartier-backend StatutKyc)', () => {
  it('connaît les quatre statuts du serveur, dans son ordre', () => {
    expect(STATUTS_KYC).toEqual(['NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED']);
  });

  it('reconnaît un statut du serveur, et seulement lui (casse comprise)', () => {
    for (const statut of STATUTS_KYC) {
      expect(estStatutKyc(statut)).withContext(statut).toBeTrue();
    }
    for (const inconnu of ['SUSPENDED', 'pending', '', 'APPROVED ']) {
      expect(estStatutKyc(inconnu)).withContext(inconnu).toBeFalse();
    }
  });

  it("permet l'envoi d'une pièce si rien n'a été soumis ou après un refus (StatutKyc.permetSoumission)", () => {
    expect(permetSoumission('NOT_SUBMITTED')).toBeTrue();
    expect(permetSoumission('REJECTED')).toBeTrue();
  });

  it("refuse l'envoi pendant l'examen, après validation, et pour un statut inconnu (le serveur répondrait 409)", () => {
    expect(permetSoumission('PENDING')).toBeFalse();
    expect(permetSoumission('APPROVED')).toBeFalse();
    expect(permetSoumission('SUSPENDED')).toBeFalse();
  });
});
