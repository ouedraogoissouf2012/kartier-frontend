import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PlageCohortes } from '../domain/models/plage-cohortes.model';
import { COHORTES_REPOSITORY } from '../domain/repositories/analytics.repositories';
import { CohortesRepositoryFactice } from '../testing/cohortes-factice';
import { retentionAoutSeptembre, retentionDeTest } from '../testing/donnees-cohortes';
import { SuiviCohortes } from './suivi-cohortes';

const AOUT_SEPTEMBRE: PlageCohortes = { depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 9 } };
const JUIN_SEPTEMBRE: PlageCohortes = { depuis: { annee: 2026, numero: 6 }, jusqua: { annee: 2026, numero: 9 } };
const JANVIER_JUIN: PlageCohortes = { depuis: { annee: 2026, numero: 1 }, jusqua: { annee: 2026, numero: 6 } };

describe('SuiviCohortes', () => {
  let depot: CohortesRepositoryFactice;
  let injecteur: EnvironmentInjector;
  let suivi: SuiviCohortes;

  beforeEach(() => {
    depot = new CohortesRepositoryFactice();
    injecteur = createEnvironmentInjector(
      [SuiviCohortes, { provide: COHORTES_REPOSITORY, useValue: depot }],
      TestBed.inject(EnvironmentInjector),
    );
    suivi = injecteur.get(SuiviCohortes);
  });

  afterEach(() => injecteur.destroy());

  /** Les cohortes de juin à septembre 2026 (vues le 25/12/2026). */
  const retentionJuinSeptembre = () => retentionDeTest({ plage: JUIN_SEPTEMBRE });

  describe('premier chargement', () => {
    it('ne lit rien avant qu’on le lui demande', () => {
      expect(depot.appels.nombre).toBe(0);
      expect(suivi.retention()).toBeNull();
      expect(suivi.enCours()).toBeNull();
      expect(suivi.annonce()).toBe('');
    });

    it('lit la plage par défaut DU SERVEUR (aucune plage envoyée : son horloge décide du mois en cours), tous les inscrits', () => {
      suivi.charger();
      expect(depot.appels.nombre).toBe(1);
      expect(depot.appels.parametres()).toEqual([null]);
      expect(suivi.enCours()).toEqual({ plage: null });
      expect(suivi.segment()).toBe('ensemble');
      expect(suivi.vue()).toBeNull();
      expect(suivi.annonce()).toBe('Chargement des cohortes…');
    });

    it('montre les cohortes reçues, leur vue pour le segment et les inscrits par segment', () => {
      suivi.charger();
      const retention = retentionAoutSeptembre();
      depot.appels.repondre(retention);

      expect(suivi.retention()).toBe(retention);
      expect(suivi.enCours()).toBeNull();
      expect(suivi.echec()).toBeNull();
      expect(suivi.vue()?.lignes.length).toBe(2);
      expect(suivi.vue()?.segment).toBe('ensemble');
      expect(suivi.inscrits()).toEqual({ ensemble: 15, clients: 13, prestataires: 2 });
      expect(suivi.annonce()).toBe('Rétention de tous les inscrits d’août 2026 à septembre 2026 : 15 inscrits.');
    });

    it('un échec sans cohortes affichées : l’échec typé, avec la demande à relire', () => {
      suivi.charger();
      depot.appels.echouer({ type: 'ACCES_REFUSE', motif: null });

      expect(suivi.retention()).toBeNull();
      expect(suivi.enCours()).toBeNull();
      expect(suivi.echec()).toEqual({ plage: null, echec: { type: 'ACCES_REFUSE', motif: null } });
      expect(suivi.annonce()).withContext('l’échec a sa propre alerte').toBe('');
    });

    it('une erreur qui n’est pas un échec du domaine (défaut de programmation) est montrée comme une indisponibilité', () => {
      suivi.charger();
      depot.appels.echouer(new TypeError('x is undefined'));
      expect(suivi.echec()?.echec).toEqual({ type: 'INDISPONIBLE', reference: null });
    });

    it('« Réessayer » relit la même demande (plage par défaut du serveur)', () => {
      suivi.charger();
      depot.appels.echouer({ type: 'HORS_LIGNE' });
      suivi.reessayer();

      expect(depot.appels.nombre).toBe(2);
      expect(depot.appels.parametres()).toEqual([null]);
      expect(suivi.echec()).toBeNull();
      expect(suivi.enCours()).toEqual({ plage: null });
      depot.appels.repondre(retentionAoutSeptembre());
      expect(suivi.retention()).not.toBeNull();
    });
  });

  describe('filtre par type d’utilisateur', () => {
    beforeEach(() => {
      suivi.charger();
      depot.appels.repondre(retentionAoutSeptembre());
    });

    it('change la vue sans aucune requête (chaque cohorte porte ses trois segments)', () => {
      suivi.choisirSegment('prestataires');
      expect(depot.appels.nombre).toBe(1);
      expect(suivi.segment()).toBe('prestataires');
      expect(suivi.vue()?.segment).toBe('prestataires');
      expect(suivi.vue()?.inscrits).toBe(2);
      expect(suivi.annonce()).toBe('Rétention des prestataires d’août 2026 à septembre 2026 : 2 inscrits.');
    });

    it('le segment choisi reste lors d’un changement de période', () => {
      suivi.choisirSegment('clients');
      suivi.choisirPlage(JUIN_SEPTEMBRE);
      depot.appels.repondre(retentionJuinSeptembre());
      expect(suivi.vue()?.segment).toBe('clients');
    });
  });

  describe('filtre par période', () => {
    beforeEach(() => {
      suivi.charger();
      depot.appels.repondre(retentionAoutSeptembre());
    });

    it('lit la nouvelle plage ; les cohortes affichées restent pendant le chargement (pas de saut de mise en page)', () => {
      suivi.choisirPlage(JUIN_SEPTEMBRE);
      expect(depot.appels.nombre).toBe(2);
      expect(depot.appels.parametres()).toEqual([JUIN_SEPTEMBRE]);
      expect(suivi.enCours()).toEqual({ plage: JUIN_SEPTEMBRE });
      expect(suivi.retention()?.plage).toEqual(AOUT_SEPTEMBRE);
      expect(suivi.annonce()).toBe('Chargement des cohortes de juin 2026 à septembre 2026…');

      depot.appels.repondre(retentionJuinSeptembre());
      expect(suivi.retention()?.plage).toEqual(JUIN_SEPTEMBRE);
      expect(suivi.enCours()).toBeNull();
    });

    it('la plage déjà affichée : aucune requête', () => {
      suivi.choisirPlage({ depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 9 } });
      expect(depot.appels.nombre).toBe(1);
      expect(suivi.enCours()).toBeNull();
    });

    it('la plage en cours de lecture : aucune seconde requête', () => {
      suivi.choisirPlage(JUIN_SEPTEMBRE);
      suivi.choisirPlage({ depuis: { annee: 2026, numero: 6 }, jusqua: { annee: 2026, numero: 9 } });
      expect(depot.appels.nombre).toBe(2);
    });

    it('une seule lecture compte : une réponse tardive ne remplace jamais la dernière plage choisie', () => {
      suivi.choisirPlage(JUIN_SEPTEMBRE);
      suivi.choisirPlage(JANVIER_JUIN);
      depot.appels.repondre(retentionDeTest({ plage: JANVIER_JUIN }), 2);
      depot.appels.repondre(retentionJuinSeptembre(), 1);
      expect(suivi.retention()?.plage).toEqual(JANVIER_JUIN);
      expect(suivi.enCours()).toBeNull();
    });

    it('revenir à la plage affichée pendant une lecture l’abandonne (sa réponse tardive est ignorée)', () => {
      suivi.choisirPlage(JUIN_SEPTEMBRE);
      suivi.choisirPlage(AOUT_SEPTEMBRE);
      expect(suivi.enCours()).toBeNull();
      depot.appels.repondre(retentionJuinSeptembre(), 1);
      expect(suivi.retention()?.plage).toEqual(AOUT_SEPTEMBRE);
    });

    it('un échec garde les cohortes affichées et retient la plage refusée, que « Réessayer » relit', () => {
      suivi.choisirPlage(JUIN_SEPTEMBRE);
      depot.appels.echouer({ type: 'PLAGE_REFUSEE', motif: 'Au plus 24 mois de cohortes par requête' });

      expect(suivi.retention()?.plage).toEqual(AOUT_SEPTEMBRE);
      expect(suivi.echec()).toEqual({ plage: JUIN_SEPTEMBRE, echec: { type: 'PLAGE_REFUSEE', motif: 'Au plus 24 mois de cohortes par requête' } });
      expect(suivi.annonce()).toBe('Rétention de tous les inscrits d’août 2026 à septembre 2026 : 15 inscrits.');

      suivi.reessayer();
      expect(depot.appels.parametres()).toEqual([JUIN_SEPTEMBRE]);
      expect(suivi.echec()).toBeNull();
    });

    it('choisir à nouveau la plage affichée efface l’échec d’une autre plage', () => {
      suivi.choisirPlage(JUIN_SEPTEMBRE);
      depot.appels.echouer({ type: 'HORS_LIGNE' });
      suivi.choisirPlage(AOUT_SEPTEMBRE);
      expect(suivi.echec()).toBeNull();
      expect(depot.appels.nombre).toBe(2);
    });

    it('« Actualiser » relit la plage affichée, explicitement (le serveur sert son cache jusqu’à valableJusqua)', () => {
      suivi.actualiser();
      expect(depot.appels.nombre).toBe(2);
      expect(depot.appels.parametres()).toEqual([AOUT_SEPTEMBRE]);
      expect(suivi.enCours()).toEqual({ plage: AOUT_SEPTEMBRE });
    });
  });

  it('« Actualiser » sans cohortes affichées relit la plage par défaut', () => {
    suivi.actualiser();
    expect(depot.appels.parametres()).toEqual([null]);
  });

  it('s’arrête avec la page : une réponse arrivée après la destruction est ignorée', () => {
    const autreDepot = new CohortesRepositoryFactice();
    const autreInjecteur = createEnvironmentInjector(
      [SuiviCohortes, { provide: COHORTES_REPOSITORY, useValue: autreDepot }],
      TestBed.inject(EnvironmentInjector),
    );
    const autreSuivi = autreInjecteur.get(SuiviCohortes);
    autreSuivi.charger();
    autreInjecteur.destroy();
    autreDepot.appels.repondre(retentionAoutSeptembre());
    expect(autreSuivi.retention()).toBeNull();
  });
});
