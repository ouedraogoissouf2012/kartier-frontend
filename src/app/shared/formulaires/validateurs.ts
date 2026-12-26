import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

function texteNettoye(controle: AbstractControl): string {
  const valeur: unknown = controle.value;
  return typeof valeur === 'string' ? valeur.trim() : '';
}

/** Refuse une saisie vide ou faite seulement d'espaces (`{ vide: true }`). */
export const nonVide: ValidatorFn = (controle) => (texteNettoye(controle) === '' ? { vide: true } : null);

/**
 * Longueur minimale du texte nettoyé (celui qui part au serveur), erreur `minlength` comme `Validators.minLength`.
 * Un champ vide est laissé à `nonVide` ou `Validators.required`.
 */
export function minLongueurNettoyee(minimum: number): ValidatorFn {
  return (controle): ValidationErrors | null => {
    const longueur = texteNettoye(controle).length;
    return longueur > 0 && longueur < minimum ? { minlength: { requiredLength: minimum, actualLength: longueur } } : null;
  };
}

/** Longueur maximale du texte nettoyé, erreur `maxlength` comme `Validators.maxLength`. */
export function maxLongueurNettoyee(maximum: number): ValidatorFn {
  return (controle): ValidationErrors | null => {
    const longueur = texteNettoye(controle).length;
    return longueur > maximum ? { maxlength: { requiredLength: maximum, actualLength: longueur } } : null;
  };
}

/**
 * Adresse https (facultative) : une image en http serait bloquée sur un site servi en https (contenu mixte), et tout
 * autre schéma (`javascript:`, `data:`) est refusé. Erreur `{ urlHttps: true }`.
 */
export const urlHttps: ValidatorFn = (controle) => {
  const valeur = texteNettoye(controle);
  if (valeur === '') {
    return null;
  }
  try {
    const url = new URL(valeur);
    return url.protocol === 'https:' && url.hostname !== '' ? null : { urlHttps: true };
  } catch {
    return { urlHttps: true };
  }
};
