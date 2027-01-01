import { echelleDensite } from '../domain/models/densite.model';
import { vueHeatmap } from '../domain/models/vue-heatmap.model';
import { heatmapAbidjan, heatmapDeTest, quartierDeTest } from '../testing/donnees';
import {
  annonceVue,
  dateHeure,
  detailsZone,
  libelleClasse,
  libelleCourtPeriode,
  libellePeriode,
  messageEchec,
  nomZone,
  nombreDemandes,
  presentationSatisfaction,
  texteCouverture,
  texteFenetre,
  texteFraicheur,
  texteRegleSatisfaction,
  titreMesure,
} from './libelles-heatmap';

/** Les nombres français utilisent des espaces insécables (fines ou non) : on les ramène à une espace simple. */
const simple = (texte: string): string => texte.replace(/[  ]/g, ' ');

describe('Libellés de la heatmap — périodes et nombres', () => {
  it('nomme chaque période', () => {
    expect(libellePeriode('7j')).toBe('7 derniers jours');
    expect(libellePeriode('30j')).toBe('30 derniers jours');
    expect(libellePeriode('90j')).toBe('90 derniers jours');
    expect(libelleCourtPeriode('7j')).toBe('7 jours');
    expect(libelleCourtPeriode('90j')).toBe('90 jours');
  });

  it('accorde « demande » (zéro et un au singulier) et groupe les milliers', () => {
    expect(nombreDemandes(0)).toBe('0 demande');
    expect(nombreDemandes(1)).toBe('1 demande');
    expect(nombreDemandes(2)).toBe('2 demandes');
    expect(simple(nombreDemandes(12345))).toBe('12 345 demandes');
  });

  it('écrit une date du serveur en chiffres, à la minute', () => {
    expect(dateHeure(new Date(2026, 0, 5, 9, 7, 59))).toBe('05/01/2026 à 09:07');
  });
});

describe('Libellés de la heatmap — classes de la légende', () => {
  it('nomme chaque classe par ses bornes', () => {
    const [zero, ...classes] = echelleDensite(100).classes;
    expect(libelleClasse(zero)).toBe('Aucune demande');
    expect(classes.map(libelleClasse)).toEqual(['1 à 25', '26 à 50', '51 à 75', '76 à 100']);
  });

  it('une classe d’une seule valeur : la valeur seule', () => {
    expect(echelleDensite(2).classes.slice(1).map(libelleClasse)).toEqual(['1', '2']);
  });

  it('titre la mesure selon le filtre de catégorie', () => {
    expect(titreMesure(null)).toBe('Demandes');
    expect(titreMesure('PLOMBERIE')).toBe('Demandes (Plomberie)');
    expect(titreMesure('TOILETTAGE')).toBe('Demandes (TOILETTAGE)');
  });
});

describe('Libellés de la heatmap — satisfaction', () => {
  const regles = { noteSatisfaisante: 4, notesMinimales: 5 };

  it('taux calculé : le pourcentage au dixième, et ce sur quoi il repose', () => {
    const p = presentationSatisfaction({ statut: 'CALCULE', taux: 75, notes: 8, notesSatisfaisantes: 6 }, regles);
    expect(simple(p.valeur)).toBe('75,0 %');
    expect(p.detail).toBe('6 notes de 4 ou 5 étoiles sur 8');
    expect(p.calculee).toBeTrue();
  });

  it('les extrêmes restent lisibles', () => {
    expect(simple(presentationSatisfaction({ statut: 'CALCULE', taux: 0, notes: 5, notesSatisfaisantes: 0 }, regles).valeur)).toBe('0,0 %');
    expect(simple(presentationSatisfaction({ statut: 'CALCULE', taux: 66.7, notes: 6, notesSatisfaisantes: 4 }, regles).valeur)).toBe('66,7 %');
  });

  it('taux non calculé : dit pourquoi (seuil de notes), jamais un 0 %', () => {
    const p = presentationSatisfaction({ statut: 'NON_CALCULE', notes: 2 }, regles);
    expect(p.valeur).toBe('Non calculée');
    expect(p.detail).toBe('2 notes sur 5 requises');
    expect(p.calculee).toBeFalse();
    expect(presentationSatisfaction({ statut: 'NON_CALCULE', notes: 1 }, regles).detail).toBe('1 note sur 5 requises');
    expect(presentationSatisfaction({ statut: 'NON_CALCULE', notes: 0 }, regles).detail).toBe('Aucune note sur la période');
  });

  it('suit les règles envoyées par le serveur', () => {
    const autres = { noteSatisfaisante: 5, notesMinimales: 10 };
    expect(presentationSatisfaction({ statut: 'CALCULE', taux: 50, notes: 12, notesSatisfaisantes: 6 }, autres).detail).toBe(
      '6 notes de 5 étoiles sur 12',
    );
    expect(presentationSatisfaction({ statut: 'NON_CALCULE', notes: 3 }, autres).detail).toBe('3 notes sur 10 requises');
    expect(texteRegleSatisfaction(autres)).toBe(
      'Satisfaction : part des notes de 5 étoiles parmi les notes des clients révélées sur la période, publiée à partir de 10 notes.',
    );
    expect(texteRegleSatisfaction({ noteSatisfaisante: 3, notesMinimales: 5 })).toContain('des notes de 3 à 5 étoiles parmi');
  });
});

