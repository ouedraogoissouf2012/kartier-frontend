import { NotificationRecue, marqueeLue, nombreNonLues } from './notification-recue.model';

const notification = (id: string, lue: boolean): NotificationRecue => ({
  id,
  titre: `Titre ${id}`,
  message: `Message ${id}`,
  lue,
  recueLe: new Date(2026, 11, 26, 9, 30),
});

describe('NotificationRecue', () => {
  describe('marqueeLue', () => {
    it('rend la même notification, lue, sans toucher aux autres champs', () => {
      const nonLue = notification('n1', false);
      const lue = marqueeLue(nonLue);
      expect(lue).toEqual({ ...nonLue, lue: true });
      expect(nonLue.lue).withContext('l’original n’est pas modifié').toBeFalse();
    });

    it('rend la notification elle-même quand elle est déjà lue', () => {
      const dejaLue = notification('n1', true);
      expect(marqueeLue(dejaLue)).toBe(dejaLue);
    });
  });

  describe('nombreNonLues', () => {
    it('compte les seules notifications non lues de la liste', () => {
      expect(nombreNonLues([notification('a', false), notification('b', true), notification('c', false)])).toBe(2);
    });

    it('vaut 0 pour une liste vide ou entièrement lue', () => {
      expect(nombreNonLues([])).toBe(0);
      expect(nombreNonLues([notification('a', true)])).toBe(0);
    });
  });
});
