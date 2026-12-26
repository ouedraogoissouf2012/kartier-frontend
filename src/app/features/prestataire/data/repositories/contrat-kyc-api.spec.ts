import { DossierKyc } from '../../domain/models/verification.model';
import { versDossierKyc } from './contrat-kyc-api';

const SOUMIS = '2026-12-24T09:15:30.123456';
const DECIDE = '2026-12-25T16:02:00';

describe('Contrat du dossier KYC (StatutKycResponse), lu sans confiance', () => {
  describe('combinaisons produites par le serveur', () => {
    it('rien soumis : aucun autre champ (absents ou null)', () => {
      const attendu: DossierKyc = { statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null };
      expect(versDossierKyc({ statut: 'NOT_SUBMITTED' })).toEqual(attendu);
      expect(versDossierKyc({ ...attendu })).toEqual(attendu);
    });

    it('en attente : format et date d’envoi', () => {
      expect(versDossierKyc({ statut: 'PENDING', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: null, motifRefus: null }))
        .toEqual({ statut: 'PENDING', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: null, motifRefus: null });
    });

    it('validé : format, date d’envoi et date de décision', () => {
      expect(versDossierKyc({ statut: 'APPROVED', typeDocument: 'JPEG', soumisLe: SOUMIS, decideLe: DECIDE }))
        .toEqual({ statut: 'APPROVED', typeDocument: 'JPEG', soumisLe: SOUMIS, decideLe: DECIDE, motifRefus: null });
    });

    it('refusé : la même chose et le motif, tel que l’administrateur l’a écrit', () => {
      const motif = 'Photo floue.\nReprenez-la à la lumière du jour.';
      expect(versDossierKyc({ statut: 'REJECTED', typeDocument: 'PNG', soumisLe: SOUMIS, decideLe: DECIDE, motifRefus: motif }))
        .toEqual({ statut: 'REJECTED', typeDocument: 'PNG', soumisLe: SOUMIS, decideLe: DECIDE, motifRefus: motif });
    });

    it('ignore un champ inconnu, ajouté plus tard au serveur', () => {
      expect(versDossierKyc({ statut: 'NOT_SUBMITTED', revision: 3 }).statut).toBe('NOT_SUBMITTED');
    });
  });

  describe('réponse refusée plutôt que complétée par défaut', () => {
    const refuse = (corps: unknown): void => {
      expect(() => versDossierKyc(corps)).withContext(JSON.stringify(corps)).toThrowError(/dossier KYC/);
    };

    it('un corps qui n’est pas un objet', () => {
      for (const corps of [null, undefined, 'PENDING', 42, [], [{ statut: 'PENDING' }]]) {
        refuse(corps);
      }
    });

    it('un statut absent ou inconnu', () => {
      refuse({});
      refuse({ statut: 'SUSPENDED' });
      // Inconnu mais « cohérent » (pièce, date, ni décision ni motif) : refusé pour son statut seul.
      refuse({ statut: 'SUSPENDED', typeDocument: 'PDF', soumisLe: SOUMIS });
      refuse({ statut: 'pending' });
      refuse({ statut: 1 });
    });

    it('un format inconnu ou mal typé', () => {
      refuse({ statut: 'PENDING', typeDocument: 'GIF', soumisLe: SOUMIS });
      refuse({ statut: 'PENDING', typeDocument: 'jpeg', soumisLe: SOUMIS });
      refuse({ statut: 'PENDING', typeDocument: 1, soumisLe: SOUMIS });
    });

    it('une date illisible ou mal typée', () => {
      refuse({ statut: 'PENDING', typeDocument: 'PDF', soumisLe: '24/12/2026' });
      refuse({ statut: 'PENDING', typeDocument: 'PDF', soumisLe: '2026-02-31T10:00:00' });
      refuse({ statut: 'PENDING', typeDocument: 'PDF', soumisLe: 1766567730 });
      refuse({ statut: 'APPROVED', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: '' });
    });

    it('un motif qui n’est pas un texte', () => {
      refuse({ statut: 'REJECTED', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: DECIDE, motifRefus: 42 });
    });

    it('une pièce envoyée sans format ni date d’envoi, ou l’inverse', () => {
      refuse({ statut: 'PENDING', soumisLe: SOUMIS });
      refuse({ statut: 'PENDING', typeDocument: 'PDF' });
      refuse({ statut: 'APPROVED', typeDocument: 'PDF', decideLe: DECIDE });
      refuse({ statut: 'NOT_SUBMITTED', typeDocument: 'PDF' });
      refuse({ statut: 'NOT_SUBMITTED', soumisLe: SOUMIS });
    });

    it('une date de décision sans décision, ou une décision sans date', () => {
      refuse({ statut: 'PENDING', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: DECIDE });
      refuse({ statut: 'NOT_SUBMITTED', decideLe: DECIDE });
      refuse({ statut: 'APPROVED', typeDocument: 'PDF', soumisLe: SOUMIS });
      refuse({ statut: 'REJECTED', typeDocument: 'PDF', soumisLe: SOUMIS, motifRefus: 'Floue' });
    });

    it('un motif ailleurs que sur un refus, ou un refus sans motif lisible', () => {
      refuse({ statut: 'APPROVED', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: DECIDE, motifRefus: 'Floue' });
      refuse({ statut: 'PENDING', typeDocument: 'PDF', soumisLe: SOUMIS, motifRefus: 'Floue' });
      refuse({ statut: 'REJECTED', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: DECIDE });
      refuse({ statut: 'REJECTED', typeDocument: 'PDF', soumisLe: SOUMIS, decideLe: DECIDE, motifRefus: '  \n ' });
    });
  });
});
