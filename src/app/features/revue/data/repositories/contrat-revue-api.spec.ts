import { RevueApi, versRevueDemande } from './contrat-revue-api';

/** Réponse type du serveur (`RevueResponse`), à varier selon le cas. */
function uneReponse(champs: Partial<Record<keyof RevueApi, unknown>> = {}): Record<string, unknown> {
  return {
    demandeId: 'd-1',
    role: 'CLIENT',
    statut: 'A_NOTER',
    echeance: '2026-12-28T14:30:00',
    noteDonnee: null,
    noteRecue: null,
    ...champs,
  };
}

const note = (champs: Record<string, unknown> = {}): Record<string, unknown> => ({
  note: 4,
  commentaire: 'Travail soigné',
  soumiseLe: '2026-12-26T09:15:00.123456',
  reveleeLe: '2026-12-28T14:30:00',
  ...champs,
});

describe('Contrat de la revue (RevueResponse)', () => {
  describe('lecture de chaque état', () => {
    it('à noter : rôle, statut et échéance (date du serveur lue comme heure locale)', () => {
      const revue = versRevueDemande(uneReponse(), 'd-1');
      expect(revue).toEqual({
        demandeId: 'd-1',
        role: 'CLIENT',
        statut: 'A_NOTER',
        echeance: new Date(2026, 11, 28, 14, 30, 0),
        noteDonnee: null,
        noteRecue: null,
      });
    });

    it('en attente : la note donnée, dates comprises (fractions de seconde du serveur)', () => {
      const revue = versRevueDemande(uneReponse({ role: 'PRESTATAIRE', statut: 'EN_ATTENTE', noteDonnee: note() }), 'd-1');
      expect(revue.role).toBe('PRESTATAIRE');
      expect(revue.noteDonnee).toEqual({
        note: 4,
        commentaire: 'Travail soigné',
        soumiseLe: new Date(2026, 11, 26, 9, 15, 0, 123),
        reveleeLe: new Date(2026, 11, 28, 14, 30, 0),
      });
      expect(revue.noteRecue).toBeNull();
    });

    it('révélée : les deux notes, ou la seule note reçue', () => {
      const deux = versRevueDemande(uneReponse({ statut: 'REVELEE', noteDonnee: note(), noteRecue: note({ note: 2, commentaire: null }) }), 'd-1');
      expect(deux.noteRecue?.note).toBe(2);
      expect(deux.noteRecue?.commentaire).toBeNull();
      const seule = versRevueDemande(uneReponse({ statut: 'REVELEE', noteRecue: note({ note: 5 }) }), 'd-1');
      expect(seule.noteDonnee).toBeNull();
      expect(seule.noteRecue?.note).toBe(5);
    });

    it('close, avec ou sans note donnée', () => {
      expect(versRevueDemande(uneReponse({ statut: 'CLOSE' }), 'd-1').statut).toBe('CLOSE');
      expect(versRevueDemande(uneReponse({ statut: 'CLOSE', noteDonnee: note() }), 'd-1').noteDonnee?.note).toBe(4);
    });

    it('non évaluable : sans échéance (demande non terminée), ou avec (aucune autre partie)', () => {
      expect(versRevueDemande(uneReponse({ statut: 'NON_EVALUABLE', echeance: null }), 'd-1').echeance).toBeNull();
      expect(versRevueDemande(uneReponse({ statut: 'NON_EVALUABLE' }), 'd-1').echeance).toEqual(new Date(2026, 11, 28, 14, 30, 0));
    });

    it('un commentaire blanc devient absent ; un champ inconnu (ajouté plus tard au serveur) est ignoré', () => {
      const revue = versRevueDemande(uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ commentaire: '   ' }), plusTard: 1 } as never), 'd-1');
      expect(revue.noteDonnee?.commentaire).toBeNull();
      expect(Object.keys(revue)).toEqual(['demandeId', 'role', 'statut', 'echeance', 'noteDonnee', 'noteRecue']);
    });

    it('les notes extrêmes 1 et 5 sont lues', () => {
      expect(versRevueDemande(uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ note: 1 }) }), 'd-1').noteDonnee?.note).toBe(1);
      expect(versRevueDemande(uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ note: 5 }) }), 'd-1').noteDonnee?.note).toBe(5);
    });
  });

  describe('réponse refusée plutôt que lue de travers', () => {
    const cas: [string, unknown][] = [
      ['corps absent', null],
      ['corps qui n’est pas un objet', 'A_NOTER'],
      ['tableau', [uneReponse()]],
      ['revue d’une autre demande', uneReponse({ demandeId: 'd-2' })],
      ['identifiant absent', uneReponse({ demandeId: undefined })],
      ['rôle inconnu', uneReponse({ role: 'ADMIN' })],
      ['rôle absent', uneReponse({ role: null })],
      ['statut inconnu', uneReponse({ statut: 'OUVERTE' })],
      ['statut absent', uneReponse({ statut: undefined })],
      ['échéance illisible', uneReponse({ echeance: '28/12/2026' })],
      ['échéance avec fuseau (contrat changé)', uneReponse({ echeance: '2026-12-28T14:30:00Z' })],
      ['échéance impossible', uneReponse({ echeance: '2026-02-31T10:00:00' })],
      ['échéance qui n’est pas un texte', uneReponse({ echeance: 1766932200000 })],
      ['à noter sans échéance', uneReponse({ echeance: null })],
      ['en attente sans échéance', uneReponse({ statut: 'EN_ATTENTE', echeance: null, noteDonnee: note() })],
      ['révélée sans échéance', uneReponse({ statut: 'REVELEE', echeance: null, noteRecue: note() })],
      ['close sans échéance', uneReponse({ statut: 'CLOSE', echeance: null })],
      ['à noter avec une note déjà donnée', uneReponse({ noteDonnee: note() })],
      ['à noter avec une note reçue', uneReponse({ noteRecue: note() })],
      ['en attente sans note donnée', uneReponse({ statut: 'EN_ATTENTE' })],
      ['en attente avec une note reçue', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note(), noteRecue: note() })],
      ['révélée sans note reçue', uneReponse({ statut: 'REVELEE', noteDonnee: note() })],
      ['close avec une note reçue', uneReponse({ statut: 'CLOSE', noteRecue: note() })],
      ['non évaluable avec une note reçue', uneReponse({ statut: 'NON_EVALUABLE', noteRecue: note() })],
      ['note qui n’est pas un objet', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: 4 })],
      ['note 0', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ note: 0 }) })],
      ['note 6', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ note: 6 }) })],
      ['note non entière', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ note: 3.5 }) })],
      ['note en texte', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ note: '4' }) })],
      ['note absente', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ note: undefined }) })],
      ['commentaire qui n’est pas un texte', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ commentaire: 12 }) })],
      ['date de soumission absente', uneReponse({ statut: 'EN_ATTENTE', noteDonnee: note({ soumiseLe: null }) })],
      ['date de révélation illisible', uneReponse({ statut: 'REVELEE', noteRecue: note({ reveleeLe: 'demain' }) })],
    ];

    for (const [nom, corps] of cas) {
      it(nom, () => {
        expect(() => versRevueDemande(corps, 'd-1')).toThrowError(/revue/i);
      });
    }
  });
});
