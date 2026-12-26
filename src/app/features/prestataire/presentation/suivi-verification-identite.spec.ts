import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EchecKyc } from '../domain/models/echec-kyc.model';
import { EchecPiece } from '../domain/models/piece-identite.model';
import { DossierKyc } from '../domain/models/verification.model';
import { PREPARATEUR_PIECE, VERIFICATION_IDENTITE_REPOSITORY } from '../domain/repositories/prestataire.repositories';
import { PreparateurPieceFactice, VerificationIdentiteRepositoryFactice } from '../testing/depots-factices';
import { unDossierEnAttente, unDossierKyc, unDossierRefuse, unDossierValide, unePiecePreparee } from '../testing/donnees';
import { EtapePiece, EtatVerification, SuiviVerificationIdentite } from './suivi-verification-identite';

const unFichier = (nom = 'cni.jpg'): File => new File([new Uint8Array([0xff, 0xd8, 0xff])], nom, { type: 'image/jpeg' });

describe('SuiviVerificationIdentite', () => {
  let depot: VerificationIdentiteRepositoryFactice;
  let preparateur: PreparateurPieceFactice;
  let suivi: SuiviVerificationIdentite;

  const etat = (): EtatVerification => suivi.etat();
  const etape = (): EtapePiece => {
    const courant = etat();
    if (courant.type !== 'affiche') {
      throw new Error(`dossier non affiché : ${courant.type}`);
    }
    return courant.etape;
  };
  const dossierAffiche = (): DossierKyc | null => {
    const courant = etat();
    return courant.type === 'affiche' ? courant.dossier : null;
  };
  /** Dossier affiché, puis pièce prête. */
  const piecePrete = (dossier: DossierKyc = unDossierKyc(), piece = unePiecePreparee()): void => {
    suivi.charger();
    depot.monDossierAppels.repondre(dossier);
    suivi.choisir(unFichier());
    preparateur.preparerAppels.repondre(piece);
  };

  beforeEach(() => {
    depot = new VerificationIdentiteRepositoryFactice();
    preparateur = new PreparateurPieceFactice();
    TestBed.configureTestingModule({
      providers: [
        SuiviVerificationIdentite,
        { provide: VERIFICATION_IDENTITE_REPOSITORY, useValue: depot },
        { provide: PREPARATEUR_PIECE, useValue: preparateur },
      ],
    });
    suivi = TestBed.inject(SuiviVerificationIdentite);
  });

  describe('dossier', () => {
    it('ne lit rien avant qu’on le demande', () => {
      expect(etat()).toEqual({ type: 'initial' });
      expect(depot.monDossierAppels.nombre).toBe(0);
    });

    it('montre le chargement, puis le dossier du serveur sans pièce', () => {
      suivi.charger();
      expect(etat()).toEqual({ type: 'chargement' });
      depot.monDossierAppels.repondre(unDossierRefuse());
      expect(etat()).toEqual({ type: 'affiche', dossier: unDossierRefuse(), etape: { type: 'aucune', echec: null } });
    });

    it('montre la nature de l’échec de lecture', () => {
      suivi.charger();
      depot.monDossierAppels.echouer(new EchecKyc('ACCES_REFUSE'));
      expect(etat()).toEqual({ type: 'echec', nature: 'ACCES_REFUSE' });
    });

    it('ramène une erreur inattendue à un échec inconnu', () => {
      suivi.charger();
      depot.monDossierAppels.echouer(new TypeError('boom'));
      expect(etat()).toEqual({ type: 'echec', nature: 'INCONNUE' });
    });

    it('relit après un échec, mais jamais pendant un chargement ni une fois le dossier affiché', () => {
      suivi.charger();
      suivi.charger();
      expect(depot.monDossierAppels.nombre).toBe(1);
      depot.monDossierAppels.echouer(new EchecKyc('HORS_LIGNE'));
      suivi.charger();
      expect(depot.monDossierAppels.nombre).toBe(2);
      depot.monDossierAppels.repondre(unDossierKyc());
      suivi.charger();
      expect(depot.monDossierAppels.nombre).toBe(2);
    });
  });

  describe('choix de la pièce', () => {
    it('prépare le fichier choisi puis montre la pièce prête', () => {
      suivi.charger();
      depot.monDossierAppels.repondre(unDossierKyc());
      const fichier = unFichier();
      suivi.choisir(fichier);
      expect(etape()).toEqual({ type: 'preparation' });
      expect(preparateur.preparerAppels.parametres()).toEqual([fichier]);
      preparateur.preparerAppels.repondre(unePiecePreparee());
      expect(etape()).toEqual({ type: 'prete', piece: unePiecePreparee(), echec: null });
    });

    it('explique un fichier refusé et revient au choix', () => {
      suivi.charger();
      depot.monDossierAppels.repondre(unDossierKyc());
      suivi.choisir(unFichier());
      preparateur.preparerAppels.echouer(new EchecPiece('FORMAT_NON_ACCEPTE'));
      expect(etape()).toEqual({ type: 'aucune', echec: new EchecPiece('FORMAT_NON_ACCEPTE') });
      expect((etape() as { echec: EchecPiece }).echec.raison).toBe('FORMAT_NON_ACCEPTE');
    });

    it('ramène une erreur inattendue de préparation à un fichier illisible', () => {
      suivi.charger();
      depot.monDossierAppels.repondre(unDossierKyc());
      suivi.choisir(unFichier());
      preparateur.preparerAppels.echouer(new RangeError('mémoire'));
      expect((etape() as { echec: EchecPiece }).echec.raison).toBe('INTROUVABLE');
    });

    it('accepte une pièce après un refus (REJECTED), comme le serveur', () => {
      piecePrete(unDossierRefuse());
      expect(etape().type).toBe('prete');
    });

    it('ne propose rien pendant l’examen ni après validation (le serveur répondrait 409)', () => {
      for (const dossier of [unDossierEnAttente(), unDossierValide()]) {
        suivi = TestBed.runInInjectionContext(() => new SuiviVerificationIdentite());
        suivi.charger();
        depot.monDossierAppels.repondre(dossier);
        suivi.choisir(unFichier());
        expect(etape()).withContext(dossier.statut).toEqual({ type: 'aucune', echec: null });
      }
      expect(preparateur.preparerAppels.nombre).toBe(0);
    });

    it('ignore un choix avant l’affichage du dossier, ou pendant une préparation', () => {
      suivi.choisir(unFichier());
      suivi.charger();
      suivi.choisir(unFichier());
      depot.monDossierAppels.repondre(unDossierKyc());
      suivi.choisir(unFichier());
      suivi.choisir(unFichier('autre.jpg'));
      expect(preparateur.preparerAppels.nombre).toBe(1);
    });

    it('remplace une pièce prête par un nouveau choix', () => {
      piecePrete();
      suivi.choisir(unFichier('autre.png'));
      expect(etape()).toEqual({ type: 'preparation' });
      const autre = unePiecePreparee({ nomOrigine: 'autre.png' });
      preparateur.preparerAppels.repondre(autre);
      expect(etape()).toEqual({ type: 'prete', piece: autre, echec: null });
    });

    it('retire la pièce prête, et seulement elle', () => {
      piecePrete();
      suivi.retirer();
      expect(etape()).toEqual({ type: 'aucune', echec: null });
      suivi.choisir(unFichier());
      suivi.retirer();
      expect(etape()).toEqual({ type: 'preparation' });
    });
  });

  describe('envoi', () => {
    it('envoie la pièce prête, suit la progression, puis montre le dossier rendu par le serveur et l’annonce', () => {
      const piece = unePiecePreparee();
      piecePrete(unDossierKyc(), piece);
      suivi.envoyer();
      expect(depot.envoyerAppels.parametres()).toEqual([piece]);
      expect(etape()).toEqual({ type: 'envoi', piece, part: null });
      depot.envoyerAppels.emettre({ type: 'progression', part: 0.4 });
      expect(etape()).toEqual({ type: 'envoi', piece, part: 0.4 });
      expect(suivi.annonce()).toBeNull();
      depot.envoyerAppels.repondre({ type: 'enregistree', dossier: unDossierEnAttente() });
      expect(etat()).toEqual({ type: 'affiche', dossier: unDossierEnAttente(), etape: { type: 'aucune', echec: null } });
      expect(suivi.annonce()).toEqual({ message: 'Pièce envoyée : elle sera examinée par l’équipe Kartier.', ton: 'succes', numero: 1 });
    });

    it('n’envoie rien sans pièce prête, ni deux fois la même pendant l’envoi', () => {
      suivi.envoyer();
      suivi.charger();
      depot.monDossierAppels.repondre(unDossierKyc());
      suivi.envoyer();
      suivi.choisir(unFichier());
      suivi.envoyer();
      preparateur.preparerAppels.repondre(unePiecePreparee());
      suivi.envoyer();
      suivi.envoyer();
      expect(depot.envoyerAppels.nombre).toBe(1);
    });

    it('ignore un choix ou un retrait pendant l’envoi', () => {
      piecePrete();
      suivi.envoyer();
      suivi.choisir(unFichier());
      suivi.retirer();
      expect(etape().type).toBe('envoi');
      expect(preparateur.preparerAppels.nombre).toBe(1);
    });

    it('garde la pièce avec la cause d’un échec, puis la renvoie sur demande', () => {
      const piece = unePiecePreparee();
      piecePrete(unDossierKyc(), piece);
      suivi.envoyer();
      depot.envoyerAppels.echouer(new EchecKyc('HORS_LIGNE'));
      expect(etape()).toEqual({ type: 'prete', piece, echec: new EchecKyc('HORS_LIGNE') });
      expect(dossierAffiche()).toEqual(unDossierKyc());
      expect(suivi.annonce()).toBeNull();
      suivi.envoyer();
      expect(depot.envoyerAppels.nombre).toBe(2);
      depot.envoyerAppels.repondre({ type: 'enregistree', dossier: unDossierEnAttente() });
      expect(dossierAffiche()).toEqual(unDossierEnAttente());
    });

    it('garde le motif du serveur d’une pièce refusée (400) ou trop lourde (413)', () => {
      piecePrete();
      suivi.envoyer();
      depot.envoyerAppels.echouer(new EchecKyc('TROP_VOLUMINEUSE', 'Le document dépasse la taille maximale de 5 Mo'));
      const courante = etape() as { echec: EchecKyc };
      expect(courante.echec.nature).toBe('TROP_VOLUMINEUSE');
      expect(courante.echec.motif).toBe('Le document dépasse la taille maximale de 5 Mo');
    });

    it('ramène une erreur inattendue d’envoi à un échec inconnu', () => {
      piecePrete();
      suivi.envoyer();
      depot.envoyerAppels.echouer(new Error('boom'));
      expect((etape() as { echec: EchecKyc }).echec.nature).toBe('INCONNUE');
    });

    it('n’applique pas une progression tardive après l’issue de l’envoi', () => {
      const piece = unePiecePreparee();
      piecePrete(unDossierKyc(), piece);
      suivi.envoyer();
      depot.envoyerAppels.emettre({ type: 'enregistree', dossier: unDossierEnAttente() });
      depot.envoyerAppels.emettre({ type: 'progression', part: 0.9 });
      expect(etat()).toEqual({ type: 'affiche', dossier: unDossierEnAttente(), etape: { type: 'aucune', echec: null } });
    });

    describe('refus dans l’état du dossier (409)', () => {
      it('relit le dossier, le montre, et annonce le motif du serveur', () => {
        piecePrete();
        suivi.envoyer();
        depot.envoyerAppels.echouer(new EchecKyc('CONFLIT', 'Votre identité est déjà vérifiée : aucune nouvelle pièce n’est nécessaire'));
        expect(depot.monDossierAppels.nombre).toBe(2);
        expect(etape().type).toBe('envoi');
        depot.monDossierAppels.repondre(unDossierValide());
        expect(etat()).toEqual({ type: 'affiche', dossier: unDossierValide(), etape: { type: 'aucune', echec: null } });
        expect(suivi.annonce()).toEqual({
          message: 'Votre identité est déjà vérifiée : aucune nouvelle pièce n’est nécessaire', ton: 'attention', numero: 1,
        });
      });

      it('garde la pièce si le dossier relu permet encore l’envoi', () => {
        const piece = unePiecePreparee();
        piecePrete(unDossierKyc(), piece);
        suivi.envoyer();
        depot.envoyerAppels.echouer(new EchecKyc('CONFLIT'));
        depot.monDossierAppels.repondre(unDossierRefuse());
        expect(etat()).toEqual({ type: 'affiche', dossier: unDossierRefuse(), etape: { type: 'prete', piece, echec: null } });
        expect(suivi.annonce()?.message).toBe('Votre dossier a changé entre-temps : il est affiché à jour.');
      });

      it('garde le dossier affiché et la pièce si la relecture échoue', () => {
        const piece = unePiecePreparee();
        piecePrete(unDossierRefuse(), piece);
        suivi.envoyer();
        depot.envoyerAppels.echouer(new EchecKyc('CONFLIT', 'Une pièce d’identité vient d’être soumise pour ce compte'));
        depot.monDossierAppels.echouer(new EchecKyc('HORS_LIGNE'));
        expect(etat()).toEqual({ type: 'affiche', dossier: unDossierRefuse(), etape: { type: 'prete', piece, echec: null } });
        expect(suivi.annonce()?.message).toBe('Une pièce d’identité vient d’être soumise pour ce compte');
      });
    });

    it('numérote chaque annonce, pour qu’un même message soit annoncé à nouveau', () => {
      piecePrete(unDossierRefuse());
      suivi.envoyer();
      depot.envoyerAppels.echouer(new EchecKyc('CONFLIT'));
      depot.monDossierAppels.repondre(unDossierRefuse());
      suivi.envoyer();
      depot.envoyerAppels.echouer(new EchecKyc('CONFLIT'));
      depot.monDossierAppels.repondre(unDossierRefuse());
      expect(suivi.annonce()?.numero).toBe(2);
    });
  });

  describe('page quittée', () => {
    let injecteur: EnvironmentInjector;

    beforeEach(() => {
      injecteur = createEnvironmentInjector([SuiviVerificationIdentite], TestBed.inject(EnvironmentInjector));
      suivi = injecteur.get(SuiviVerificationIdentite);
    });

    it('abandonne l’envoi en cours et ne change plus rien', () => {
      piecePrete();
      suivi.envoyer();
      expect(depot.envoyerAppels.ecoute()).toBeTrue();
      injecteur.destroy();
      expect(depot.envoyerAppels.ecoute()).toBeFalse();
    });

    it('abandonne la lecture et la préparation en cours', () => {
      suivi.charger();
      expect(depot.monDossierAppels.ecoute()).toBeTrue();
      injecteur.destroy();
      expect(depot.monDossierAppels.ecoute()).toBeFalse();

      injecteur = createEnvironmentInjector([SuiviVerificationIdentite], TestBed.inject(EnvironmentInjector));
      suivi = injecteur.get(SuiviVerificationIdentite);
      suivi.charger();
      depot.monDossierAppels.repondre(unDossierKyc());
      suivi.choisir(unFichier());
      injecteur.destroy();
      expect(preparateur.preparerAppels.ecoute()).toBeFalse();
    });
  });
});
