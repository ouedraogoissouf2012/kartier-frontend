import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ThemeService } from './theme.service';

/**
 * Bouton de bascule clair / sombre, présent dans chaque shell et sur les pages publiques (issue #2).
 *
 * Accessibilité : vrai `<button type="button">` (clavier, pas de soumission de formulaire), nom accessible stable
 * « Thème sombre » et état porté par `aria-pressed` (motif « bouton bascule » de WAI-ARIA). L'icône est décorative.
 * Le bouton hérite de la couleur de texte de son conteneur : il reste lisible sur une barre latérale sombre comme
 * sur un en-tête clair.
 */
@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      mat-icon-button
      type="button"
      class="k-theme-toggle"
      aria-label="Thème sombre"
      [attr.aria-pressed]="sombre()"
      [title]="sombre() ? 'Passer au thème clair' : 'Passer au thème sombre'"
      (click)="basculer()"
    >
      <mat-icon aria-hidden="true">{{ sombre() ? 'light_mode' : 'dark_mode' }}</mat-icon>
    </button>
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; }
    .k-theme-toggle { color: inherit; }
    .k-theme-toggle:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 2px;
    }
  `],
})
export class ThemeToggleComponent {
  private readonly theme = inject(ThemeService);

  protected readonly sombre = toSignal(this.theme.isDark$, { initialValue: this.theme.isDark() });

  protected basculer(): void {
    this.theme.toggleTheme();
  }
}
