import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { BehaviorSubject, distinctUntilChanged } from 'rxjs';
import { PREFERENCE_COULEUR_SYSTEME } from './preference-couleur-systeme';

/** Choix explicite de l'utilisateur, tel qu'il est mémorisé dans le stockage local. */
type ChoixTheme = 'light' | 'dark';

/**
 * Thème clair « Warm Community » / sombre « Glassmorphism » de l'application (issue #2).
 *
 * Règles :
 * - un choix explicite de l'utilisateur (bascule) est mémorisé et l'emporte toujours ;
 * - tant qu'aucun choix n'a été fait, le thème suit la préférence du système (`prefers-color-scheme`), y compris
 *   lorsqu'elle change pendant l'utilisation (passage automatique en mode nuit) ;
 * - le thème sombre est matérialisé par `data-theme="dark"` sur `<html>`, que la feuille de style consomme.
 *
 * Le stockage local peut être indisponible (navigation privée, stockage bloqué ou plein) : le thème fonctionne
 * alors pour la session, sans erreur.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private static readonly CLE_STOCKAGE = 'theme';

  private readonly document = inject(DOCUMENT);
  private readonly systeme = inject(PREFERENCE_COULEUR_SYSTEME);
  private readonly _dark$ = new BehaviorSubject<boolean>(false);
  private desabonnerSysteme: (() => void) | null = null;

  readonly isDark$ = this._dark$.pipe(distinctUntilChanged());

  constructor() {
    inject(DestroyRef).onDestroy(() => this.arreterDeSuivreLeSysteme());
  }

  /** Applique le thème au démarrage : choix mémorisé, sinon préférence du système (suivie en direct). */
  init(): void {
    const choix = this.lireChoix();
    if (choix !== null) {
      this.arreterDeSuivreLeSysteme();
      this.appliquer(choix === 'dark');
      return;
    }
    this.appliquer(this.systeme.prefereSombre());
    this.suivreLeSysteme();
  }

  /** Bascule clair ↔ sombre : c'est un choix explicite, mémorisé, qui cesse de suivre le système. */
  toggleTheme(): void {
    const sombre = !this._dark$.value;
    this.arreterDeSuivreLeSysteme();
    this.memoriser(sombre ? 'dark' : 'light');
    this.appliquer(sombre);
  }

  isDark(): boolean {
    return this._dark$.value;
  }

  private suivreLeSysteme(): void {
    if (this.desabonnerSysteme === null) {
      this.desabonnerSysteme = this.systeme.observer((sombre) => this.appliquer(sombre));
    }
  }

  private arreterDeSuivreLeSysteme(): void {
    this.desabonnerSysteme?.();
    this.desabonnerSysteme = null;
  }

  private appliquer(sombre: boolean): void {
    if (sombre) {
      this.document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      this.document.documentElement.removeAttribute('data-theme');
    }
    this._dark$.next(sombre);
  }

  private lireChoix(): ChoixTheme | null {
    try {
      const valeur = this.document.defaultView?.localStorage.getItem(ThemeService.CLE_STOCKAGE);
      return valeur === 'dark' || valeur === 'light' ? valeur : null;
    } catch {
      return null; // stockage inaccessible : comme si aucun choix n'avait été fait
    }
  }

  private memoriser(choix: ChoixTheme): void {
    try {
      this.document.defaultView?.localStorage.setItem(ThemeService.CLE_STOCKAGE, choix);
    } catch {
      // stockage plein ou bloqué : le choix vaut pour la session en cours
    }
  }
}
