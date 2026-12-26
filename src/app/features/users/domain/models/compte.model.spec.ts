import { unCompte } from '../../testing/donnees';
import {
  estPrestataire,
  estRoleConnu,
  libelleRole,
  peutBasculerActivation,
  peutBasculerVerification,
  presentationRole,
} from './compte.model';

describe('Compte (administration)', () => {
  describe('rôles', () => {
    it('reconnaît les trois rôles du backend, et seulement eux', () => {
      expect(estRoleConnu('CLIENT')).toBeTrue();
      expect(estRoleConnu('PRESTATAIRE')).toBeTrue();
      expect(estRoleConnu('ADMIN')).toBeTrue();
      expect(estRoleConnu('MODERATEUR')).toBeFalse();
      expect(estRoleConnu('admin')).toBeFalse();
    });

    it('donne un libellé français à chaque rôle, et garde tel quel un rôle inconnu', () => {
      expect(libelleRole('CLIENT')).toBe('Client');
      expect(libelleRole('PRESTATAIRE')).toBe('Prestataire');
      expect(libelleRole('ADMIN')).toBe('Administrateur');
      expect(libelleRole('MODERATEUR')).toBe('MODERATEUR');
    });

    it('associe à chaque rôle sa couleur de puce ; un rôle inconnu prend la couleur neutre', () => {
      expect(presentationRole('CLIENT').ton).toBe('client');
      expect(presentationRole('PRESTATAIRE').ton).toBe('prestataire');
      expect(presentationRole('ADMIN').ton).toBe('admin');
      expect(presentationRole('MODERATEUR')).toEqual({ libelle: 'MODERATEUR', ton: 'neutre' });
    });

    it('distingue les prestataires des autres comptes', () => {
      expect(estPrestataire(unCompte({ role: 'PRESTATAIRE' }))).toBeTrue();
      expect(estPrestataire(unCompte({ role: 'CLIENT' }))).toBeFalse();
      expect(estPrestataire(unCompte({ role: 'ADMIN' }))).toBeFalse();
    });
  });

  describe('actions permises', () => {
    it("n'offre jamais de désactiver un administrateur (le serveur le refuse)", () => {
      expect(peutBasculerActivation(unCompte({ role: 'ADMIN' }))).toBeFalse();
      expect(peutBasculerActivation(unCompte({ role: 'ADMIN', actif: false }))).toBeFalse();
    });

    it('permet de désactiver ou réactiver un client ou un prestataire', () => {
      expect(peutBasculerActivation(unCompte({ role: 'CLIENT' }))).toBeTrue();
      expect(peutBasculerActivation(unCompte({ role: 'PRESTATAIRE', actif: false }))).toBeTrue();
    });

    it('ne propose le badge « vérifié » qu’aux prestataires, dans les deux sens', () => {
      expect(peutBasculerVerification(unCompte({ role: 'PRESTATAIRE', verifie: false }))).toBeTrue();
      expect(peutBasculerVerification(unCompte({ role: 'PRESTATAIRE', verifie: true }))).toBeTrue();
      expect(peutBasculerVerification(unCompte({ role: 'CLIENT' }))).toBeFalse();
      expect(peutBasculerVerification(unCompte({ role: 'ADMIN' }))).toBeFalse();
      expect(peutBasculerVerification(unCompte({ role: 'MODERATEUR' }))).toBeFalse();
    });
  });
});
