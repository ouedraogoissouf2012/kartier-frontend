import { unSequestre } from '../../testing/donnees';
import { avertissementLitige, peutLiberer, presentationSequestre, repartition } from './sequestre.model';

const lisible = (texte: string): string => texte.replace(/\s/g, ' ');

describe('Séquestre — règles du client', () => {
  describe('peutLiberer', () => {
    it('fonds détenus, prestation terminée, aucun litige : le client peut libérer', () => {
      expect(peutLiberer(unSequestre({ statut: 'HELD', etatLitige: 'LIBRE' }), 'TERMINEE')).toBeTrue();
    });

    it('pas de libération sans paiement reçu, ni après règlement ou annulation', () => {
      for (const statut of ['PENDING', 'RELEASED', 'REFUNDED', 'SPLIT', 'CANCELLED', 'INCONNU']) {
        expect(peutLiberer(unSequestre({ statut, etatLitige: 'LIBRE' }), 'TERMINEE')).withContext(statut).toBeFalse();
      }
    });

    it('pas de libération tant que la prestation n’est pas terminée', () => {
      for (const statutDemande of ['OUVERTE', 'EN_COURS', 'ANNULEE']) {
        expect(peutLiberer(unSequestre({ statut: 'HELD', etatLitige: 'LIBRE' }), statutDemande)).withContext(statutDemande).toBeFalse();
      }
    });

    it('pas de libération pendant un litige, ni après une décision', () => {
      expect(peutLiberer(unSequestre({ statut: 'HELD', etatLitige: 'BLOQUE' }), 'TERMINEE')).toBeFalse();
      expect(peutLiberer(unSequestre({ statut: 'HELD', etatLitige: 'DECISION_A_APPLIQUER' }), 'TERMINEE')).toBeFalse();
    });
  });

  describe('presentationSequestre', () => {
    it('paiement attendu : ne prétend jamais qu’un fonds existe', () => {
      const p = presentationSequestre(unSequestre({ statut: 'PENDING' }));
      expect(p.libelle).toBe('Paiement attendu');
      expect(p.ton).toBe('attente');
      expect(p.explication).toContain('aucun paiement');
    });

    it('fonds détenus', () => {
      expect(presentationSequestre(unSequestre({ statut: 'HELD' }))).toEqual(jasmine.objectContaining({
        libelle: 'Fonds détenus par Kartier', ton: 'detenu',
      }));
    });

    it('fonds versés au prestataire, avec le motif de la clôture', () => {
      expect(presentationSequestre(unSequestre({ statut: 'RELEASED', motifCloture: 'CONFIRMATION_CLIENT' })).explication)
        .toBe('Les fonds ont été attribués au prestataire (sur votre confirmation).');
      expect(presentationSequestre(unSequestre({ statut: 'RELEASED', motifCloture: 'LIBERATION_AUTOMATIQUE' })).explication)
        .toContain('à la fin du délai de signalement');
    });

    it('remboursement et répartition, avec leur motif', () => {
      const rembourse = presentationSequestre(unSequestre({ statut: 'REFUNDED', motifCloture: 'DEMANDE_ANNULEE' }));
      expect(rembourse.libelle).toBe('Remboursé');
      expect(rembourse.explication).toContain('la demande ayant été annulée');
      const reparti = presentationSequestre(unSequestre({ statut: 'SPLIT', motifCloture: 'DECISION_LITIGE' }));
      expect(reparti.libelle).toBe('Réparti');
      expect(reparti.ton).toBe('regle');
      expect(reparti.explication).toContain('selon la décision du litige');
    });

    it('un motif absent ou inconnu n’est pas inventé', () => {
      expect(presentationSequestre(unSequestre({ statut: 'RELEASED', motifCloture: null })).explication)
        .toBe('Les fonds ont été attribués au prestataire.');
      expect(presentationSequestre(unSequestre({ statut: 'RELEASED', motifCloture: 'AUTRE' })).explication)
        .toBe('Les fonds ont été attribués au prestataire.');
    });

    it('séquestre annulé avant tout paiement', () => {
      expect(presentationSequestre(unSequestre({ statut: 'CANCELLED' }))).toEqual(jasmine.objectContaining({ libelle: 'Annulé', ton: 'neutre' }));
    });

    it('garde lisible un statut inconnu', () => {
      expect(presentationSequestre(unSequestre({ statut: 'GELE' }))).toEqual({ libelle: 'GELE', ton: 'neutre', explication: '' });
    });
  });

  describe('avertissementLitige', () => {
    it('avertit d’un litige en cours ou tranché, et se tait sinon', () => {
      expect(avertissementLitige(unSequestre({ etatLitige: 'BLOQUE' }))).toContain('litige est en cours');
      expect(avertissementLitige(unSequestre({ etatLitige: 'DECISION_A_APPLIQUER' }))).toContain('tranché');
      expect(avertissementLitige(unSequestre({ etatLitige: 'LIBRE' }))).toBeNull();
    });
  });

  describe('repartition', () => {
    it('liste les parts attribuées, en francs CFA', () => {
      expect(repartition(unSequestre({ partPrestataireXof: 15000, partClientXof: 10000 })).map(lisible))
        .toEqual(['Prestataire : 15 000 F CFA', 'Vous : 10 000 F CFA']);
    });

    it('omet une part nulle ou absente', () => {
      expect(repartition(unSequestre({ partPrestataireXof: 25000, partClientXof: 0 })).map(lisible)).toEqual(['Prestataire : 25 000 F CFA']);
      expect(repartition(unSequestre({ partPrestataireXof: null, partClientXof: null }))).toEqual([]);
    });
  });
});
