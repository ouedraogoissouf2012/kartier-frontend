import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { permetSoumission } from '../../../shared/kyc/statut-kyc';
import { EchecKyc, NatureEchecKyc, enEchecKyc } from '../domain/models/echec-kyc.model';
import { EchecPiece, PiecePreparee } from '../domain/models/piece-identite.model';
import { DossierKyc } from '../domain/models/verification.model';
import {
  EvenementEnvoiPiece,
  PREPARATEUR_PIECE,
  VERIFICATION_IDENTITE_REPOSITORY,
} from '../domain/repositories/prestataire.repositories';
import { TonKyc, annonceEnvoiReussi, annonceRefusEnvoi } from './libelles-kyc';

/** Où en est la pièce à envoyer. */
export type EtapePiece =
  /** Aucun fichier : la page invite à en choisir un ; `echec` dit pourquoi le dernier choix n'a rien donné. */
  | { readonly type: 'aucune'; readonly echec: EchecPiece | null }
  /** Fichier choisi, en cours de préparation (lecture, contrôle, photo réencodée). */
  | { readonly type: 'preparation' }
  /** Pièce prête, montrée avant l'envoi ; `echec` : le dernier envoi a échoué. */
  | { readonly type: 'prete'; readonly piece: PiecePreparee; readonly echec: EchecKyc | null }
  /** Pièce en route ; `part` envoyée de 0 à 1, inconnue au départ. */
  | { readonly type: 'envoi'; readonly piece: PiecePreparee; readonly part: number | null };

export type EtatVerification =
  | { readonly type: 'initial' }
  | { readonly type: 'chargement' }
  | { readonly type: 'echec'; readonly nature: NatureEchecKyc }
  /** Le dossier tel que le serveur le montre, et où en est la pièce à envoyer. */
  | { readonly type: 'affiche'; readonly dossier: DossierKyc; readonly etape: EtapePiece };

/** Issue d'un envoi à annoncer ; `numero` change à chaque annonce, pour qu'un même message soit annoncé à nouveau. */
export interface AnnonceKyc {
  readonly message: string;
  readonly ton: TonKyc;
  readonly numero: number;
}

const AUCUNE_PIECE: EtapePiece = { type: 'aucune', echec: null };

/**
 * Vérification d'identité du prestataire, de la lecture de son dossier à l'envoi de sa pièce : l'équivalent du
 * `VerificationIdentiteCubit` du client mobile, fourni par la page (il vit et meurt avec elle).
 *
 * Le serveur fait autorité : le dossier affiché est toujours celui qu'il a rendu (lecture, réponse à l'envoi, ou
 * relecture après un refus 409), et une pièce ne se propose que si le dossier le permet. La pièce ne vit qu'en
 * mémoire, dans cet état : elle disparaît avec la page, dont la destruction abandonne aussi tout échange en cours.
 */
@Injectable()
export class SuiviVerificationIdentite {
  private readonly depot = inject(VERIFICATION_IDENTITE_REPOSITORY);
  private readonly preparateur = inject(PREPARATEUR_PIECE);
  private readonly destroyRef = inject(DestroyRef);

  private readonly etatCourant = signal<EtatVerification>({ type: 'initial' });
  private readonly annonceCourante = signal<AnnonceKyc | null>(null);

  readonly etat = this.etatCourant.asReadonly();
  readonly annonce = this.annonceCourante.asReadonly();

