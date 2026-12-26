import { CLASSES_RETENTION } from '../domain/models/classe-retention.model';
import { vueCohortes } from '../domain/models/vue-cohortes.model';
import { FENETRES_JALONS, retentionAoutSeptembre, retentionDeTest } from '../testing/donnees-cohortes';
import {
  annonceChargement,
  annonceVue,
  libelleClasse,
  libelleJalon,
  libellePlage,
  libelleSegment,
  messageEchec,
  messageErreurPlage,
  nombreInscrits,
  texteCellule as texteDeCellule,
  texteRegle,
  texteResume,
  texteVide,
  titreMatrice,
} from './libelles-cohortes';

const n = (texte: string): string => texte.replace(/\s/g, ' ');
const AOUT_SEPTEMBRE = { depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 9 } };

describe('Libellés des cohortes (une seule source pour la page, la matrice, la légende et les annonces)', () => {
  it('segments : libellés des boutons du filtre', () => {
    expect(libelleSegment('ensemble')).toBe('Tous');
    expect(libelleSegment('clients')).toBe('Clients');
    expect(libelleSegment('prestataires')).toBe('Prestataires');
  });

  it('jalon : « J+N », N étant la fin de sa fenêtre', () => {
    expect(FENETRES_JALONS.map(libelleJalon)).toEqual(['J+30', 'J+60', 'J+90']);
  });

  it('inscrits : zéro et un au singulier', () => {
    expect(nombreInscrits(0)).toBe('0 inscrit');
    expect(nombreInscrits(1)).toBe('1 inscrit');
    expect(nombreInscrits(12)).toBe('12 inscrits');
    expect(n(nombreInscrits(1234))).toBe('1 234 inscrits');
  });

  it('plage : « de … à … » avec élision, « en … » pour un seul mois', () => {
    expect(libellePlage(AOUT_SEPTEMBRE)).toBe('d’août 2026 à septembre 2026');
    expect(libellePlage({ depuis: { annee: 2026, numero: 1 }, jusqua: { annee: 2026, numero: 12 } })).toBe('de janvier 2026 à décembre 2026');
    expect(libellePlage({ depuis: { annee: 2026, numero: 4 }, jusqua: { annee: 2026, numero: 4 } })).toBe('en avril 2026');
  });

  it('titre de la matrice : le segment, l’axe et la plage', () => {
    expect(titreMatrice('ensemble', AOUT_SEPTEMBRE)).toBe('Rétention de tous les inscrits par mois d’inscription, d’août 2026 à septembre 2026');
    expect(titreMatrice('clients', AOUT_SEPTEMBRE)).toBe('Rétention des clients par mois d’inscription, d’août 2026 à septembre 2026');
    expect(titreMatrice('prestataires', AOUT_SEPTEMBRE)).toBe('Rétention des prestataires par mois d’inscription, d’août 2026 à septembre 2026');
  });

  describe('texteCellule (la valeur est toujours écrite : la couleur ne porte jamais l’information seule)', () => {
    const [aout, septembre] = vueCohortes(retentionAoutSeptembre(), 'clients').lignes;
    /** Le texte d'une cellule, espaces insécables comprises comme des espaces. */
    const texteCellule = (cellule: Parameters<typeof texteDeCellule>[0]) => {
      const { valeur, detail } = texteDeCellule(cellule);
      return { valeur: n(valeur), detail: detail === null ? null : n(detail) };
    };

    it('le taux et son unité ne se séparent jamais (espace fine insécable)', () => {
      expect(texteDeCellule(aout.cellules[0]).valeur).toBe(`40,0${String.fromCharCode(0x202f)}%`);
      expect(libelleClasse(CLASSES_RETENTION[0])).toBe(`Moins de 20${String.fromCharCode(0x202f)}%`);
    });

    it('mesurée : le taux, puis les actifs sur les inscrits', () => {
      expect(texteCellule(aout.cellules[0])).toEqual({ valeur: '40,0 %', detail: '4 actifs sur 10' });
      expect(texteCellule(aout.cellules[2])).toEqual({ valeur: '10,0 %', detail: '1 actif sur 10' });
    });

    it('mesurée à zéro : 0,0 % et « 0 actif », qui n’est ni « en cours » ni « aucun inscrit »', () => {
      const prestataires = vueCohortes(retentionAoutSeptembre(), 'prestataires').lignes[0];
      expect(texteCellule(prestataires.cellules[2])).toEqual({ valeur: '0,0 %', detail: '0 actif sur 2' });
    });

    it('en cours : jamais un taux, la date à partir de laquelle il sera mesurable', () => {
      expect(texteCellule(septembre.cellules[2])).toEqual({ valeur: 'En cours', detail: 'dès le 30/12/2026' });
    });

    it('sans inscrit : le dit, sans taux', () => {
      const prestataires = vueCohortes(retentionAoutSeptembre(), 'prestataires').lignes[1];
      expect(texteCellule(prestataires.cellules[0])).toEqual({ valeur: 'Aucun inscrit', detail: null });
    });
  });

  it('classes de la légende : bornes au dixième près (les taux du serveur sont au dixième)', () => {
    expect(CLASSES_RETENTION.map((c) => n(libelleClasse(c)))).toEqual(['Moins de 20 %', '20 à 39,9 %', '40 à 59,9 %', '60 à 79,9 %', '80 % et plus']);
  });

  it('règle d’activité, d’après les règles envoyées par le serveur', () => {
    expect(texteRegle(retentionAoutSeptembre().regles)).toBe(
      'Actif à J+30, J+60 ou J+90 : au moins une action dans les 30 jours qui précèdent ce jalon (demande, message, devis, ' +
        'note, offre de service, pièce d’identité, litige, paiement). Les connexions ne sont pas comptées. Un jalon est ' +
        'mesuré une fois atteint par tous les inscrits du mois ; avant, il est « en cours ».',
    );
    expect(texteRegle({ fenetreActiviteJours: 7, jalons: [FENETRES_JALONS[0]] })).toContain('Actif à J+30 : au moins une action dans les 7 jours');
    expect(texteRegle({ fenetreActiviteJours: 1, jalons: [FENETRES_JALONS[0]] })).toContain('dans le jour qui précède ce jalon');
  });

  it('résumé : inscrits de la plage, par type d’utilisateur', () => {
    expect(texteResume({ ensemble: 15, clients: 13, prestataires: 2 }, AOUT_SEPTEMBRE)).toBe(
      '15 inscrits d’août 2026 à septembre 2026 : 13 clients et 2 prestataires.',
    );
    expect(texteResume({ ensemble: 1, clients: 1, prestataires: 0 }, AOUT_SEPTEMBRE)).toBe(
      '1 inscrit d’août 2026 à septembre 2026 : 1 client et 0 prestataire.',
    );
  });

  it('segment vide sur la plage : le dit selon le segment', () => {
    const vide = retentionDeTest();
    expect(texteVide(vueCohortes(vide, 'ensemble'))).toBe('Aucune inscription d’août 2026 à septembre 2026.');
    expect(texteVide(vueCohortes(vide, 'clients'))).toBe('Aucun client inscrit d’août 2026 à septembre 2026.');
    expect(texteVide(vueCohortes(vide, 'prestataires'))).toBe('Aucun prestataire inscrit d’août 2026 à septembre 2026.');
  });

  it('annonces (zone polie) : chargement, puis vue affichée', () => {
    expect(annonceChargement(null)).toBe('Chargement des cohortes…');
    expect(annonceChargement(AOUT_SEPTEMBRE)).toBe('Chargement des cohortes d’août 2026 à septembre 2026…');
    expect(annonceVue(vueCohortes(retentionAoutSeptembre(), 'clients'))).toBe(
      'Rétention des clients d’août 2026 à septembre 2026 : 13 inscrits.',
    );
    expect(annonceVue(vueCohortes(retentionDeTest(), 'ensemble'))).toBe(
      'Rétention de tous les inscrits d’août 2026 à septembre 2026 : aucun inscrit.',
    );
  });

  describe('messageEchec (le motif d’un refus du serveur, jamais le message d’une erreur interne)', () => {
    it('hors ligne', () => {
      expect(messageEchec({ type: 'HORS_LIGNE' })).toBe('Serveur injoignable. Vérifiez votre connexion puis réessayez.');
    });

    it('accès refusé : le motif du serveur sans répéter l’en-tête, sinon la règle', () => {
      expect(messageEchec({ type: 'ACCES_REFUSE', motif: 'Réservé aux administrateurs' })).toBe('Accès refusé : réservé aux administrateurs');
      expect(messageEchec({ type: 'ACCES_REFUSE', motif: 'Accès refusé' })).toBe(
        'Accès refusé : les cohortes sont réservées aux administrateurs actifs.',
      );
      expect(messageEchec({ type: 'ACCES_REFUSE', motif: null })).toBe('Accès refusé : les cohortes sont réservées aux administrateurs actifs.');
    });

    it('plage refusée par le serveur (l’autorité) : son motif', () => {
      expect(messageEchec({ type: 'PLAGE_REFUSEE', motif: '« jusqua » ne peut pas dépasser le mois en cours' })).toBe(
        'Période refusée par le serveur : « jusqua » ne peut pas dépasser le mois en cours',
      );
      expect(messageEchec({ type: 'PLAGE_REFUSEE', motif: null })).toBe('Période refusée par le serveur.');
    });

    it('autre refus', () => {
      expect(messageEchec({ type: 'REFUSEE', motif: 'Paramètre invalide' })).toBe('Demande refusée : paramètre invalide');
      expect(messageEchec({ type: 'REFUSEE', motif: null })).toBe('Le serveur a refusé la demande.');
    });

    it('indisponible : la référence pour le support, s’il en donne une', () => {
      expect(messageEchec({ type: 'INDISPONIBLE', reference: '3f2a-91' })).toBe(
        'Le serveur n’a pas pu calculer les cohortes. Réessayez dans un instant. Référence pour le support : 3f2a-91.',
      );
      expect(messageEchec({ type: 'INDISPONIBLE', reference: null })).toBe('Le serveur n’a pas pu calculer les cohortes. Réessayez dans un instant.');
    });

    it('réponse illisible', () => {
      expect(messageEchec({ type: 'REPONSE_ILLISIBLE' })).toBe('Réponse inattendue du serveur : les cohortes ne peuvent pas être affichées.');
    });
  });

  it('erreurs de saisie de la période, une par motif', () => {
    const decembre = { annee: 2026, numero: 12 };
    expect(messageErreurPlage('VIDE', decembre)).toBe('Indiquez un mois.');
    expect(messageErreurPlage('FORMAT', decembre)).toBe('Mois attendu au format AAAA-MM, par exemple 2026-01.');
    expect(messageErreurPlage('APRES_MOIS_COURANT', decembre)).toBe('Au plus le mois en cours (décembre 2026).');
    expect(messageErreurPlage('ORDRE', decembre)).toBe('Le premier mois doit précéder le dernier.');
    expect(messageErreurPlage('AVANT_PREMIER_MOIS', decembre)).toBe('Aucune cohorte avant janvier 2000.');
    expect(messageErreurPlage('TROP_LONGUE', decembre)).toBe('Au plus 24 mois à la fois.');
  });
});
