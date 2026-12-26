import { uneDemandeClient } from '../../testing/donnees';
import { EtapeSuivi, etapesSuivi, libelleStatutClient, peutEtreAnnulee } from './demande-client.model';

/** Résumé lisible d'une frise : code, état (✓ franchie, ● courante, ○ à venir) et date. */
function resume(etapes: readonly EtapeSuivi[]): string[] {
  return etapes.map((e) => `${e.code} ${e.courante ? '●' : e.atteinte ? '✓' : '○'} ${e.date ?? '-'}`);
}

describe('Demandes du client — règles', () => {
  describe('peutEtreAnnulee', () => {
    it('permet au client d’annuler seulement une demande ouverte (seule transition qui lui est permise)', () => {
      expect(peutEtreAnnulee('OUVERTE')).toBeTrue();
      expect(peutEtreAnnulee('EN_COURS')).toBeFalse();
      expect(peutEtreAnnulee('TERMINEE')).toBeFalse();
      expect(peutEtreAnnulee('ANNULEE')).toBeFalse();
      expect(peutEtreAnnulee('INCONNU')).toBeFalse();
    });
  });

  describe('libelleStatutClient', () => {
    it('nomme chaque statut du point de vue du client', () => {
      expect(libelleStatutClient('OUVERTE')).toBe('En attente');
      expect(libelleStatutClient('EN_COURS')).toBe('En cours');
      expect(libelleStatutClient('TERMINEE')).toBe('Terminée');
    });

    it('dit « Annulée » et non « Refusée » : refus du prestataire et annulation du client sont indiscernables', () => {
      expect(libelleStatutClient('ANNULEE')).toBe('Annulée');
    });

    it('garde lisible un statut inconnu', () => {
      expect(libelleStatutClient('EN_LITIGE')).toBe('EN_LITIGE');
    });
  });

  describe('etapesSuivi', () => {
    const CREEE = '2026-12-18T09:00:00';
    const MODIFIEE = '2026-12-19T15:30:00';
    const avec = (statut: string) => uneDemandeClient({ statut, createdAt: CREEE, updatedAt: statut === 'OUVERTE' ? CREEE : MODIFIEE });

    it('ouverte : envoyée (datée, courante), puis acceptation et fin à venir, sans date', () => {
      expect(resume(etapesSuivi(avec('OUVERTE')))).toEqual([
        `ENVOYEE ● ${CREEE}`, 'ACCEPTEE ○ -', 'TERMINEE ○ -',
      ]);
    });

    it('en cours : envoyée, puis acceptée à la date du dernier changement de statut', () => {
      expect(resume(etapesSuivi(avec('EN_COURS')))).toEqual([
        `ENVOYEE ✓ ${CREEE}`, `ACCEPTEE ● ${MODIFIEE}`, 'TERMINEE ○ -',
      ]);
    });

    it('terminée : l’acceptation est franchie mais sa date n’est pas conservée par le backend (#56)', () => {
      expect(resume(etapesSuivi(avec('TERMINEE')))).toEqual([
        `ENVOYEE ✓ ${CREEE}`, 'ACCEPTEE ✓ -', `TERMINEE ● ${MODIFIEE}`,
      ]);
    });

    it('annulée : n’a jamais été acceptée (ANNULEE ne vient que d’OUVERTE)', () => {
      expect(resume(etapesSuivi(avec('ANNULEE')))).toEqual([`ENVOYEE ✓ ${CREEE}`, `ANNULEE ● ${MODIFIEE}`]);
    });

    it('statut inconnu : envoyée, puis le statut brut comme étape courante', () => {
      const etapes = etapesSuivi(avec('EN_LITIGE'));
      expect(resume(etapes)).toEqual([`ENVOYEE ✓ ${CREEE}`, `INCONNUE ● ${MODIFIEE}`]);
      expect(etapes[1].libelle).toBe('EN_LITIGE');
    });

    it('nomme les étapes pour le client', () => {
      expect(etapesSuivi(avec('TERMINEE')).map((e) => e.libelle)).toEqual(['Demande envoyée', 'Acceptée', 'Terminée']);
      expect(etapesSuivi(avec('ANNULEE')).map((e) => e.libelle)).toEqual(['Demande envoyée', 'Annulée']);
    });

    it('sans date de modification, l’étape courante reste sans date', () => {
      const etapes = etapesSuivi(uneDemandeClient({ statut: 'EN_COURS', updatedAt: null }));
      expect(etapes[1].date).toBeNull();
      expect(etapes[1].courante).toBeTrue();
    });
  });
});
