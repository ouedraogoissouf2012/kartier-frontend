import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HEATMAP_REPOSITORY } from '../domain/repositories/analytics.repositories';
import { heatmapAbidjan, heatmapDeTest } from '../testing/donnees';
import { HeatmapRepositoryFactice } from '../testing/heatmap-factice';
import { SuiviHeatmap } from './suivi-heatmap';

describe('SuiviHeatmap', () => {
  let depot: HeatmapRepositoryFactice;
  let injecteur: EnvironmentInjector;
  let suivi: SuiviHeatmap;

  beforeEach(() => {
    depot = new HeatmapRepositoryFactice();
    injecteur = createEnvironmentInjector(
      [SuiviHeatmap, { provide: HEATMAP_REPOSITORY, useValue: depot }],
      TestBed.inject(EnvironmentInjector),
    );
    suivi = injecteur.get(SuiviHeatmap);
  });

  afterEach(() => injecteur.destroy());

  describe('premier chargement', () => {
    it('ne lit rien avant qu’on le lui demande', () => {
      expect(depot.appels.nombre).toBe(0);
      expect(suivi.heatmap()).toBeNull();
      expect(suivi.enCours()).toBeNull();
    });

    it('lit la période par défaut (30 jours), toutes catégories', () => {
      suivi.charger();
      expect(depot.appels.nombre).toBe(1);
      expect(depot.appels.parametres()).toEqual(['30j']);
      expect(suivi.periode()).toBe('30j');
      expect(suivi.categorie()).toBeNull();
      expect(suivi.enCours()).toBe('30j');
      expect(suivi.vue()).toBeNull();
    });

    it('montre la heatmap reçue et sa vue', () => {
      suivi.charger();
      const heatmap = heatmapAbidjan();
      depot.appels.repondre(heatmap);

      expect(suivi.heatmap()).toBe(heatmap);
      expect(suivi.enCours()).toBeNull();
      expect(suivi.echec()).toBeNull();
      expect(suivi.vue()?.lignes.map((l) => l.quartier.nom)).toEqual(['Angré', 'Cocody', 'Riviera']);
      expect(suivi.choix().length).toBe(12);
      expect(suivi.annonce()).toBe('Carte des 30 derniers jours : 9 demandes dans 2 quartiers sur 3.');
    });

    it('un échec sans carte affichée : l’échec typé, rien d’autre', () => {
      suivi.charger();
      depot.appels.echouer({ type: 'ACCES_REFUSE', motif: null });

      expect(suivi.heatmap()).toBeNull();
      expect(suivi.enCours()).toBeNull();
      expect(suivi.echec()).toEqual({ periode: '30j', echec: { type: 'ACCES_REFUSE', motif: null } });
      expect(suivi.periode()).toBe('30j');
    });

    it('une erreur qui n’est pas un échec du domaine (défaut de programmation) est montrée comme une indisponibilité', () => {
      suivi.charger();
      depot.appels.echouer(new TypeError('x is undefined'));
      expect(suivi.echec()?.echec).toEqual({ type: 'INDISPONIBLE' });
    });

    it('« Réessayer » relit la période en échec', () => {
      suivi.charger();
      depot.appels.echouer({ type: 'HORS_LIGNE' });
      suivi.reessayer();

      expect(depot.appels.nombre).toBe(2);
      expect(depot.appels.parametres()).toEqual(['30j']);
      expect(suivi.echec()).toBeNull();
      expect(suivi.enCours()).toBe('30j');
      depot.appels.repondre(heatmapAbidjan());
      expect(suivi.heatmap()).not.toBeNull();
    });
  });

  describe('changement de période', () => {
    beforeEach(() => {
      suivi.charger();
      depot.appels.repondre(heatmapAbidjan());
    });

    it('lit la nouvelle période et garde la carte affichée pendant le chargement (pas de saut de mise en page)', () => {
      const avant = suivi.heatmap();
      suivi.choisirPeriode('7j');

      expect(depot.appels.parametres()).toEqual(['7j']);
      expect(suivi.periode()).toBe('7j');
      expect(suivi.enCours()).toBe('7j');
      expect(suivi.heatmap()).toBe(avant);
      expect(suivi.annonce()).toBe('Chargement de la carte des 7 derniers jours…');

      const nouvelle = heatmapAbidjan({ periode: '7j' });
      depot.appels.repondre(nouvelle);
      expect(suivi.heatmap()).toBe(nouvelle);
      expect(suivi.enCours()).toBeNull();
      expect(suivi.annonce()).toBe('Carte des 7 derniers jours : 9 demandes dans 2 quartiers sur 3.');
    });

    it('la période déjà affichée : aucune requête', () => {
      suivi.choisirPeriode('30j');
      expect(depot.appels.nombre).toBe(1);
      expect(suivi.enCours()).toBeNull();
    });

    it('la période déjà en cours de chargement : aucune seconde requête', () => {
      suivi.choisirPeriode('90j');
      suivi.choisirPeriode('90j');
      expect(depot.appels.nombre).toBe(2);
    });

    it('une réponse tardive d’une période abandonnée est ignorée : seule la dernière choisie s’affiche', () => {
      suivi.choisirPeriode('7j');
      suivi.choisirPeriode('90j');
      expect(depot.appels.nombre).toBe(3);

      const de90 = heatmapAbidjan({ periode: '90j' });
      depot.appels.repondre(de90, 2);
      depot.appels.repondre(heatmapAbidjan({ periode: '7j' }), 1);

      expect(suivi.heatmap()).toBe(de90);
      expect(suivi.periode()).toBe('90j');
      expect(suivi.enCours()).toBeNull();
    });

    it('un échec tardif d’une période abandonnée est ignoré aussi', () => {
      suivi.choisirPeriode('7j');
      suivi.choisirPeriode('90j');
      depot.appels.echouer({ type: 'HORS_LIGNE' }, 1);
      expect(suivi.echec()).toBeNull();
      expect(suivi.enCours()).toBe('90j');
    });

    it('revenir à la période affichée pendant un chargement l’abandonne, sans nouvelle requête', () => {
      const affichee = suivi.heatmap();
      suivi.choisirPeriode('90j');
      suivi.choisirPeriode('30j');

      expect(depot.appels.nombre).toBe(2);
      expect(suivi.enCours()).toBeNull();
      expect(suivi.periode()).toBe('30j');
      depot.appels.repondre(heatmapAbidjan({ periode: '90j' }));
      expect(suivi.heatmap()).toBe(affichee);
    });

    it('un échec garde la carte affichée, remet le filtre sur sa période et retient la période en échec', () => {
      const affichee = suivi.heatmap();
      suivi.choisirPeriode('90j');
      depot.appels.echouer({ type: 'INDISPONIBLE' });

      expect(suivi.heatmap()).toBe(affichee);
      expect(suivi.periode()).toBe('30j');
      expect(suivi.echec()).toEqual({ periode: '90j', echec: { type: 'INDISPONIBLE' } });

      suivi.reessayer();
      expect(depot.appels.parametres()).toEqual(['90j']);
      expect(suivi.periode()).toBe('90j');
      expect(suivi.echec()).toBeNull();
    });

    it('choisir une autre période après un échec efface l’échec', () => {
      suivi.choisirPeriode('90j');
      depot.appels.echouer({ type: 'INDISPONIBLE' });
      suivi.choisirPeriode('7j');
      expect(suivi.echec()).toBeNull();
      expect(depot.appels.parametres()).toEqual(['7j']);
    });

    it('le filtre montre toujours la période de la carte reçue', () => {
      suivi.choisirPeriode('7j');
      depot.appels.repondre(heatmapAbidjan({ periode: '90j' }));
      expect(suivi.periode()).toBe('90j');
    });

    it('« Actualiser » relit la période affichée (le serveur sert son cache jusqu’à valableJusqua)', () => {
      suivi.actualiser();
      expect(depot.appels.nombre).toBe(2);
      expect(depot.appels.parametres()).toEqual(['30j']);
      expect(suivi.enCours()).toBe('30j');
    });
  });

  describe('filtre de catégorie', () => {
    beforeEach(() => {
      suivi.charger();
      depot.appels.repondre(heatmapAbidjan());
    });

    it('filtre sans nouvelle requête et annonce la vue filtrée', () => {
      suivi.choisirCategorie('PLOMBERIE');
      expect(depot.appels.nombre).toBe(1);
      expect(suivi.categorie()).toBe('PLOMBERIE');
      expect(suivi.vue()?.demandesSurCarte).toBe(5);
      expect(suivi.annonce()).toBe('Carte des 30 derniers jours, Plomberie : 5 demandes dans 2 quartiers sur 3.');
    });

    it('le filtre survit à un changement de période', () => {
      suivi.choisirCategorie('MENAGE');
      suivi.choisirPeriode('7j');
      depot.appels.repondre(heatmapDeTest({ periode: '7j' }));
      expect(suivi.categorie()).toBe('MENAGE');
    });

    it('revient à toutes les catégories', () => {
      suivi.choisirCategorie('MENAGE');
      suivi.choisirCategorie(null);
      expect(suivi.vue()?.demandesSurCarte).toBe(9);
    });
  });

  it('cesse d’écouter le dépôt quand la page est détruite', () => {
    suivi.charger();
    injecteur.destroy();
    depot.appels.repondre(heatmapAbidjan());
    expect(suivi.heatmap()).toBeNull();
    injecteur = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
  });
});
