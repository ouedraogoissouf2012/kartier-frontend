import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';

/** Initiales d'un nom : première lettre du premier et du dernier mot, en majuscules ; « ? » sans nom. */
export function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter((mot) => mot !== '');
  if (mots.length === 0) {
    return '?';
  }
  const premiere = mots[0][0];
  const derniere = mots.length > 1 ? mots[mots.length - 1][0] : '';
  return (premiere + derniere).toUpperCase();
}

/**
 * Photo d'un utilisateur (prestataire ou client), ou ses initiales s'il n'en a pas ou si elle ne se charge pas.
 * Décoratif (le nom est affiché à côté) : texte de remplacement vide. L'image est hébergée ailleurs (URL saisie par
 * l'utilisateur) : on ne transmet pas l'adresse de la page à cet hébergeur (`referrerpolicy`).
 */
@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img
      *ngIf="photoAffichee; else sansPhoto"
      class="avatar__photo"
      [src]="photoUrl"
      alt=""
      referrerpolicy="no-referrer"
      (error)="photoEnEchec = true"
    />
    <ng-template #sansPhoto>
      <span class="avatar__initiales" aria-hidden="true">{{ initiales }}</span>
    </ng-template>
  `,
  styles: [`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .avatar__photo {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .avatar__initiales { line-height: 1; }
  `],
})
export class AvatarComponent {
  @Input({ required: true }) nom = '';

  photoEnEchec = false;
  private url: string | null = null;

  @Input()
  set photoUrl(url: string | null) {
    this.url = url;
    this.photoEnEchec = false;
  }
  get photoUrl(): string | null {
    return this.url;
  }

  get photoAffichee(): boolean {
    return this.url !== null && !this.photoEnEchec;
  }

  get initiales(): string {
    return initiales(this.nom);
  }
}
