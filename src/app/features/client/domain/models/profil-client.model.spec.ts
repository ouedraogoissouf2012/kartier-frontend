import { uneDemandeClient } from '../../testing/donnees';
import { HISTORIQUE_MAX, bilanDemandes, demandesCloses } from './profil-client.model';

describe('Profil du client — historique', () => {
  describe('bilanDemandes', () => {
    it('compte les demandes actives (en attente ou en cours), terminées et annulées', () => {
      const demandes = ['OUVERTE', 'EN_COURS', 'EN_COURS', 'TERMINEE', 'ANNULEE', 'ANNULEE', 'ANNULEE'].map((statut, i) =>
        uneDemandeClient({ id: `d${i}`, statut }),
      );
      expect(bilanDemandes(demandes)).toEqual({ total: 7, actives: 3, terminees: 1, annulees: 3 });
    });

    it('compte un statut inconnu dans le total seulement', () => {
      expect(bilanDemandes([uneDemandeClient({ statut: 'EN_LITIGE' })])).toEqual({ total: 1, actives: 0, terminees: 0, annulees: 0 });
    });

    it('bilan vide sans demande', () => {
      expect(bilanDemandes([])).toEqual({ total: 0, actives: 0, terminees: 0, annulees: 0 });
    });
  });

  describe('demandesCloses', () => {
    it('ne garde que les demandes terminées ou annulées, de la plus récemment close à la plus ancienne', () => {
      const demandes = [
        uneDemandeClient({ id: 'ouverte', statut: 'OUVERTE', updatedAt: '2026-12-20T10:00:00' }),
        uneDemandeClient({ id: 'terminee-ancienne', statut: 'TERMINEE', updatedAt: '2026-12-01T10:00:00' }),
        uneDemandeClient({ id: 'annulee-recente', statut: 'ANNULEE', updatedAt: '2026-12-15T10:00:00' }),
        uneDemandeClient({ id: 'en-cours', statut: 'EN_COURS', updatedAt: '2026-12-19T10:00:00' }),
        uneDemandeClient({ id: 'terminee-milieu', statut: 'TERMINEE', updatedAt: '2026-12-10T10:00:00' }),
      ];
      expect(demandesCloses(demandes).map((d) => d.id)).toEqual(['annulee-recente', 'terminee-milieu', 'terminee-ancienne']);
    });

    it('se replie sur la date d’envoi sans date de modification', () => {
      const demandes = [
        uneDemandeClient({ id: 'a', statut: 'TERMINEE', createdAt: '2026-12-01T10:00:00', updatedAt: null }),
        uneDemandeClient({ id: 'b', statut: 'TERMINEE', createdAt: '2026-12-05T10:00:00', updatedAt: null }),
      ];
      expect(demandesCloses(demandes).map((d) => d.id)).toEqual(['b', 'a']);
    });

    it(`se limite aux ${HISTORIQUE_MAX} plus récentes par défaut`, () => {
      const demandes = Array.from({ length: 8 }, (_, i) =>
        uneDemandeClient({ id: `d${i}`, statut: 'TERMINEE', updatedAt: `2026-12-${String(10 + i).padStart(2, '0')}T10:00:00` }),
      );
      expect(demandesCloses(demandes).map((d) => d.id)).toEqual(['d7', 'd6', 'd5', 'd4', 'd3']);
      expect(demandesCloses(demandes, 2).map((d) => d.id)).toEqual(['d7', 'd6']);
    });

    it('sans aucune date, place la demande en fin d’historique', () => {
      const demandes = [
        uneDemandeClient({ id: 'sans', statut: 'ANNULEE', createdAt: null, updatedAt: null }),
        uneDemandeClient({ id: 'datee', statut: 'TERMINEE', updatedAt: '2026-12-01T10:00:00' }),
      ];
      expect(demandesCloses(demandes).map((d) => d.id)).toEqual(['datee', 'sans']);
    });

    it('à date égale, garde l’ordre du serveur', () => {
      const date = '2026-12-10T10:00:00';
      const demandes = ['x', 'y', 'z'].map((id) => uneDemandeClient({ id, statut: 'ANNULEE', updatedAt: date }));
      expect(demandesCloses(demandes).map((d) => d.id)).toEqual(['x', 'y', 'z']);
    });
  });
});
