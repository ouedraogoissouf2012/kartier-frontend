import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { EN_CHARGEMENT, etatErreur, etatPret } from '../../../shared/etat/etat-chargement';
import { TRUST_SCORES_REPOSITORY } from '../domain/repositories/utilisateurs.repositories';
import { TrustScoresRepositoryFactice } from '../testing/depots-factices';
import { unTrustScore } from '../testing/donnees';
import { CONCURRENCE_TRUST_SCORES, ChargeurTrustScores } from './chargeur-trust-scores';

describe('ChargeurTrustScores', () => {
  let depot: TrustScoresRepositoryFactice;
  let chargeur: ChargeurTrustScores;

  const demandes = (): string[] => Array.from({ length: depot.trustScoreAppels.nombre }, (_, i) => depot.trustScoreAppels.parametres(i)[0]);
  const repondre = (indice: number, score = 70): void => {
    const id = depot.trustScoreAppels.parametres(indice)[0];
    depot.trustScoreAppels.repondre(unTrustScore({ prestataireId: id, score }), indice);
  };

  beforeEach(() => {
    depot = new TrustScoresRepositoryFactice();
    TestBed.configureTestingModule({
      providers: [ChargeurTrustScores, { provide: TRUST_SCORES_REPOSITORY, useValue: depot }],
    });
    chargeur = TestBed.inject(ChargeurTrustScores);
  });

  it('lit le Trust Score de chaque prestataire affiché, au plus quatre à la fois', () => {
    expect(CONCURRENCE_TRUST_SCORES).toBe(4);
    chargeur.afficher(['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
    expect(demandes()).toEqual(['p1', 'p2', 'p3', 'p4']);
    repondre(0);
    expect(demandes()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
  });

  it('est « en chargement » pour un prestataire sans résultat, puis donne le résultat', () => {
    chargeur.afficher(['p1']);
    expect(chargeur.etatDe('p1')).toEqual(EN_CHARGEMENT);
    repondre(0, 81);
    expect(chargeur.etatDe('p1')).toEqual(etatPret(unTrustScore({ prestataireId: 'p1', score: 81 })));
  });

  it('garde l’échec d’un prestataire sans bloquer les autres, avec un message', () => {
    chargeur.afficher(['p1', 'p2']);
    depot.trustScoreAppels.echouer(new HttpErrorResponse({ status: 500 }), 0);
    repondre(1);
    expect(chargeur.etatDe('p1')).toEqual(etatErreur('Trust Score indisponible.'));
    expect(chargeur.etatDe('p2').statut).toBe('pret');
  });

  it('ne relit pas un prestataire déjà connu quand il réapparaît', () => {
    chargeur.afficher(['p1']);
    repondre(0);
    chargeur.afficher(['p2']);
    chargeur.afficher(['p1', 'p2']);
    expect(demandes()).toEqual(['p1', 'p2']);
  });

  it('un nouvel affichage identique ne relance aucune lecture', () => {
    chargeur.afficher(['p1', 'p2']);
    chargeur.afficher(['p1', 'p2']);
    expect(demandes()).toEqual(['p1', 'p2']);
  });

  it('abandonne les lectures de la page quittée, et les reprend si elle revient', () => {
    chargeur.afficher(['p1', 'p2', 'p3', 'p4', 'p5']);
    chargeur.afficher(['p9']);
    expect(demandes()).toEqual(['p1', 'p2', 'p3', 'p4', 'p9']);
    repondre(0);
    expect(chargeur.etatDe('p1')).toEqual(EN_CHARGEMENT);
    chargeur.afficher(['p1']);
    expect(demandes().slice(5)).toEqual(['p1']);
  });

  it('relit un prestataire sur demande (après un échec ou un changement qui modifie son score)', () => {
    chargeur.afficher(['p1']);
    repondre(0, 50);
    chargeur.relire('p1');
    expect(chargeur.etatDe('p1')).toEqual(EN_CHARGEMENT);
    expect(demandes()).toEqual(['p1', 'p1']);
    repondre(1, 75);
    expect(chargeur.etatDe('p1')).toEqual(etatPret(unTrustScore({ prestataireId: 'p1', score: 75 })));
  });

  it('garde les lectures des prestataires toujours affichés quand l’affichage change en partie (recherche, vue)', () => {
    chargeur.afficher(['p1', 'p2']);
    chargeur.afficher(['p2', 'p3']);
    expect(demandes()).toEqual(['p1', 'p2', 'p3']);
    repondre(0);
    expect(chargeur.etatDe('p1')).toEqual(EN_CHARGEMENT);
    repondre(1, 61);
    expect(chargeur.etatDe('p2')).toEqual(etatPret(unTrustScore({ prestataireId: 'p2', score: 61 })));
  });

  it('libère la place d’une lecture terminée, en succès comme en échec, pour le prestataire suivant', () => {
    chargeur.afficher(['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
    depot.trustScoreAppels.echouer(new HttpErrorResponse({ status: 0 }), 0);
    expect(demandes()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    repondre(1);
    expect(demandes()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
  });

  it('une relecture abandonne la lecture en cours du même prestataire (sa valeur précède le changement)', () => {
    chargeur.afficher(['p1']);
    chargeur.relire('p1');
    expect(demandes()).toEqual(['p1', 'p1']);
    repondre(0, 10);
    expect(chargeur.etatDe('p1')).toEqual(EN_CHARGEMENT);
    repondre(1, 66);
    expect(chargeur.etatDe('p1')).toEqual(etatPret(unTrustScore({ prestataireId: 'p1', score: 66 })));
  });

  it('une relecture d’un prestataire qui n’est plus affiché l’oublie seulement : il sera relu à son retour', () => {
    chargeur.afficher(['p1']);
    repondre(0, 50);
    chargeur.afficher(['p2']);
    chargeur.relire('p1');
    expect(demandes()).toEqual(['p1', 'p2']);
    chargeur.afficher(['p1', 'p2']);
    expect(demandes()).toEqual(['p1', 'p2', 'p1']);
  });

  it('oublie tout à l’actualisation, abandonne les lectures en cours, et relit au prochain affichage même identique', () => {
    chargeur.afficher(['p1', 'p2', 'p3']);
    repondre(0);
    repondre(1);
    chargeur.vider();
    expect(chargeur.etatDe('p1')).toEqual(EN_CHARGEMENT);
    expect(demandes()).toEqual(['p1', 'p2', 'p3']);
    repondre(2);
    expect(chargeur.etatDe('p3')).toEqual(EN_CHARGEMENT);
    chargeur.afficher(['p1', 'p2', 'p3']);
    expect(demandes()).toEqual(['p1', 'p2', 'p3', 'p1', 'p2', 'p3']);
  });

  it('après l’actualisation, rien n’est réputé affiché : une relecture attend le prochain affichage', () => {
    chargeur.afficher(['p1']);
    repondre(0);
    chargeur.vider();
    chargeur.relire('p1');
    expect(demandes()).toEqual(['p1']);
    chargeur.afficher(['p1']);
    expect(demandes()).toEqual(['p1', 'p1']);
  });

  it('cesse toute lecture une fois détruit', () => {
    chargeur.afficher(['p1']);
    TestBed.resetTestingModule();
    depot.trustScoreAppels.repondre(unTrustScore({ prestataireId: 'p1' }), 0);
    expect(chargeur.etatDe('p1')).toEqual(EN_CHARGEMENT);
  });
});
