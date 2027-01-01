import { NotificationRecue } from '../domain/models/notification-recue.model';
import { uneNotification } from '../testing/donnees';
import { GroupeNotifications, regrouperParJour } from './regroupement-notifications';

/** Samedi 26 décembre 2026, 10 h : le lundi de cette semaine est le 21. */
const SAMEDI = new Date(2026, 11, 26, 10, 0);

const recue = (id: string, ...date: [number, number, number, number, number]): NotificationRecue =>
  uneNotification({ id, recueLe: new Date(...date) });

/** Forme lisible des rubriques : libellé et, pour chaque notification, identifiant et horodatage. */
const resume = (groupes: readonly GroupeNotifications[]): [string, string[]][] =>
  groupes.map((g) => [g.libelle, g.elements.map((e) => `${e.notification.id} ${e.horodatage}`)]);

describe('regrouperParJour', () => {
  it('range par jour civil : Aujourd’hui, Hier, Cette semaine (depuis le lundi), puis un groupe par mois', () => {
    const groupes = regrouperParJour(
      [
        recue('auj', 2026, 11, 26, 8, 5),
        recue('hier', 2026, 11, 25, 23, 59),
        recue('jeudi', 2026, 11, 24, 14, 5),
        recue('lundi', 2026, 11, 21, 0, 0),
        recue('dimanche', 2026, 11, 20, 18, 30),
        recue('premier', 2026, 11, 1, 9, 0),
        recue('novembre', 2026, 10, 30, 7, 15),
        recue('an-passe', 2025, 11, 31, 22, 0),
      ],
      SAMEDI,
    );
    expect(resume(groupes)).toEqual([
      ['Aujourd’hui', ['auj 08:05']],
      ['Hier', ['hier 23:59']],
      ['Cette semaine', ['jeudi Jeudi, 14:05', 'lundi Lundi, 00:00']],
      ['Décembre', ['dimanche 20 décembre, 18:30', 'premier 1er décembre, 09:00']],
      ['Novembre', ['novembre 30 novembre, 07:15']],
      ['Décembre 2025', ['an-passe 31 décembre, 22:00']],
    ]);
  });

  it('trie de la plus récente à la plus ancienne sans se fier à l’ordre reçu, et garde l’ordre reçu à instant égal', () => {
    const groupes = regrouperParJour(
      [
        recue('ancienne', 2026, 11, 26, 7, 0),
        recue('egale-1', 2026, 11, 26, 9, 0),
        recue('recente', 2026, 11, 26, 9, 45),
        recue('egale-2', 2026, 11, 26, 9, 0),
      ],
      SAMEDI,
    );
    expect(groupes.length).toBe(1);
    expect(groupes[0].elements.map((e) => e.notification.id)).toEqual(['recente', 'egale-1', 'egale-2', 'ancienne']);
  });

  it('range une date à venir (horloge du serveur en avance) dans « Aujourd’hui »', () => {
    const groupes = regrouperParJour([recue('demain', 2026, 11, 27, 6, 0), recue('auj', 2026, 11, 26, 9, 0)], SAMEDI);
    expect(resume(groupes)).toEqual([['Aujourd’hui', ['demain 06:00', 'auj 09:00']]]);
  });

  it('compare des jours civils, pas des durées de 24 h : 23 h 59 la veille reste « Hier » à 0 h 01', () => {
    const minuitPasse = new Date(2026, 11, 26, 0, 1);
    const groupes = regrouperParJour([recue('veille', 2026, 11, 25, 23, 59), recue('avant-veille', 2026, 11, 24, 0, 2)], minuitPasse);
    expect(resume(groupes)).toEqual([
      ['Hier', ['veille 23:59']],
      ['Cette semaine', ['avant-veille Jeudi, 00:02']],
    ]);
  });

  it('un lundi, il n’y a pas de « Cette semaine » : l’avant-veille (samedi) va dans son mois', () => {
    const lundi = new Date(2026, 11, 28, 10, 0);
    const groupes = regrouperParJour(
      [recue('dimanche', 2026, 11, 27, 12, 0), recue('samedi', 2026, 11, 26, 12, 0)],
      lundi,
    );
    expect(resume(groupes)).toEqual([
      ['Hier', ['dimanche 12:00']],
      ['Décembre', ['samedi 26 décembre, 12:00']],
    ]);
  });

  it('un dimanche, « Cette semaine » remonte jusqu’au lundi (6 jours plus tôt), pas au-delà', () => {
    const dimanche = new Date(2026, 11, 27, 10, 0);
    const groupes = regrouperParJour(
      [recue('lundi', 2026, 11, 21, 8, 0), recue('dimanche-avant', 2026, 11, 20, 8, 0)],
      dimanche,
    );
    expect(resume(groupes)).toEqual([
      ['Cette semaine', ['lundi Lundi, 08:00']],
      ['Décembre', ['dimanche-avant 20 décembre, 08:00']],
    ]);
  });

  it('« Cette semaine » peut chevaucher deux mois et deux années', () => {
    const vendredi = new Date(2027, 0, 1, 10, 0);
    const groupes = regrouperParJour(
      [recue('mardi', 2026, 11, 29, 8, 0), recue('vendredi-avant', 2026, 11, 25, 8, 0)],
      vendredi,
    );
    expect(resume(groupes)).toEqual([
      ['Cette semaine', ['mardi Mardi, 08:00']],
      ['Décembre 2026', ['vendredi-avant 25 décembre, 08:00']],
    ]);
  });

  it('nomme les jours et les douze mois en français, avec la majuscule en tête de rubrique', () => {
    // Samedi et dimanche ne sont jamais « Cette semaine » : la veille d'un dimanche est « Hier », un dimanche est le
    // dernier jour de la semaine (aujourd'hui).
    const dimanche = new Date(2026, 11, 27, 23, 0);
    const semaine = regrouperParJour(
      [21, 22, 23, 24, 25].map((jour) => recue(`j${jour}`, 2026, 11, jour, 12, 0)),
      dimanche,
    );
    expect(semaine[0].elements.map((e) => e.horodatage.split(',')[0])).toEqual(['Vendredi', 'Jeudi', 'Mercredi', 'Mardi', 'Lundi']);

    const mois = regrouperParJour(
      Array.from({ length: 12 }, (_, m) => recue(`m${m}`, 2025, m, 15, 12, 0)),
      SAMEDI,
    );
    expect(mois.map((g) => g.libelle)).toEqual([
      'Décembre 2025', 'Novembre 2025', 'Octobre 2025', 'Septembre 2025', 'Août 2025', 'Juillet 2025',
      'Juin 2025', 'Mai 2025', 'Avril 2025', 'Mars 2025', 'Février 2025', 'Janvier 2025',
    ]);
    expect(mois[4].elements[0].horodatage).toBe('15 août, 12:00');
  });

  it('écrit les heures et les minutes sur deux chiffres', () => {
    const [groupe] = regrouperParJour([recue('tot', 2026, 11, 26, 0, 7)], SAMEDI);
    expect(groupe.elements[0].horodatage).toBe('00:07');
  });

  it('donne à chaque notification une date lisible par la machine (attribut datetime, heure locale)', () => {
    const [groupe] = regrouperParJour([recue('n', 2026, 0, 5, 7, 3)], SAMEDI);
    expect(groupe.elements[0].datetime).toBe('2026-01-05T07:03');
  });

  it('rend une liste vide pour une boîte vide', () => {
    expect(regrouperParJour([], SAMEDI)).toEqual([]);
  });

  it('ne modifie pas la liste reçue', () => {
    const liste = [recue('a', 2026, 11, 20, 8, 0), recue('b', 2026, 11, 26, 8, 0)];
    regrouperParJour(liste, SAMEDI);
    expect(liste.map((n) => n.id)).toEqual(['a', 'b']);
  });
});
