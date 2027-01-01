import { ContratCohortesInvalide, versRetentionCohortes } from './contrat-cohortes-api';

type Json = Record<string, unknown>;

const JALONS = [
  { jalon: 'J30', debutJours: 0, finJours: 30 },
  { jalon: 'J60', debutJours: 30, finJours: 60 },
  { jalon: 'J90', debutJours: 60, finJours: 90 },
];

function mesuree(jalon: string, observableLe: string, actifs: number, taux: number): Json {
  return { jalon, statut: 'MESUREE', observableLe, actifs, taux };
}

function sansMesure(jalon: string, statut: 'EN_COURS' | 'SANS_INSCRIT', observableLe: string): Json {
  return { jalon, statut, observableLe, actifs: null, taux: null };
}

/** La réponse de l'exemple du serveur (AdminAnalyticsControllerTest) : août et septembre 2026, vus le 25/12/2026. */
function corps(): Json {
  const aout = ['2026-10-01T00:00:00', '2026-10-31T00:00:00', '2026-11-30T00:00:00'];
  const septembre = ['2026-10-31T00:00:00', '2026-11-30T00:00:00', '2026-12-30T00:00:00'];
  return {
    depuis: '2026-08',
    jusqua: '2026-09',
    calculeLe: '2026-12-25T10:00:00.123456',
    valableJusqua: '2026-12-25T11:00:00.123456',
    regles: { fenetreActiviteJours: 30, jalons: JALONS },
    cohortes: [
      {
        mois: '2026-08',
        ensemble: { inscrits: 12, retention: [mesuree('J30', aout[0], 6, 50.0), mesuree('J60', aout[1], 3, 25.0), mesuree('J90', aout[2], 1, 8.3)] },
        clients: { inscrits: 10, retention: [mesuree('J30', aout[0], 4, 40.0), mesuree('J60', aout[1], 2, 20.0), mesuree('J90', aout[2], 1, 10.0)] },
        prestataires: { inscrits: 2, retention: [mesuree('J30', aout[0], 2, 100.0), mesuree('J60', aout[1], 1, 50.0), mesuree('J90', aout[2], 0, 0.0)] },
      },
      {
        mois: '2026-09',
        ensemble: { inscrits: 3, retention: [mesuree('J30', septembre[0], 1, 33.3), mesuree('J60', septembre[1], 1, 33.3), sansMesure('J90', 'EN_COURS', septembre[2])] },
        clients: { inscrits: 3, retention: [mesuree('J30', septembre[0], 1, 33.3), mesuree('J60', septembre[1], 1, 33.3), sansMesure('J90', 'EN_COURS', septembre[2])] },
        prestataires: {
          inscrits: 0,
          retention: [sansMesure('J30', 'SANS_INSCRIT', septembre[0]), sansMesure('J60', 'SANS_INSCRIT', septembre[1]), sansMesure('J90', 'EN_COURS', septembre[2])],
        },
      },
    ],
  };
}

/** Copie profonde du corps, modifiée par `modifier`. */
function corpsAvec(modifier: (c: any) => void): Json {
  const copie = JSON.parse(JSON.stringify(corps()));
  modifier(copie);
  return copie;
}

function refus(json: unknown, champ: string): void {
  expect(() => versRetentionCohortes(json)).toThrowMatching(
    (e: unknown) => e instanceof ContratCohortesInvalide && e.message.includes(`« ${champ} »`),
  );
}