describe('Libellés de la heatmap — fenêtre, fraîcheur, couverture', () => {
  it('donne la fenêtre glissante, bornes comprises', () => {
    expect(texteFenetre(heatmapDeTest())).toBe('Du 26/11/2026 à 10:00 au 26/12/2026 à 10:00');
  });

  it('dit quand le calcul a été fait et jusqu’à quand le serveur le sert (même jour : l’heure seule)', () => {
    expect(texteFraicheur(heatmapDeTest())).toBe('Calculée le 26/12/2026 à 10:00 · mise à jour au plus tôt à 11:00');
  });

  it('jour différent : la date complète de la mise à jour', () => {
    const heatmap = heatmapDeTest({ calculeLe: new Date(2026, 11, 26, 23, 30), valableJusqua: new Date(2026, 11, 27, 0, 30) });
    expect(texteFraicheur(heatmap)).toBe('Calculée le 26/12/2026 à 23:30 · mise à jour au plus tôt le 27/12/2026 à 00:30');
  });

  it('couverture : les demandes hors carte sont dites, avec leur raison', () => {
    expect(texteCouverture({ demandes: 12, rattachees: 9, sansCoordonnees: 2, horsZone: 1 })).toBe(
      '12 demandes sur la période, dont 3 hors carte : 2 sans position, 1 hors des zones des quartiers.',
    );
    expect(texteCouverture({ demandes: 4, rattachees: 3, sansCoordonnees: 1, horsZone: 0 })).toBe(
      '4 demandes sur la période, dont 1 hors carte : 1 sans position.',
    );
    expect(texteCouverture({ demandes: 4, rattachees: 2, sansCoordonnees: 0, horsZone: 2 })).toBe(
      '4 demandes sur la période, dont 2 hors carte : 2 hors des zones des quartiers.',
    );
  });

  it('couverture complète ou vide', () => {
    expect(texteCouverture({ demandes: 5, rattachees: 5, sansCoordonnees: 0, horsZone: 0 })).toBe(
      '5 demandes sur la période, toutes sur la carte.',
    );
    expect(texteCouverture({ demandes: 1, rattachees: 1, sansCoordonnees: 0, horsZone: 0 })).toBe(
      '1 demande sur la période, sur la carte.',
    );
    expect(texteCouverture({ demandes: 0, rattachees: 0, sansCoordonnees: 0, horsZone: 0 })).toBe('Aucune demande sur la période.');
  });
});

