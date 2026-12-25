import { PreferenceCouleurSysteme } from '../preference-couleur-systeme';

/**
 * Substitut en mémoire de la préférence de couleur du système, pilotable depuis les specs.
 */
export class PreferenceCouleurFactice implements PreferenceCouleurSysteme {
  private sombre: boolean;
  private readonly abonnes = new Set<(sombre: boolean) => void>();

  constructor(sombreInitial = false) {
    this.sombre = sombreInitial;
  }

  /** Nombre d'abonnements actifs : permet de vérifier qu'aucun écouteur ne fuit. */
  get nombreAbonnes(): number {
    return this.abonnes.size;
  }

  prefereSombre(): boolean {
    return this.sombre;
  }

  observer(rappel: (sombre: boolean) => void): () => void {
    // Un même rappel abonné deux fois compterait double : on enveloppe chaque abonnement.
    const abonnement = (valeur: boolean): void => rappel(valeur);
    this.abonnes.add(abonnement);
    return () => this.abonnes.delete(abonnement);
  }

  /** Simule un changement de préférence du système (ex. passage automatique en mode nuit). */
  changer(sombre: boolean): void {
    this.sombre = sombre;
    this.abonnes.forEach((abonne) => abonne(sombre));
  }
}
