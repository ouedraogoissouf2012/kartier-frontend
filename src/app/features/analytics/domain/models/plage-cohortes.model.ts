import { Mois, comparerMois, decalerMois, ecartMois, lireMois, memeMois } from './mois.model';

/**
 * Plage de mois d'inscription dont on lit les cohortes : de `depuis` à `jusqua`, bornes comprises. Mêmes bornes que le
 * serveur (`PlageCohortes`, ADR 0006), vérifiées AVANT l'envoi pour guider la saisie ; le serveur reste l'autorité (il
 * refuse en 400 `PLAGE_COHORTES_INVALIDE`, par exemple si l'horloge du poste est en avance sur la sienne).
 */
export interface PlageCohortes {
  readonly depuis: Mois;
  readonly jusqua: Mois;
}

/** Nombre maximal de mois par requête (serveur : `PlageCohortes.MOIS_MAX`). */
export const MOIS_MAX = 24;

/** Plage par défaut du serveur : les 12 derniers mois, mois en cours compris (`PlageCohortes.MOIS_PAR_DEFAUT`). */
export const MOIS_PAR_DEFAUT = 12;

/** Premier mois accepté par le serveur (`PlageCohortes.PREMIER_MOIS`). */
export const PREMIER_MOIS: Mois = { annee: 2000, numero: 1 };

export type ChampPlage = 'depuis' | 'jusqua';

/**
 * Raison d'un refus de saisie :
 * - VIDE / FORMAT : le champ ne contient pas un mois `AAAA-MM` ;
 * - APRES_MOIS_COURANT : `jusqua` suit le mois en cours (une cohorte future n'existe pas) ;
 * - ORDRE : `depuis` suit `jusqua` ;
 * - AVANT_PREMIER_MOIS : `depuis` précède janvier 2000 ;
 * - TROP_LONGUE : plus de 24 mois.
 */
export type MotifRefusPlage = 'VIDE' | 'FORMAT' | 'APRES_MOIS_COURANT' | 'ORDRE' | 'AVANT_PREMIER_MOIS' | 'TROP_LONGUE';

export interface ErreurPlage {
  readonly champ: ChampPlage;
  readonly motif: MotifRefusPlage;
}

export type ValidationPlage =
  | { readonly valide: true; readonly plage: PlageCohortes }
  | { readonly valide: false; readonly erreurs: readonly ErreurPlage[] };

/**
 * Valide une saisie (deux mois écrits `AAAA-MM`). Au plus un refus par champ : d'abord l'écriture de chaque champ, puis
 * les bornes, dans l'ordre du serveur (`jusqua` après le mois en cours ; puis `depuis` après `jusqua`, avant 2000, ou
 * plage trop longue).
 */
export function validerPlage(depuisSaisi: string, jusquaSaisi: string, moisCourant: Mois): ValidationPlage {
  const depuis = lireChamp('depuis', depuisSaisi);
  const jusqua = lireChamp('jusqua', jusquaSaisi);
  if ('motif' in depuis || 'motif' in jusqua) {
    return { valide: false, erreurs: [depuis, jusqua].filter((r): r is ErreurPlage => 'motif' in r) };
  }
  const erreurs: ErreurPlage[] = [];
  if (comparerMois(jusqua.mois, moisCourant) > 0) {
    erreurs.push({ champ: 'jusqua', motif: 'APRES_MOIS_COURANT' });
  }
  const refusDepuis = refusDeDepuis({ depuis: depuis.mois, jusqua: jusqua.mois });
  if (refusDepuis !== null) {
    erreurs.push({ champ: 'depuis', motif: refusDepuis });
  }
  return erreurs.length > 0 ? { valide: false, erreurs } : { valide: true, plage: { depuis: depuis.mois, jusqua: jusqua.mois } };
}

/** Les `nombre` derniers mois jusqu'à `moisCourant` compris, jamais avant janvier 2000. */
export function plageDesDerniersMois(nombre: number, moisCourant: Mois): PlageCohortes {
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > MOIS_MAX) {
    throw new Error(`Plage de ${nombre} mois : de 1 à ${MOIS_MAX} mois sont acceptés.`);
  }
  const depuis = decalerMois(moisCourant, -(nombre - 1));
  return { depuis: comparerMois(depuis, PREMIER_MOIS) < 0 ? PREMIER_MOIS : depuis, jusqua: moisCourant };
}

/** Nombre de mois de la plage, bornes comprises. */
export function nombreDeMois(plage: PlageCohortes): number {
  return ecartMois(plage.depuis, plage.jusqua) + 1;
}

/** Les mois de la plage, du plus ancien au plus récent. */
export function moisDeLaPlage(plage: PlageCohortes): readonly Mois[] {
  return Array.from({ length: nombreDeMois(plage) }, (_, i) => decalerMois(plage.depuis, i));
}

export function memePlage(a: PlageCohortes, b: PlageCohortes): boolean {
  return memeMois(a.depuis, b.depuis) && memeMois(a.jusqua, b.jusqua);
}

function lireChamp(champ: ChampPlage, saisie: string): { readonly mois: Mois } | ErreurPlage {
  const texte = saisie.trim();
  if (texte === '') {
    return { champ, motif: 'VIDE' };
  }
  const mois = lireMois(texte);
  return mois === null ? { champ, motif: 'FORMAT' } : { mois };
}

/** Refus portant sur `depuis`, dans l'ordre du serveur (constructeur de `PlageCohortes`) ; `null` si la plage est bonne. */
function refusDeDepuis(plage: PlageCohortes): MotifRefusPlage | null {
  if (comparerMois(plage.depuis, plage.jusqua) > 0) {
    return 'ORDRE';
  }
  if (comparerMois(plage.depuis, PREMIER_MOIS) < 0) {
    return 'AVANT_PREMIER_MOIS';
  }
  return nombreDeMois(plage) > MOIS_MAX ? 'TROP_LONGUE' : null;
}
