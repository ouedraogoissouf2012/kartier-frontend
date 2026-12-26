import { unDevis, unSequestre, uneDemandeClient } from '../../testing/donnees';
import { EvenementSuivi, journalSuivi } from './journal-suivi.model';

const lignes = (evenements: readonly EvenementSuivi[]): string[] =>
  evenements.map((e) => `${e.date} ${e.libelle.replace(/\s/g, ' ')}`);

describe('journalSuivi', () => {
  it('demande ouverte sans devis : seulement l’envoi (la date de modification d’une demande ouverte n’est pas un évènement)', () => {
    const demande = uneDemandeClient({ statut: 'OUVERTE', createdAt: '2026-12-18T09:00:00', updatedAt: '2026-12-18T09:00:00' });
    expect(lignes(journalSuivi(demande, [], null))).toEqual(['2026-12-18T09:00:00 Demande envoyée']);
  });

  it('parcours complet, du plus ancien au plus récent, avec les dates conservées par le backend', () => {
    const demande = uneDemandeClient({ statut: 'TERMINEE', createdAt: '2026-12-10T08:00:00', updatedAt: '2026-12-15T18:00:00' });
    const remplace = unDevis({
      id: 'v1', montantXof: 30000, statut: 'REMPLACE', proposeLe: '2026-12-10T12:00:00', clotureLe: '2026-12-11T09:00:00',
    });
    const accepte = unDevis({
      id: 'v2', montantXof: 25000, statut: 'ACCEPTE', proposeLe: '2026-12-11T09:00:00', clotureLe: '2026-12-11T20:00:00',
    });
    const sequestre = unSequestre({
      statut: 'RELEASED', creeLe: '2026-12-11T20:00:00', encaisseLe: '2026-12-12T10:00:00', closLe: '2026-12-16T09:00:00',
      reglementTransmisLe: '2026-12-16T09:05:00',
    });
    // Le serveur renvoie les devis du plus récent au plus ancien : le journal remet l'ordre chronologique.
    expect(lignes(journalSuivi(demande, [accepte, remplace], sequestre))).toEqual([
      '2026-12-10T08:00:00 Demande envoyée',
      '2026-12-10T12:00:00 Devis de 30 000 F CFA proposé',
      '2026-12-11T09:00:00 Devis remplacé par une nouvelle proposition',
      '2026-12-11T09:00:00 Devis de 25 000 F CFA proposé',
      '2026-12-11T20:00:00 Devis accepté',
      '2026-12-11T20:00:00 Séquestre ouvert : paiement attendu',
      '2026-12-12T10:00:00 Paiement reçu par Kartier',
      '2026-12-15T18:00:00 Prestation marquée terminée',
      '2026-12-16T09:00:00 Fonds versés au prestataire',
      '2026-12-16T09:05:00 Ordre de versement transmis au prestataire de paiement',
    ]);
  });

  it('nomme le dernier changement de statut de la demande', () => {
    const base = { createdAt: '2026-12-10T08:00:00', updatedAt: '2026-12-11T08:00:00' };
    const dernier = (statut: string) => lignes(journalSuivi(uneDemandeClient({ ...base, statut }), [], null)).slice(1);
    expect(dernier('EN_COURS')).toEqual(['2026-12-11T08:00:00 Demande acceptée par le prestataire']);
    expect(dernier('ANNULEE')).toEqual(['2026-12-11T08:00:00 Demande annulée']);
    expect(dernier('INCONNU')).toEqual([]);
  });

  it('n’invente aucune date : un devis en attente n’a pas de clôture, un séquestre en attente pas d’encaissement', () => {
    const demande = uneDemandeClient({ statut: 'OUVERTE', createdAt: '2026-12-10T08:00:00', updatedAt: '2026-12-10T08:00:00' });
    const devis = unDevis({ statut: 'PROPOSE', proposeLe: '2026-12-10T10:00:00', clotureLe: null });
    const sequestre = unSequestre({ statut: 'PENDING', creeLe: '2026-12-10T11:00:00', encaisseLe: null, closLe: null, reglementTransmisLe: null });
    expect(lignes(journalSuivi(demande, [devis], sequestre))).toEqual([
      '2026-12-10T08:00:00 Demande envoyée',
      '2026-12-10T10:00:00 Devis de 25 000 F CFA proposé',
      '2026-12-10T11:00:00 Séquestre ouvert : paiement attendu',
    ]);
  });

  it('ignore la clôture d’un devis au statut inconnu et le règlement d’un séquestre non réglé', () => {
    const demande = uneDemandeClient({ statut: 'OUVERTE', createdAt: '2026-12-10T08:00:00' });
    const devis = unDevis({ statut: 'SUSPENDU', proposeLe: '2026-12-10T10:00:00', clotureLe: '2026-12-10T11:00:00' });
    const sequestre = unSequestre({ statut: 'HELD', creeLe: '2026-12-10T12:00:00', encaisseLe: null, closLe: '2026-12-10T13:00:00' });
    expect(lignes(journalSuivi(demande, [devis], sequestre)).map((l) => l.slice(20))).toEqual([
      'Demande envoyée', 'Devis de 25 000 F CFA proposé', 'Séquestre ouvert : paiement attendu',
    ]);
  });

  it('séquestre annulé avec la demande', () => {
    const demande = uneDemandeClient({ statut: 'ANNULEE', createdAt: '2026-12-10T08:00:00', updatedAt: '2026-12-12T08:00:00' });
    const sequestre = unSequestre({ statut: 'CANCELLED', creeLe: '2026-12-11T08:00:00', closLe: '2026-12-12T09:00:00', encaisseLe: null, reglementTransmisLe: null });
    expect(lignes(journalSuivi(demande, [], sequestre)).slice(-2)).toEqual([
      '2026-12-12T08:00:00 Demande annulée', '2026-12-12T09:00:00 Séquestre annulé',
    ]);
  });

  it('sans date d’envoi (réponse du backend sans horodatage), n’invente pas l’évènement', () => {
    const demande = uneDemandeClient({ statut: 'ANNULEE', createdAt: null, updatedAt: null });
    expect(journalSuivi(demande, [], null)).toEqual([]);
  });

  it('garde un évènement à la date illisible, en fin de journal', () => {
    const demande = uneDemandeClient({ statut: 'EN_COURS', createdAt: 'illisible', updatedAt: '2026-12-11T08:00:00' });
    expect(lignes(journalSuivi(demande, [], null))).toEqual([
      '2026-12-11T08:00:00 Demande acceptée par le prestataire', 'illisible Demande envoyée',
    ]);
  });
});
