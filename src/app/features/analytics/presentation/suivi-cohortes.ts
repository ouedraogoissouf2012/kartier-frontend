import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subject, catchError, map, of, switchMap } from 'rxjs';
import { RetentionCohortes, SEGMENT_PAR_DEFAUT, SegmentCohortes, inscritsParSegment } from '../domain/models/cohortes.model';
import { EchecCohortes, estEchecCohortes } from '../domain/models/echec-cohortes.model';
import { PlageCohortes, memePlage } from '../domain/models/plage-cohortes.model';
import { VueCohortes, vueCohortes } from '../domain/models/vue-cohortes.model';
import { COHORTES_REPOSITORY } from '../domain/repositories/analytics.repositories';
import { annonceChargement, annonceVue } from './libelles-cohortes';

/** Une lecture : une plage explicite, ou `null` pour la plage par défaut du serveur (son horloge décide du mois en cours). */
export interface LectureCohortes {
  readonly plage: PlageCohortes | null;
}

/** Lecture qui a échoué, et pourquoi. */
export interface EchecDeLecture extends LectureCohortes {
  readonly echec: EchecCohortes;
}

type Resultat = { readonly lecture: LectureCohortes } & (
  | { readonly retention: RetentionCohortes; readonly echec: null }
  | { readonly retention: null; readonly echec: EchecCohortes }
);

/**
 * État de la page des cohortes (fourni par la page, arrêté avec elle) : segment choisi, cohortes affichées, lecture en
 * cours et échec.
 *
 * - Une seule lecture compte : choisir une autre plage abandonne la précédente (une réponse tardive ne remplace jamais
 *   la dernière choisie) ; revenir à la plage affichée abandonne la lecture en cours.
 * - Pendant une lecture, les cohortes affichées restent (leur titre nomme leur propre plage) : pas de saut de mise en page.
 *   Après un échec, elles restent aussi, et l'échec retient la lecture à refaire.
 * - Le filtre par type d'utilisateur ne fait aucune requête : chaque cohorte porte ses trois segments.
 */
@Injectable()
export class SuiviCohortes {
  private readonly depot = inject(COHORTES_REPOSITORY);
  /** Lecture à faire, ou `null` pour abandonner la lecture en cours. */
  private readonly lectures = new Subject<LectureCohortes | null>();

  readonly segment = signal<SegmentCohortes>(SEGMENT_PAR_DEFAUT);
  /** Dernières cohortes reçues (celles qui sont affichées). */
  readonly retention = signal<RetentionCohortes | null>(null);
  /** Lecture en cours ; `null` sinon. */
  readonly enCours = signal<LectureCohortes | null>(null);
  readonly echec = signal<EchecDeLecture | null>(null);

  readonly vue = computed<VueCohortes | null>(() => {
    const retention = this.retention();
    return retention === null ? null : vueCohortes(retention, this.segment());
  });
  /** Inscrits de la plage affichée, par segment (nombres du filtre et du résumé). */
  readonly inscrits = computed(() => {
    const retention = this.retention();
    return retention === null ? null : inscritsParSegment(retention);
  });
  /** Texte de la zone d'annonce polie (l'échec a son propre message, en alerte). */
  readonly annonce = computed(() => {
    const enCours = this.enCours();
    if (enCours !== null) {
      return annonceChargement(enCours.plage);
    }
    const vue = this.vue();
    return vue === null ? '' : annonceVue(vue);
  });

  constructor() {
    this.lectures
      .pipe(
        switchMap((lecture) => (lecture === null ? EMPTY : this.lire(lecture))),
        takeUntilDestroyed(),
      )
      .subscribe((resultat) => this.recevoir(resultat));
  }

  /** Premier chargement : la plage par défaut du serveur (les 12 mois qui finissent au mois en cours). */
  charger(): void {
    this.demander({ plage: null });
  }

  choisirPlage(plage: PlageCohortes): void {
    const enCours = this.enCours()?.plage;
    if (enCours !== undefined && enCours !== null && memePlage(enCours, plage)) {
      return;
    }
    const affichee = this.retention()?.plage;
    if (affichee !== undefined && memePlage(affichee, plage)) {
      // Les cohortes de cette plage sont déjà affichées : abandonner la lecture en cours suffit.
      this.lectures.next(null);
      this.enCours.set(null);
      this.echec.set(null);
      return;
    }
    this.demander({ plage });
  }

  choisirSegment(segment: SegmentCohortes): void {
    this.segment.set(segment);
  }

  /** Refait la lecture en échec. */
  reessayer(): void {
    const echec = this.echec();
    this.demander(echec === null ? { plage: this.retention()?.plage ?? null } : { plage: echec.plage });
  }

  /** Relit la plage affichée (le serveur sert son cache jusqu'à `valableJusqua`, puis recalcule). */
  actualiser(): void {
    this.demander({ plage: this.retention()?.plage ?? null });
  }

  private demander(lecture: LectureCohortes): void {
    this.enCours.set(lecture);
    this.echec.set(null);
    this.lectures.next(lecture);
  }

  private lire(lecture: LectureCohortes): Observable<Resultat> {
    return this.depot.cohortes(lecture.plage).pipe(
      map((retention): Resultat => ({ lecture, retention, echec: null })),
      catchError((erreur: unknown) =>
        of<Resultat>({
          lecture,
          retention: null,
          echec: estEchecCohortes(erreur) ? erreur : { type: 'INDISPONIBLE', reference: null },
        }),
      ),
    );
  }

  private recevoir(resultat: Resultat): void {
    this.enCours.set(null);
    if (resultat.retention !== null) {
      this.retention.set(resultat.retention);
      return;
    }
    this.echec.set({ plage: resultat.lecture.plage, echec: resultat.echec });
  }
}
