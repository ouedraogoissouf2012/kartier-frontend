import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { annonceArrivee } from '../libelles-notifications';

/**
 * Zone d'annonce polie (masquée à l'écran) qui dit aux lecteurs d'écran l'arrivée de nouvelles notifications, comme la
 * pastille le montre aux voyants (WCAG 4.1.3). Placée une fois par coque, HORS du lien « Notifications » (dont elle
 * polluerait le nom accessible). Elle se tait au premier nombre connu et quand il baisse.
 */
@Component({
  selector: 'app-annonce-non-lues',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="anl__zone" role="status">{{ annonce }}</p>`,
  styles: [`
    /* Aucune boîte : la zone ne prend aucune place dans la mise en page de la coque (flex), où qu'elle soit posée. */
    :host { display: contents; }
    .anl__zone {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class AnnonceNonLuesComponent implements OnChanges {
  /** Nombre de non lues ; `null` tant qu'il est inconnu. */
  @Input() nombre: number | null = null;

  annonce = '';
  private precedent: number | null = null;

  ngOnChanges(): void {
    if (this.nombre === null) {
      return;
    }
    const annonce = annonceArrivee(this.precedent, this.nombre);
    if (annonce !== null) {
      this.annonce = annonce;
    } else if (this.precedent !== null && this.nombre < this.precedent) {
      // Zone vidée : la même annonce, plus tard, sera un changement (relue par les lecteurs d'écran).
      this.annonce = '';
    }
    this.precedent = this.nombre;
  }
}
