import {
  DemandeRecue,
  FILTRES_STATUT,
  STATUTS_DEMANDE,
  StatutDemande,
  actionsPrestataire,
  compterParStatut,
  filtrerParStatut,
  libelleStatut,
  messageApresTransition,
} from './demande-recue.model';

const demande = (id: string, statut: StatutDemande): DemandeRecue => ({
  id,
  clientId: 'c1',
  clientNom: 'Koffi A.',
  prestataireId: 'p1',
  prestataireNom: 'Awa K.',
  categorie: 'PLOMBERIE',
  titre: 'Fuite',
  description: null,
  adresse: null,
  statut,
  createdAt: '2026-12-20T10:30:00',
  updatedAt: '2026-12-20T10:30:00',
});

describe('Demande reçue — machine d’états vue du prestataire', () => {
  it('reprend les statuts réels du backend (StatutDemande.java), dans leur ordre', () => {
    expect(STATUTS_DEMANDE).toEqual(['OUVERTE', 'EN_COURS', 'TERMINEE', 'ANNULEE']);
  });

  it('une demande ouverte peut être acceptée (EN_COURS) ou refusée (ANNULEE)', () => {
    expect(actionsPrestataire('OUVERTE').map((a) => a.cible)).toEqual(['EN_COURS', 'ANNULEE']);
    expect(actionsPrestataire('OUVERTE').map((a) => a.libelle)).toEqual(['Accepter', 'Refuser']);
  });

  it('une demande en cours ne peut que être marquée terminée', () => {
    expect(actionsPrestataire('EN_COURS').map((a) => a.cible)).toEqual(['TERMINEE']);
    expect(actionsPrestataire('EN_COURS')[0].libelle).toBe('Marquer terminée');
  });

  it('une demande terminée ou annulée est définitive : aucune action', () => {
    expect(actionsPrestataire('TERMINEE')).toEqual([]);
    expect(actionsPrestataire('ANNULEE')).toEqual([]);
  });

  it("n'offre aucune action sur un statut inconnu (ajouté au backend plus tard)", () => {
    expect(actionsPrestataire('EN_LITIGE' as StatutDemande)).toEqual([]);
  });

  it("donne à chaque action un ton visuel qui dit sa nature (principale, destructive, d'achèvement)", () => {
    expect(actionsPrestataire('OUVERTE').map((a) => a.ton)).toEqual(['principal', 'danger']);
    expect(actionsPrestataire('EN_COURS')[0].ton).toBe('succes');
  });
});

describe('Demande reçue — filtre par statut', () => {
  const demandes = [
    demande('d1', 'OUVERTE'),
    demande('d2', 'EN_COURS'),
    demande('d3', 'OUVERTE'),
    demande('d4', 'TERMINEE'),
  ];

  it('propose « Toutes » puis chaque statut', () => {
    expect(FILTRES_STATUT).toEqual(['TOUTES', 'OUVERTE', 'EN_COURS', 'TERMINEE', 'ANNULEE']);
  });

  it('« Toutes » rend la liste entière, dans son ordre', () => {
    expect(filtrerParStatut(demandes, 'TOUTES').map((d) => d.id)).toEqual(['d1', 'd2', 'd3', 'd4']);
  });

  it('un statut ne garde que ses demandes, dans leur ordre', () => {
    expect(filtrerParStatut(demandes, 'OUVERTE').map((d) => d.id)).toEqual(['d1', 'd3']);
    expect(filtrerParStatut(demandes, 'ANNULEE')).toEqual([]);
  });

  it('compte les demandes de chaque filtre, zéro compris', () => {
    expect(compterParStatut(demandes)).toEqual({ TOUTES: 4, OUVERTE: 2, EN_COURS: 1, TERMINEE: 1, ANNULEE: 0 });
    expect(compterParStatut([])).toEqual({ TOUTES: 0, OUVERTE: 0, EN_COURS: 0, TERMINEE: 0, ANNULEE: 0 });
  });

  it("compte une demande au statut inconnu dans « Toutes » seulement, sans casser le décompte", () => {
    const compte = compterParStatut([...demandes, demande('d5', 'EN_LITIGE' as StatutDemande)]);
    expect(compte).toEqual({ TOUTES: 5, OUVERTE: 2, EN_COURS: 1, TERMINEE: 1, ANNULEE: 0 });
    expect(Object.keys(compte)).toEqual(['TOUTES', 'OUVERTE', 'EN_COURS', 'TERMINEE', 'ANNULEE']);
  });
});

describe('Demande reçue — libellés', () => {
  it('nomme les statuts en français', () => {
    expect(libelleStatut('OUVERTE')).toBe('Ouverte');
    expect(libelleStatut('EN_COURS')).toBe('En cours');
    expect(libelleStatut('TERMINEE')).toBe('Terminée');
    expect(libelleStatut('ANNULEE')).toBe('Annulée');
  });

  it('rend le code brut pour un statut inconnu', () => {
    expect(libelleStatut('EN_LITIGE')).toBe('EN_LITIGE');
  });

  it('confirme chaque transition avec le message attendu', () => {
    expect(messageApresTransition('EN_COURS')).toBe('Demande acceptée');
    expect(messageApresTransition('ANNULEE')).toBe('Demande refusée');
    expect(messageApresTransition('TERMINEE')).toBe('Prestation marquée terminée');
  });
});
