import { retentionAoutSeptembre } from '../../testing/donnees-cohortes';
import { SEGMENTS_COHORTES, SEGMENT_PAR_DEFAUT, estSegmentCohortes, inscritsParSegment } from './cohortes.model';

describe('Cohortes (modèle de la réponse du serveur)', () => {
  it('trois segments, dans l’ordre du filtre : tous les inscrits, les clients, les prestataires ; tous par défaut', () => {
    expect(SEGMENTS_COHORTES).toEqual(['ensemble', 'clients', 'prestataires']);
    expect(SEGMENT_PAR_DEFAUT).toBe('ensemble');
  });

  it('reconnaît un segment, écrit exactement', () => {
    expect(estSegmentCohortes('clients')).toBeTrue();
    expect(estSegmentCohortes('Clients')).toBeFalse();
    expect(estSegmentCohortes('CLIENT')).toBeFalse();
    expect(estSegmentCohortes('')).toBeFalse();
  });

  it('inscrits de la plage par segment (somme des cohortes)', () => {
    expect(inscritsParSegment(retentionAoutSeptembre())).toEqual({ ensemble: 15, clients: 13, prestataires: 2 });
  });
});