  /** Premier chargement, ou nouvelle tentative après un échec ; sans effet pendant un chargement ou une fois affiché. */
  charger(): void {
    const type = this.etatCourant().type;
    if (type === 'chargement' || type === 'affiche') {
      return;
    }
    this.etatCourant.set({ type: 'chargement' });
    this.depot
      .monDossier()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (dossier) => this.etatCourant.set({ type: 'affiche', dossier, etape: AUCUNE_PIECE }),
        error: (erreur: unknown) => this.etatCourant.set({ type: 'echec', nature: enEchecKyc(erreur).nature }),
      });
  }

  /**
   * Prépare le fichier choisi. Sans effet si le dossier ne permet pas d'envoi, ou pendant une préparation ou un envoi ;
   * une pièce déjà prête est remplacée.
   */
  choisir(fichier: File): void {
    const courant = this.etatCourant();
    if (courant.type !== 'affiche' || !permetSoumission(courant.dossier.statut)) {
      return;
    }
    if (courant.etape.type === 'preparation' || courant.etape.type === 'envoi') {
      return;
    }
    this.afficherEtape({ type: 'preparation' });
    this.preparateur
      .preparer(fichier)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (piece) => this.afficherEtape({ type: 'prete', piece, echec: null }),
        error: (erreur: unknown) =>
          this.afficherEtape({
            type: 'aucune',
            echec: erreur instanceof EchecPiece ? erreur : new EchecPiece('INTROUVABLE'),
          }),
      });
  }

  /** Retire la pièce prête : elle quitte l'écran et la mémoire. */
  retirer(): void {
    const courant = this.etatCourant();
    if (courant.type === 'affiche' && courant.etape.type === 'prete') {
      this.afficherEtape(AUCUNE_PIECE);
    }
  }

  /**
   * Envoie la pièce prête (ou la renvoie après un échec). Sur un refus dans l'état du dossier (409), le dossier est
   * relu pour montrer son état réel ; sur tout autre échec, la pièce reste affichée avec sa cause.
   */
  envoyer(): void {
    const courant = this.etatCourant();
    if (courant.type !== 'affiche' || !permetSoumission(courant.dossier.statut) || courant.etape.type !== 'prete') {
      return;
    }
    const { dossier } = courant;
    const { piece } = courant.etape;
    this.afficherEtape({ type: 'envoi', piece, part: null });
    this.depot
      .envoyer(piece)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (evenement) => this.suivreEnvoi(piece, evenement),
        error: (erreur: unknown) => {
          const echec = enEchecKyc(erreur);
          if (echec.nature === 'CONFLIT') {
            this.relireApresRefus(dossier, piece, echec.motif);
          } else {
            this.etatCourant.set({ type: 'affiche', dossier, etape: { type: 'prete', piece, echec } });
          }
        },
      });
  }

  /** Seulement tant que cette pièce-là est en route : une progression tardive ne revient pas sur l'issue affichée. */
  private suivreEnvoi(piece: PiecePreparee, evenement: EvenementEnvoiPiece): void {
    const courant = this.etatCourant();
    if (courant.type !== 'affiche' || courant.etape.type !== 'envoi' || courant.etape.piece !== piece) {
      return;
    }
    if (evenement.type === 'progression') {
      this.afficherEtape({ type: 'envoi', piece, part: evenement.part });
      return;
    }
    this.etatCourant.set({ type: 'affiche', dossier: evenement.dossier, etape: AUCUNE_PIECE });
    this.annoncer(annonceEnvoiReussi(), 'succes');
  }

  /** Dossier relu : la pièce reste proposée s'il permet encore l'envoi ; s'il ne peut être relu, rien ne change. */
  private relireApresRefus(dossier: DossierKyc, piece: PiecePreparee, motif: string | null): void {
    const afficher = (relu: DossierKyc): void => {
      const etape: EtapePiece = permetSoumission(relu.statut) ? { type: 'prete', piece, echec: null } : AUCUNE_PIECE;
      this.etatCourant.set({ type: 'affiche', dossier: relu, etape });
      this.annoncer(annonceRefusEnvoi(motif), 'attention');
    };
    this.depot
      .monDossier()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: afficher, error: () => afficher(dossier) });
  }

  /** Change l'étape en gardant le dossier affiché. */
  private afficherEtape(etape: EtapePiece): void {
    const courant = this.etatCourant();
    if (courant.type === 'affiche') {
      this.etatCourant.set({ type: 'affiche', dossier: courant.dossier, etape });
    }
  }

  private annoncer(message: string, ton: TonKyc): void {
    this.annonceCourante.set({ message, ton, numero: (this.annonceCourante()?.numero ?? 0) + 1 });
  }
}