describe('Libellés de la heatmap — zones de la carte', () => {
  const heatmap = heatmapAbidjan();
  const regles = heatmap.regles;

  it('nomme une zone par son quartier et ses demandes (nom accessible du repère)', () => {
    const [angre, , riviera] = vueHeatmap(heatmap, null).lignes;
    expect(nomZone(angre, null)).toBe('Angré : 7 demandes');
    expect(nomZone(riviera, null)).toBe('Riviera : 0 demande');
    expect(nomZone(vueHeatmap(heatmap, 'PLOMBERIE').lignes[0], 'PLOMBERIE')).toBe('Angré : 3 demandes (Plomberie)');
  });

  it('détaille une zone : quartier, demandes, catégorie dominante, satisfaction', () => {
    const [angre, cocody, riviera] = vueHeatmap(heatmap, null).lignes;
    expect(detailsZone(angre, null, regles).map(simple)).toEqual([
      'Angré, Abidjan',
      '7 demandes',
      'Catégorie dominante : Cuisine',
      'Satisfaction : 75,0 % (6 notes de 4 ou 5 étoiles sur 8)',
    ]);
    expect(detailsZone(cocody, null, regles)).toEqual([
      'Cocody, Abidjan',
      '2 demandes',
      'Catégorie dominante : Plomberie',
      'Satisfaction : non calculée (2 notes sur 5 requises)',
    ]);
    expect(detailsZone(riviera, null, regles)).toEqual([
      'Riviera, Abidjan',
      '0 demande',
      'Satisfaction : non calculée (aucune note sur la période)',
    ]);
  });

  it('avec un filtre : les demandes de la catégorie, puis le total du quartier', () => {
    const angre = vueHeatmap(heatmap, 'MENAGE').lignes.find((l) => l.quartier.nom === 'Angré')!;
    expect(detailsZone(angre, 'MENAGE', regles).slice(0, 3)).toEqual([
      'Angré, Abidjan',
      '1 demande (Ménage) sur 7 au total',
      'Catégorie dominante : Cuisine',
    ]);
  });

  it('un quartier sans ville : le nom seul', () => {
    const vue = vueHeatmap(heatmapDeTest({ quartiers: [quartierDeTest({ nom: 'Plateau', ville: ' ' })] }), null);
    expect(detailsZone(vue.lignes[0], null, regles)[0]).toBe('Plateau');
  });
});

describe('Libellés de la heatmap — annonces et échecs', () => {
  it('annonce la vue affichée (zone d’annonce polie)', () => {
    const heatmap = heatmapAbidjan();
    expect(annonceVue(heatmap, vueHeatmap(heatmap, null), null)).toBe(
      'Carte des 30 derniers jours : 9 demandes dans 2 quartiers sur 3.',
    );
    expect(annonceVue(heatmap, vueHeatmap(heatmap, 'MENAGE'), 'MENAGE')).toBe(
      'Carte des 30 derniers jours, Ménage : 1 demande dans 1 quartier sur 3.',
    );
    expect(annonceVue(heatmap, vueHeatmap(heatmap, 'JARDINAGE'), 'JARDINAGE')).toBe(
      'Carte des 30 derniers jours, Jardinage : aucune demande sur la carte (3 quartiers).',
    );
  });

  it('ne répète pas l’en-tête quand le motif du serveur n’ajoute rien (403 générique « Accès refusé », mesuré sur le jar)', () => {
    const generique = 'Accès refusé : la carte des demandes est réservée aux administrateurs actifs.';
    expect(messageEchec({ type: 'ACCES_REFUSE', motif: 'Accès refusé' })).toBe(generique);
    expect(messageEchec({ type: 'ACCES_REFUSE', motif: ' accès refusé. ' })).toBe(generique);
    expect(messageEchec({ type: 'ACCES_REFUSE', motif: 'Accès refusé : compte désactivé' })).toBe('Accès refusé : compte désactivé');
    expect(messageEchec({ type: 'REFUSEE', motif: 'Demande refusée' })).toBe('Le serveur a refusé la demande.');
  });

  it('explique chaque échec, sans jamais montrer un message d’erreur interne', () => {
    expect(messageEchec({ type: 'HORS_LIGNE' })).toBe('Serveur injoignable. Vérifiez votre connexion puis réessayez.');
    expect(messageEchec({ type: 'ACCES_REFUSE', motif: null })).toBe(
      'Accès refusé : la carte des demandes est réservée aux administrateurs actifs.',
    );
    expect(messageEchec({ type: 'ACCES_REFUSE', motif: 'Compte désactivé' })).toBe('Accès refusé : compte désactivé');
    expect(messageEchec({ type: 'ACCES_REFUSE', motif: 'Réservé aux administrateurs' })).toBe('Accès refusé : réservé aux administrateurs');
    expect(messageEchec({ type: 'REFUSEE', motif: 'Période invalide' })).toBe('Demande refusée : période invalide');
    expect(messageEchec({ type: 'REFUSEE', motif: null })).toBe('Le serveur a refusé la demande.');
    expect(messageEchec({ type: 'INDISPONIBLE' })).toBe('Le serveur n’a pas pu calculer la carte. Réessayez dans un instant.');
    expect(messageEchec({ type: 'REPONSE_ILLISIBLE' })).toBe(
      'Réponse inattendue du serveur : la carte ne peut pas être affichée.',
    );
  });
});
