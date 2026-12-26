import { unDevis } from '../../testing/donnees';
import { actionsDevis, estExpire, presentationStatutDevis } from './devis.model';

describe('Devis — règles du client', () => {
  const ECHEANCE = '2027-01-19T10:00:00';
  const AVANT = new Date(2027, 0, 19, 9, 59, 59);
  const PILE = new Date(2027, 0, 19, 10, 0, 0);
  const APRES = new Date(2027, 0, 19, 10, 0, 1);

  describe('estExpire', () => {
    it('un devis en attente expire à son échéance, pas avant', () => {
      const devis = unDevis({ statut: 'PROPOSE', expireLe: ECHEANCE });
      expect(estExpire(devis, AVANT)).toBeFalse();
      expect(estExpire(devis, PILE)).toBeTrue();
      expect(estExpire(devis, APRES)).toBeTrue();
    });

    it('un devis clos n’expire plus', () => {
      for (const statut of ['ACCEPTE', 'REFUSE', 'REMPLACE']) {
        expect(estExpire(unDevis({ statut, expireLe: ECHEANCE }), APRES)).withContext(statut).toBeFalse();
      }
    });

    it('une échéance illisible n’est pas une expiration (le serveur tranchera)', () => {
      expect(estExpire(unDevis({ statut: 'PROPOSE', expireLe: 'demain' }), APRES)).toBeFalse();
    });
  });

  describe('actionsDevis', () => {
    const enAttente = unDevis({ statut: 'PROPOSE', expireLe: ECHEANCE });

    it('un devis en attente, non expiré, d’une demande ouverte ou en cours : accepter et refuser', () => {
      expect(actionsDevis(enAttente, 'OUVERTE', AVANT)).toEqual({ accepter: true, refuser: true });
      expect(actionsDevis(enAttente, 'EN_COURS', AVANT)).toEqual({ accepter: true, refuser: true });
    });

    it('un devis expiré se refuse encore, mais ne s’accepte plus', () => {
      expect(actionsDevis(enAttente, 'OUVERTE', PILE)).toEqual({ accepter: false, refuser: true });
    });

    it('une demande terminée ou annulée n’accepte plus de devis ; on peut encore refuser celui en attente', () => {
      expect(actionsDevis(enAttente, 'TERMINEE', AVANT)).toEqual({ accepter: false, refuser: true });
      expect(actionsDevis(enAttente, 'ANNULEE', AVANT)).toEqual({ accepter: false, refuser: true });
      expect(actionsDevis(enAttente, 'INCONNU', AVANT)).toEqual({ accepter: false, refuser: true });
    });

    it('un devis clos ne permet plus rien', () => {
      for (const statut of ['ACCEPTE', 'REFUSE', 'REMPLACE', 'INCONNU']) {
        expect(actionsDevis(unDevis({ statut, expireLe: ECHEANCE }), 'OUVERTE', AVANT))
          .withContext(statut)
          .toEqual({ accepter: false, refuser: false });
      }
    });
  });

  describe('presentationStatutDevis', () => {
    it('nomme chaque statut avec sa puce', () => {
      expect(presentationStatutDevis(unDevis({ statut: 'PROPOSE', expireLe: ECHEANCE }), AVANT))
        .toEqual({ libelle: 'En attente de votre réponse', puce: 'ouverte' });
      expect(presentationStatutDevis(unDevis({ statut: 'PROPOSE', expireLe: ECHEANCE }), PILE))
        .toEqual({ libelle: 'Expiré', puce: 'annulee' });
      expect(presentationStatutDevis(unDevis({ statut: 'ACCEPTE' }), AVANT)).toEqual({ libelle: 'Accepté', puce: 'terminee' });
      expect(presentationStatutDevis(unDevis({ statut: 'REFUSE' }), AVANT)).toEqual({ libelle: 'Refusé', puce: 'annulee' });
      expect(presentationStatutDevis(unDevis({ statut: 'REMPLACE' }), AVANT)).toEqual({ libelle: 'Remplacé', puce: 'annulee' });
    });

    it('garde lisible un statut inconnu', () => {
      expect(presentationStatutDevis(unDevis({ statut: 'SUSPENDU' }), AVANT)).toEqual({ libelle: 'SUSPENDU', puce: 'annulee' });
    });
  });
});
