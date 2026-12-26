import { EchecKyc, NatureEchecKyc, enEchecKyc, peutReessayer } from './echec-kyc.model';

describe('Échec d’un échange KYC', () => {
  it('garde sa nature et le motif du serveur, sans les mettre dans le message (journaux)', () => {
    const echec = new EchecKyc('CONFLIT', 'Votre pièce est en cours d’examen');
    expect(echec).toBeInstanceOf(Error);
    expect(echec.nature).toBe('CONFLIT');
    expect(echec.motif).toBe('Votre pièce est en cours d’examen');
    expect(echec.message).toBe('Vérification d’identité : échec CONFLIT');
    expect(new EchecKyc('HORS_LIGNE').motif).toBeNull();
  });

  it('ramène toute autre erreur à un échec inconnu, sans motif', () => {
    const connu = new EchecKyc('TROP_VOLUMINEUSE', 'Trop lourd');
    expect(enEchecKyc(connu)).toBe(connu);
    for (const autre of [new Error('boom'), 'texte', null, undefined, { status: 409 }]) {
      const echec = enEchecKyc(autre);
      expect(echec.nature).toBe('INCONNUE');
      expect(echec.motif).toBeNull();
    }
  });

  it('ne propose de réessayer tel quel que hors ligne ou après une erreur inconnue', () => {
    const toutes: NatureEchecKyc[] = [
      'HORS_LIGNE', 'SESSION_EXPIREE', 'ACCES_REFUSE', 'CONFLIT', 'PIECE_REFUSEE', 'TROP_VOLUMINEUSE', 'INCONNUE',
    ];
    expect(toutes.filter(peutReessayer)).toEqual(['HORS_LIGNE', 'INCONNUE']);
  });
});
