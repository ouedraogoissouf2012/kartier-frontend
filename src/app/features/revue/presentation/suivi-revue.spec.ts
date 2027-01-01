import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EchecRevue } from '../domain/models/echec-revue.model';
import { REVUES_DEMANDES_REPOSITORY } from '../domain/repositories/revue.repositories';
import { uneNote, uneRevue, uneSaisie } from '../testing/donnees';
import { RevuesDemandesRepositoryFactice } from '../testing/revues-demandes-factice';
import { SuiviRevue, peutReessayer } from './suivi-revue';

describe('SuiviRevue', () => {
  let depot: RevuesDemandesRepositoryFactice;
  let injecteur: EnvironmentInjector;
  let detruit: boolean;
  let suivi: SuiviRevue;

  const A_NOTER = uneRevue({ demandeId: 'd-1', statut: 'A_NOTER' });
  const EN_ATTENTE = uneRevue({ demandeId: 'd-1', statut: 'EN_ATTENTE', noteDonnee: uneNote({ note: 4 }) });
  const CLOSE = uneRevue({ demandeId: 'd-1', statut: 'CLOSE' });

  beforeEach(() => {
    depot = new RevuesDemandesRepositoryFactice();
    TestBed.configureTestingModule({ providers: [{ provide: REVUES_DEMANDES_REPOSITORY, useValue: depot }] });
    // Un injecteur à part, comme celui de la boîte qui fournit le suivi : il peut être détruit en cours d'appel.
    injecteur = createEnvironmentInjector([SuiviRevue], TestBed.inject(EnvironmentInjector));
    detruit = false;
    suivi = injecteur.get(SuiviRevue);
  });

  /** Fermeture de la boîte qui fournit le suivi. */
  const detruire = (): void => {
    detruit = true;
    injecteur.destroy();
  };

  afterEach(() => {
    if (!detruit) {
      injecteur.destroy();
    }
  });

  const chargee = (): void => {
    suivi.suivre('d-1');
    depot.consulterAppels.repondre(A_NOTER);
  };

  describe('lecture', () => {
    it('lit la revue de la demande suivie, et annonce le chargement en attendant', () => {
      expect(suivi.etat()).toEqual({ statut: 'chargement' });
      suivi.suivre('d-1');
      expect(depot.consulterAppels.parametres()).toEqual(['d-1']);
      expect(suivi.etat()).toEqual({ statut: 'chargement' });
      depot.consulterAppels.repondre(EN_ATTENTE);
      expect(suivi.etat()).toEqual({ statut: 'chargee', revue: EN_ATTENTE, envoiEnCours: false });
      expect(suivi.resultat()).toBeNull();
    });

    it('ne suit qu’une demande par instance', () => {
      suivi.suivre('d-1');
      expect(() => suivi.suivre('d-2')).toThrowError(/une seule demande/);
      expect(depot.consulterAppels.nombre).toBe(1);
    });

    it('distingue les causes d’un échec de lecture', () => {
      const causes: [EchecRevue, string][] = [
        [new EchecRevue('HORS_LIGNE'), 'HORS_LIGNE'],
        [new EchecRevue('INACCESSIBLE'), 'INTROUVABLE'],
        [new EchecRevue('INCONNUE'), 'INCONNUE'],
        [new EchecRevue('CONFLIT', 'motif'), 'INCONNUE'],
      ];
      suivi.suivre('d-1');
      for (const [echec, cause] of causes) {
        depot.consulterAppels.echouer(echec);
        expect(suivi.etat()).withContext(echec.nature).toEqual({ statut: 'echec', cause: cause as never });
        suivi.reessayer();
      }
    });

    it('traite une erreur inattendue (pas un EchecRevue) comme un échec inconnu', () => {
      suivi.suivre('d-1');
      depot.consulterAppels.echouer(new TypeError('boom'));
      expect(suivi.etat()).toEqual({ statut: 'echec', cause: 'INCONNUE' });
    });

    it('relit après un échec, en repassant par le chargement', () => {
      suivi.suivre('d-1');
      depot.consulterAppels.echouer(new EchecRevue('HORS_LIGNE'));
      suivi.reessayer();
      expect(depot.consulterAppels.nombre).toBe(2);
      expect(depot.consulterAppels.parametres()).toEqual(['d-1']);
      expect(suivi.etat()).toEqual({ statut: 'chargement' });
      depot.consulterAppels.repondre(A_NOTER);
      expect(suivi.etat()).toEqual({ statut: 'chargee', revue: A_NOTER, envoiEnCours: false });
    });

    it('ne relit pas pendant une lecture ni une fois la revue affichée', () => {
      suivi.suivre('d-1');
      suivi.reessayer();
      expect(depot.consulterAppels.nombre).toBe(1);
      depot.consulterAppels.repondre(A_NOTER);
      suivi.reessayer();
      expect(depot.consulterAppels.nombre).toBe(1);
    });

    it('ne propose de réessayer qu’un échec qu’une nouvelle tentative peut corriger', () => {
      expect(peutReessayer('HORS_LIGNE')).toBeTrue();
      expect(peutReessayer('INCONNUE')).toBeTrue();
      expect(peutReessayer('INTROUVABLE')).toBeFalse();
    });
  });

  describe('note', () => {
    it('envoie la saisie, bloque la saisie pendant l’envoi, puis montre la revue que le serveur renvoie', () => {
      chargee();
      const saisie = uneSaisie(4, 'Travail soigné');
      suivi.noter(saisie);
      expect(depot.noterAppels.parametres()).toEqual(['d-1', saisie]);
      expect(suivi.etat()).toEqual({ statut: 'chargee', revue: A_NOTER, envoiEnCours: true });
      depot.noterAppels.repondre(EN_ATTENTE);
      expect(suivi.etat()).toEqual({ statut: 'chargee', revue: EN_ATTENTE, envoiEnCours: false });
      expect(suivi.resultat()).toEqual({ issue: 'enregistree' });
      expect(depot.consulterAppels.nombre).toBe(1);
    });

    it('n’envoie rien tant que la revue n’est pas chargée', () => {
      suivi.suivre('d-1');
      suivi.noter(uneSaisie());
      depot.consulterAppels.echouer(new EchecRevue('HORS_LIGNE'));
      suivi.noter(uneSaisie());
      expect(depot.noterAppels.nombre).toBe(0);
    });

    it('n’envoie rien quand le serveur n’attend pas de note du lecteur', () => {
      suivi.suivre('d-1');
      depot.consulterAppels.repondre(EN_ATTENTE);
      suivi.noter(uneSaisie());
      expect(depot.noterAppels.nombre).toBe(0);
      expect(suivi.resultat()).toBeNull();
    });

    it('n’envoie pas une seconde note pendant l’envoi de la première (double clic)', () => {
      chargee();
      suivi.noter(uneSaisie(4));
      suivi.noter(uneSaisie(5));
      expect(depot.noterAppels.nombre).toBe(1);
    });

    it('efface l’annonce précédente dès un nouvel envoi', () => {
      chargee();
      suivi.noter(uneSaisie());
      depot.noterAppels.echouer(new EchecRevue('HORS_LIGNE'));
      expect(suivi.resultat()).not.toBeNull();
      suivi.noter(uneSaisie());
      expect(suivi.resultat()).toBeNull();
    });

    describe('refus du serveur (409) : la revue est relue', () => {
      it('montre l’état relu et le motif du serveur', () => {
        chargee();
        suivi.noter(uneSaisie());
        depot.noterAppels.echouer(new EchecRevue('CONFLIT', 'Le délai d’évaluation de cette demande est écoulé'));
        // Pendant la relecture, la saisie reste bloquée.
        expect(depot.consulterAppels.nombre).toBe(2);
        expect(depot.consulterAppels.parametres()).toEqual(['d-1']);
        expect(suivi.etat()).toEqual({ statut: 'chargee', revue: A_NOTER, envoiEnCours: true });
        expect(suivi.resultat()).toBeNull();
        depot.consulterAppels.repondre(CLOSE);
        expect(suivi.etat()).toEqual({ statut: 'chargee', revue: CLOSE, envoiEnCours: false });
        expect(suivi.resultat()).toEqual({ issue: 'refusee', motif: 'Le délai d’évaluation de cette demande est écoulé' });
      });

      it('garde la revue affichée si elle ne peut pas être relue', () => {
        chargee();
        suivi.noter(uneSaisie());
        depot.noterAppels.echouer(new EchecRevue('CONFLIT', null));
        depot.consulterAppels.echouer(new EchecRevue('HORS_LIGNE'));
        expect(suivi.etat()).toEqual({ statut: 'chargee', revue: A_NOTER, envoiEnCours: false });
        expect(suivi.resultat()).toEqual({ issue: 'refusee', motif: null });
      });
    });

    describe('autres échecs : la revue et la saisie restent', () => {
      const cas: [EchecRevue | Error, unknown][] = [
        [new EchecRevue('HORS_LIGNE'), { issue: 'echouee', cause: 'HORS_LIGNE', motif: null }],
        [new EchecRevue('SAISIE_REFUSEE', 'La note doit être comprise entre 1 et 5'),
          { issue: 'echouee', cause: 'SAISIE_REFUSEE', motif: 'La note doit être comprise entre 1 et 5' }],
        [new EchecRevue('INACCESSIBLE'), { issue: 'echouee', cause: 'INACCESSIBLE', motif: null }],
        [new EchecRevue('INCONNUE'), { issue: 'echouee', cause: 'INCONNUE', motif: null }],
        [new Error('inattendu'), { issue: 'echouee', cause: 'INCONNUE', motif: null }],
      ];

      for (const [erreur, resultat] of cas) {
        it(erreur instanceof EchecRevue ? erreur.nature : 'erreur inattendue', () => {
          chargee();
          suivi.noter(uneSaisie());
          depot.noterAppels.echouer(erreur);
          expect(suivi.etat()).toEqual({ statut: 'chargee', revue: A_NOTER, envoiEnCours: false });
          expect(suivi.resultat()).toEqual(resultat as never);
          expect(depot.consulterAppels.nombre).toBe(1);
        });
      }

      it('permet un nouvel essai après un échec', () => {
        chargee();
        suivi.noter(uneSaisie());
        depot.noterAppels.echouer(new EchecRevue('HORS_LIGNE'));
        suivi.noter(uneSaisie());
        expect(depot.noterAppels.nombre).toBe(2);
      });
    });
  });

  describe('fermeture en cours d’appel', () => {
    it('abandonne la lecture : rien n’est émis après la destruction', () => {
      suivi.suivre('d-1');
      detruire();
      depot.consulterAppels.repondre(A_NOTER);
      expect(suivi.etat()).toEqual({ statut: 'chargement' });
    });

    it('abandonne l’envoi et la relecture d’un refus', () => {
      chargee();
      suivi.noter(uneSaisie());
      detruire();
      depot.noterAppels.echouer(new EchecRevue('CONFLIT', 'x'));
      expect(depot.consulterAppels.nombre).toBe(1);
      expect(suivi.resultat()).toBeNull();
    });
  });
});
