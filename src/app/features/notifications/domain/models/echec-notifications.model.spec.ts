import { EchecNotifications, enEchecNotifications, peutReessayer } from './echec-notifications.model';

describe('EchecNotifications', () => {
  it('porte sa nature et un message technique qui la nomme', () => {
    const echec = new EchecNotifications('HORS_LIGNE');
    expect(echec.nature).toBe('HORS_LIGNE');
    expect(echec.name).toBe('EchecNotifications');
    expect(echec.message).toContain('HORS_LIGNE');
    expect(echec instanceof Error).toBeTrue();
  });

  it('enEchecNotifications garde un échec déjà typé tel quel', () => {
    const echec = new EchecNotifications('INTROUVABLE');
    expect(enEchecNotifications(echec)).toBe(echec);
  });

  it('enEchecNotifications ramène toute autre erreur à un échec inconnu', () => {
    for (const erreur of [new Error('boum'), 'texte', null, undefined, { status: 0 }]) {
      expect(enEchecNotifications(erreur).nature).withContext(String(erreur)).toBe('INCONNUE');
    }
  });

  it('une nouvelle tentative a un sens, sauf quand le service est introuvable', () => {
    expect(peutReessayer('HORS_LIGNE')).toBeTrue();
    expect(peutReessayer('INCONNUE')).toBeTrue();
    expect(peutReessayer('INTROUVABLE')).toBeFalse();
  });
});
