import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';

/**
 * Préférence de couleur déclarée par le système d'exploitation ou le navigateur (`prefers-color-scheme`).
 *
 * Abstraction injectable : le navigateur réel ne permet pas aux tests de changer cette préférence, un substitut
 * en mémoire (`testing/preference-couleur-factice.ts`) la remplace donc dans les specs.
 */
export interface PreferenceCouleurSysteme {
  /** Vrai si le système demande actuellement un thème sombre. */
  prefereSombre(): boolean;

  /**
   * Appelle `rappel` à chaque changement de la préférence (par exemple au passage automatique jour/nuit).
   * Renvoie la fonction qui annule l'abonnement.
   */
  observer(rappel: (sombre: boolean) => void): () => void;
}

/** Requête média standard de la préférence sombre. */
export const REQUETE_PREFERENCE_SOMBRE = '(prefers-color-scheme: dark)';

/**
 * Implémentation fondée sur `window.matchMedia`. Sans `matchMedia` (environnement non navigateur), elle se
 * comporte comme un système sans préférence sombre et n'émet jamais de changement.
 */
export function creerPreferenceCouleurNavigateur(fenetre: Window | null): PreferenceCouleurSysteme {
  const requete = typeof fenetre?.matchMedia === 'function' ? fenetre.matchMedia(REQUETE_PREFERENCE_SOMBRE) : null;

  return {
    prefereSombre: () => requete?.matches ?? false,
    observer: (rappel) => {
      if (requete === null) {
        return () => undefined;
      }
      const ecouteur = (evenement: MediaQueryListEvent): void => rappel(evenement.matches);
      requete.addEventListener('change', ecouteur);
      return () => requete.removeEventListener('change', ecouteur);
    },
  };
}

/** Préférence de couleur du système, résolue par défaut depuis la fenêtre du document. */
export const PREFERENCE_COULEUR_SYSTEME = new InjectionToken<PreferenceCouleurSysteme>(
  'PREFERENCE_COULEUR_SYSTEME',
  {
    providedIn: 'root',
    factory: () => creerPreferenceCouleurNavigateur(inject(DOCUMENT).defaultView),
  },
);