describe('Contrat de GET /admin/analytics/cohorts (CohortesResponse, backend #17, ADR 0006)', () => {
  it('traduit la réponse en modèle du domaine : plage, instants, règles et cohortes', () => {
    const retention = versRetentionCohortes(corps());
    expect(retention.plage).toEqual({ depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 9 } });
    expect(retention.calculeLe).toEqual(new Date(2026, 11, 25, 10, 0, 0, 123));
    expect(retention.valableJusqua).toEqual(new Date(2026, 11, 25, 11, 0, 0, 123));
    expect(retention.regles).toEqual({ fenetreActiviteJours: 30, jalons: JALONS });
    expect(retention.cohortes.map((c) => c.mois)).toEqual([{ annee: 2026, numero: 8 }, { annee: 2026, numero: 9 }]);
  });

  it('traduit chaque mesure selon son statut : actifs et taux seulement pour une mesure', () => {
    const [aout, septembre] = versRetentionCohortes(corps()).cohortes;
    expect(aout.ensemble.inscrits).toBe(12);
    expect(aout.ensemble.retention[0]).toEqual({
      jalon: 'J30', statut: 'MESUREE', observableLe: new Date(2026, 9, 1, 0, 0, 0), actifs: 6, taux: 50,
    });
    expect(aout.prestataires.retention[2]).toEqual({
      jalon: 'J90', statut: 'MESUREE', observableLe: new Date(2026, 10, 30, 0, 0, 0), actifs: 0, taux: 0,
    });
    expect(septembre.clients.retention[2]).toEqual({ jalon: 'J90', statut: 'EN_COURS', observableLe: new Date(2026, 11, 30, 0, 0, 0) });
    expect(septembre.prestataires.retention[0]).toEqual({
      jalon: 'J30', statut: 'SANS_INSCRIT', observableLe: new Date(2026, 9, 31, 0, 0, 0),
    });
    expect('taux' in septembre.clients.retention[2]).withContext('aucun taux pour un jalon en cours').toBeFalse();
  });

  it('ignore les champs inconnus (ajoutés par une version plus récente du serveur)', () => {
    const retention = versRetentionCohortes(corpsAvec((c) => {
      c.nouveau = 1;
      c.cohortes[0].clients.autre = 'x';
      c.regles.jalons[0].libelle = 'J+30';
    }));
    expect(retention.cohortes.length).toBe(2);
    expect(retention.regles.jalons[0]).toEqual(JALONS[0]);
  });

  it('accepte des taux à toutes les étapes de l’arrondi au dixième (la moitié vers le haut)', () => {
    // 1 sur 8 = 12,5 % ; 2 sur 3 = 66,7 % ; 1 sur 12 = 8,3 %.
    const retention = versRetentionCohortes(corpsAvec((c) => {
      c.cohortes[0].clients.inscrits = 8;
      c.cohortes[0].prestataires.inscrits = 4;
      c.cohortes[0].clients.retention[0] = mesuree('J30', '2026-10-01T00:00:00', 1, 12.5);
      c.cohortes[0].prestataires.retention[0] = mesuree('J30', '2026-10-01T00:00:00', 2, 50.0);
      c.cohortes[0].clients.retention[1] = mesuree('J60', '2026-10-31T00:00:00', 2, 25.0);
      c.cohortes[0].clients.retention[2] = mesuree('J90', '2026-11-30T00:00:00', 1, 12.5);
      c.cohortes[0].prestataires.retention[1] = mesuree('J60', '2026-10-31T00:00:00', 1, 25.0);
    }));
    expect(retention.cohortes[0].clients.retention[0]).toEqual(jasmine.objectContaining({ taux: 12.5 }));
  });

  describe('refuse une réponse hors contrat, en nommant le champ fautif', () => {
    it('pas un objet', () => {
      refus(null, 'réponse');
      refus([], 'réponse');
      refus('{}', 'réponse');
    });

    it('plage : mois mal écrits ou à l’envers', () => {
      refus(corpsAvec((c) => (c.depuis = '2026-8')), 'depuis');
      refus(corpsAvec((c) => (c.jusqua = '2026-13')), 'jusqua');
      refus(corpsAvec((c) => (c.jusqua = null)), 'jusqua');
      refus(corpsAvec((c) => { c.depuis = '2026-10'; }), 'depuis');
    });

    it('instants : dates illisibles, ou validité qui ne suit pas le calcul', () => {
      refus(corpsAvec((c) => (c.calculeLe = '25/12/2026')), 'calculeLe');
      refus(corpsAvec((c) => (c.valableJusqua = 1)), 'valableJusqua');
      refus(corpsAvec((c) => (c.valableJusqua = c.calculeLe)), 'valableJusqua');
    });

    it('règles : fenêtre et jalons', () => {
      refus(corpsAvec((c) => (c.regles = null)), 'regles');
      refus(corpsAvec((c) => (c.regles.fenetreActiviteJours = 0)), 'regles.fenetreActiviteJours');
      refus(corpsAvec((c) => (c.regles.fenetreActiviteJours = 30.5)), 'regles.fenetreActiviteJours');
      refus(corpsAvec((c) => (c.regles.jalons = {})), 'regles.jalons');
      refus(corpsAvec((c) => (c.regles.jalons = [])), 'regles.jalons');
      refus(corpsAvec((c) => (c.regles.jalons[1].jalon = ' ')), 'regles.jalons[1].jalon');
      refus(corpsAvec((c) => (c.regles.jalons[1].jalon = 'J30')), 'regles.jalons[1].jalon');
      refus(corpsAvec((c) => (c.regles.jalons[0].debutJours = -1)), 'regles.jalons[0].debutJours');
      refus(corpsAvec((c) => (c.regles.jalons[0].finJours = 0)), 'regles.jalons[0].finJours');
      refus(corpsAvec((c) => (c.regles.jalons[2].finJours = 60)), 'regles.jalons[2].finJours');
      // Fenêtres valables une à une, mais jalons dans le désordre (J30, J90, J60) : c'est l'ordre qui est refusé.
      refus(corpsAvec((c) => (c.regles.jalons = [JALONS[0], JALONS[2], JALONS[1]])), 'regles.jalons[2].finJours');
    });

    it('cohortes : une par mois de la plage, dans l’ordre', () => {
      refus(corpsAvec((c) => (c.cohortes = null)), 'cohortes');
      refus(corpsAvec((c) => c.cohortes.pop()), 'cohortes');
      refus(corpsAvec((c) => c.cohortes.reverse()), 'cohortes[0].mois');
      refus(corpsAvec((c) => (c.cohortes[1].mois = '2026-10')), 'cohortes[1].mois');
      refus(corpsAvec((c) => (c.cohortes[0] = 'août')), 'cohortes[0]');
    });

    it('segments : inscrits, une mesure par jalon dans l’ordre des règles, ensemble = clients + prestataires', () => {
      refus(corpsAvec((c) => delete c.cohortes[0].clients), 'cohortes[0].clients');
      refus(corpsAvec((c) => (c.cohortes[0].clients.inscrits = -1)), 'cohortes[0].clients.inscrits');
      refus(corpsAvec((c) => (c.cohortes[0].clients.inscrits = '10')), 'cohortes[0].clients.inscrits');
      refus(corpsAvec((c) => c.cohortes[0].clients.retention.pop()), 'cohortes[0].clients.retention');
      refus(corpsAvec((c) => c.cohortes[0].clients.retention.reverse()), 'cohortes[0].clients.retention[0].jalon');
      refus(corpsAvec((c) => (c.cohortes[0].ensemble.inscrits = 13)), 'cohortes[0].ensemble.inscrits');
    });

    it('mesure : statut inconnu, date d’observation illisible', () => {
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].statut = 'PARTIELLE')), 'cohortes[0].clients.retention[0].statut');
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].observableLe = '')), 'cohortes[0].clients.retention[0].observableLe');
    });

    it('mesurée : actifs entiers, au plus les inscrits ; taux de 0 à 100 qui correspond aux effectifs', () => {
      const chemin = 'cohortes[0].clients.retention[0]';
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].actifs = null)), `${chemin}.actifs`);
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].actifs = 4.5)), `${chemin}.actifs`);
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].actifs = 11)), `${chemin}.actifs`);
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].taux = null)), `${chemin}.taux`);
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].taux = 140)), `${chemin}.taux`);
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].taux = '40.0')), `${chemin}.taux`);
      // Taux d'un autre segment, ou actifs et taux intervertis : 4 sur 10 font 40 %, pas 50 %.
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].taux = 50.0)), `${chemin}.taux`);
      refus(corpsAvec((c) => (c.cohortes[0].clients.retention[0].taux = 40.1)), `${chemin}.taux`);
    });

    it('mesurée : un taux hors de [0, 100] est refusé même quand l’arrondi le rapprocherait des effectifs', () => {
      // 2 prestataires actifs sur 2 : 100 % ; 100,04 reste dans la tolérance d'arrondi, mais sort des bornes d'un taux.
      refus(corpsAvec((c) => (c.cohortes[0].prestataires.retention[0].taux = 100.04)), 'cohortes[0].prestataires.retention[0].taux');
      // 0 actif : 0 % ; -0,04 non plus.
      refus(corpsAvec((c) => (c.cohortes[0].prestataires.retention[2].taux = -0.04)), 'cohortes[0].prestataires.retention[2].taux');
    });

    it('mesurée sans inscrit : impossible (le serveur dit SANS_INSCRIT)', () => {
      refus(corpsAvec((c) => {
        c.cohortes[1].prestataires.retention[0] = mesuree('J30', '2026-10-31T00:00:00', 0, 0);
      }), 'cohortes[1].prestataires.retention[0].statut');
    });

    it('sans inscrit avec des inscrits : impossible', () => {
      refus(corpsAvec((c) => {
        c.cohortes[0].prestataires.retention[0] = sansMesure('J30', 'SANS_INSCRIT', '2026-10-01T00:00:00');
      }), 'cohortes[0].prestataires.retention[0].statut');
    });

    it('en cours ou sans inscrit : ni actifs ni taux (jamais 0 % pour une mesure qui n’existe pas)', () => {
      const chemin = 'cohortes[1].clients.retention[2]';
      refus(corpsAvec((c) => (c.cohortes[1].clients.retention[2].taux = 0)), `${chemin}.taux`);
      refus(corpsAvec((c) => (c.cohortes[1].clients.retention[2].actifs = 0)), `${chemin}.actifs`);
      refus(corpsAvec((c) => (c.cohortes[1].prestataires.retention[0].taux = 0)), 'cohortes[1].prestataires.retention[0].taux');
    });

    it('en cours ⇔ pas encore observable à l’instant du calcul (le statut et les dates se contredisent)', () => {
      // Mesurée avant sa date d'observation.
      refus(corpsAvec((c) => {
        c.cohortes[1].clients.retention[2] = mesuree('J90', '2026-12-30T00:00:00', 1, 33.3);
      }), 'cohortes[1].clients.retention[2].statut');
      // En cours alors que la date d'observation est passée.
      refus(corpsAvec((c) => {
        c.cohortes[0].clients.retention[0] = sansMesure('J30', 'EN_COURS', '2026-10-01T00:00:00');
      }), 'cohortes[0].clients.retention[0].statut');
    });
  });
});
