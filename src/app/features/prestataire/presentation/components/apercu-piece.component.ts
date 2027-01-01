import { ChangeDetectionStrategy, Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { PiecePreparee } from '../../domain/models/piece-identite.model';
import { TEXTES_KYC, tailleFichier } from '../libelles-kyc';

/**
 * Aperçu de la pièce avant l'envoi. Une photo s'affiche par une adresse locale `blob:` de son contenu préparé (ce que
 * l'on voit est ce qui part), révoquée dès que la pièce change ou que l'aperçu disparaît : rien n'est écrit dans le
 * navigateur. Un PDF n'est jamais rendu dans la page (il peut porter du script) : son nom et sa taille suffisent.
 */
@Component({
  selector: 'app-apercu-piece',
  standalone: true,
  imports: [NgIf, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="ap">
      <img *ngIf="adresse !== null" class="ap__image" [src]="adresse" [alt]="textes.apercuImage" />
      <div *ngIf="piece.format === 'PDF'" class="ap__pdf"><mat-icon aria-hidden="true">picture_as_pdf</mat-icon></div>
      <figcaption class="ap__legende">
        <span class="ap__nom">{{ piece.nomOrigine }}</span>
        <span class="ap__detail">{{ taille }} · {{ piece.metadonneesRetirees ? textes.photoPreparee : textes.pdfTelQuel }}</span>
      </figcaption>
    </figure>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .ap {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 12px;
      border: 1px solid var(--k-card-border);
      border-radius: 18px;
      background: var(--k-fill);
    }
    .ap__image {
      display: block;
      width: 100%;
      max-height: 360px;
      object-fit: contain;
      border-radius: 12px;
      background: var(--k-surface);
    }
    .ap__pdf {
      display: flex; align-items: center; justify-content: center;
      height: 120px;
      border-radius: 12px;
      background: var(--k-surface);
      color: var(--k-danger-strong);
    }
    .ap__pdf mat-icon { font-size: 56px; width: 56px; height: 56px; }
    .ap__legende { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0 4px 2px; }
    .ap__nom { font-size: 14px; font-weight: 600; color: var(--k-text-strong); overflow-wrap: anywhere; }
    .ap__detail { font-size: 13px; line-height: 1.5; color: var(--k-text-2); }
  `],
})
export class ApercuPieceComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) piece!: PiecePreparee;

  readonly textes = TEXTES_KYC;
  /** Adresse locale de la photo affichée ; `null` pour un PDF. */
  adresse: string | null = null;

  get taille(): string {
    return tailleFichier(this.piece.contenu.size);
  }

  ngOnChanges(): void {
    this.revoquer();
    if (this.piece.format !== 'PDF') {
      this.adresse = URL.createObjectURL(this.piece.contenu);
    }
  }

  ngOnDestroy(): void {
    this.revoquer();
  }

  private revoquer(): void {
    if (this.adresse !== null) {
      URL.revokeObjectURL(this.adresse);
      this.adresse = null;
    }
  }
}
