import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subject, catchError, map, of, switchMap } from 'rxjs';
import { EchecHeatmap, estEchecHeatmap } from '../domain/models/echec-heatmap.model';
import { Heatmap, PERIODE_PAR_DEFAUT, PeriodeHeatmap } from '../domain/models/heatmap.model';
import { VueHeatmap, choixCategories, vueHeatmap } from '../domain/models/vue-heatmap.model';
import { HEATMAP_REPOSITORY } from '../domain/repositories/analytics.repositories';
import { annonceVue, libellePeriode } from './libelles-heatmap';

/** Période dont la lecture a échoué, et pourquoi. */
export interface EchecDePeriode {
  readonly periode: PeriodeHeatmap;
  readonly echec: EchecHeatmap;
}

type Resultat = { readonly periode: PeriodeHeatmap } & (
  | { readonly heatmap: Heatmap; readonly echec: null }
  | { readonly heatmap: null; readonly echec: EchecHeatmap }
);

/**
 * État de la carte des demandes (fourni par la page, arrêté avec elle) : période et catégorie choisies, heatmap
 * affichée, chargement et échec.
 *
 * - Une seule lecture compte : choisir une autre période abandonne la précédente (une réponse tardive ne remplace
 *   jamais la dernière choisie).
 * - Pendant un chargement, la carte affichée reste (avec sa propre période dans ses textes) : pas de saut de mise en
 *   page. Après un échec, elle reste aussi, le filtre revient sur sa période, et l'échec retient la période à relire.
 * - Le filtre de catégorie ne fait aucune requête : la répartition par catégorie est déjà dans la heatmap.
 */
@Injectable()
export class SuiviHeatmap {
  private readonly depot = inject(HEATMAP_REPOSITORY);
  /** Période à lire, ou `null` pour abandonner la lecture en cours. */
  private readonly lectures = new Subject<PeriodeHeatmap | null>();

  /** Période choisie dans le filtre : celle de la carte affichée, ou celle en cours de chargement. */
  readonly periode = signal<PeriodeHeatmap>(PERIODE_PAR_DEFAUT);
  /** Catégorie filtrée ; `null` : toutes. */
  readonly categorie = signal<string | null>(null);
  /** Dernière heatmap reçue (celle qui est affichée). */
  readonly heatmap = signal<Heatmap | null>(null);
  /** Période en cours de lecture ; `null` sinon. */
  readonly enCours = signal<PeriodeHeatmap | null>(null);
  readonly echec = signal<EchecDePeriode | null>(null);

  readonly vue = computed<VueHeatmap | null>(() => {
    const heatmap = this.heatmap();
    return heatmap === null ? null : vueHeatmap(heatmap, this.categorie());
  });
  readonly choix = computed(() => {
    const heatmap = this.heatmap();
    return heatmap === null ? [] : choixCategories(heatmap);
  });
  /** Texte de la zone d'annonce polie (l'échec a son propre message, en alerte). */
  readonly annonce = computed(() => {
    const enCours = this.enCours();
    if (enCours !== null) {
      return `Chargement de la carte des ${libellePeriode(enCours)}…`;
    }
    const heatmap = this.heatmap();
    const vue = this.vue();
    return heatmap === null || vue === null ? '' : annonceVue(heatmap, vue, this.categorie());
  });

  constructor() {
    this.lectures
      .pipe(
        switchMap((periode) => (periode === null ? EMPTY : this.lire(periode))),
        takeUntilDestroyed(),
      )
      .subscribe((resultat) => this.recevoir(resultat));
  }

  /** Premier chargement, sur la période choisie (30 jours par défaut). */
  charger(): void {
    this.demander(this.periode());
  }

  choisirPeriode(periode: PeriodeHeatmap): void {
    if (periode === this.enCours()) {
      return;
    }
    if (periode === this.heatmap()?.periode) {
      // La carte de cette période est déjà affichée : abandonner la lecture en cours suffit.
      this.lectures.next(null);
      this.enCours.set(null);
      this.echec.set(null);
      this.periode.set(periode);
      return;
    }
    this.demander(periode);
  }

  choisirCategorie(categorie: string | null): void {
    this.categorie.set(categorie);
  }

  /** Relit la période en échec. */
  reessayer(): void {
    this.demander(this.echec()?.periode ?? this.periode());
  }

  /** Relit la période affichée (le serveur sert son cache jusqu'à `valableJusqua`, puis recalcule). */
  actualiser(): void {
    this.demander(this.heatmap()?.periode ?? this.periode());
  }

  private demander(periode: PeriodeHeatmap): void {
    this.periode.set(periode);
    this.enCours.set(periode);
    this.echec.set(null);
    this.lectures.next(periode);
  }

  private lire(periode: PeriodeHeatmap): Observable<Resultat> {
    return this.depot.heatmap(periode).pipe(
      map((heatmap): Resultat => ({ periode, heatmap, echec: null })),
      catchError((erreur: unknown) =>
        of<Resultat>({ periode, heatmap: null, echec: estEchecHeatmap(erreur) ? erreur : { type: 'INDISPONIBLE' } }),
      ),
    );
  }

  private recevoir(resultat: Resultat): void {
    this.enCours.set(null);
    if (resultat.heatmap !== null) {
      this.heatmap.set(resultat.heatmap);
      this.periode.set(resultat.heatmap.periode);
      return;
    }
    this.echec.set({ periode: resultat.periode, echec: resultat.echec });
    this.periode.set(this.heatmap()?.periode ?? resultat.periode);
  }
}
