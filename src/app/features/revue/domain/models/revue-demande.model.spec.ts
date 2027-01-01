import { STATUTS_REVUE, StatutRevue, evaluationOuverte, peutNoter } from './revue-demande.model';
import { uneRevue } from '../../testing/donnees';

describe('Revue d’une demande', () => {
  it('n’accepte une note du lecteur que dans l’état « à noter »', () => {
    const attendus: Record<StatutRevue, boolean> = {
      NON_EVALUABLE: false,
      A_NOTER: true,
      EN_ATTENTE: false,
      REVELEE: false,
      CLOSE: false,
    };
    for (const statut of STATUTS_REVUE) {
      expect(peutNoter(uneRevue({ statut }))).withContext(statut).toBe(attendus[statut]);
    }
  });

  it('s’ouvre depuis une demande terminée, et seulement elle', () => {
    expect(evaluationOuverte('TERMINEE')).toBeTrue();
    for (const statut of ['OUVERTE', 'EN_COURS', 'ANNULEE', 'INCONNU', '', 'terminee']) {
      expect(evaluationOuverte(statut)).withContext(statut).toBeFalse();
    }
  });
});
