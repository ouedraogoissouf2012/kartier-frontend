import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvatarPrestataireComponent, initiales } from './avatar-prestataire.component';

@Component({
  standalone: true,
  imports: [AvatarPrestataireComponent],
  template: `<app-avatar-prestataire [nom]="nom" [photoUrl]="photoUrl"></app-avatar-prestataire>`,
})
class HoteComponent {
  nom = 'Awa Koné';
  photoUrl: string | null = null;
}

/** Image minuscule valide (PNG 1×1) : aucune requête réseau. */
const PHOTO_VALIDE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
/** Image illisible (lien mort simulé) : l'échec est simulé par l'évènement, sans requête réseau. */
const PHOTO_CASSEE = 'data:image/png;base64,illisible';

describe('initiales', () => {
  it('prend la première lettre du prénom et du nom, en majuscules', () => {
    expect(initiales('Awa Koné')).toBe('AK');
    expect(initiales('awa marie koné')).toBe('AK');
    expect(initiales('Élodie')).toBe('É');
  });

  it('ignore les espaces superflus et rend « ? » sans nom', () => {
    expect(initiales('  Awa   Koné  ')).toBe('AK');
    expect(initiales('   ')).toBe('?');
    expect(initiales('')).toBe('?');
  });
});

describe('AvatarPrestataireComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  it('affiche les initiales quand le prestataire n’a pas de photo', () => {
    fixture.detectChanges();
    expect(rendu.querySelector('img')).toBeNull();
    expect(rendu.querySelector('.avatar__initiales')?.textContent?.trim()).toBe('AK');
  });

  it('affiche la photo du profil, sans transmettre l’adresse de la page à l’hébergeur de l’image', () => {
    fixture.componentInstance.photoUrl = PHOTO_VALIDE;
    fixture.detectChanges();
    const img = rendu.querySelector('img');
    expect(img?.getAttribute('src')).toBe(PHOTO_VALIDE);
    expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(rendu.querySelector('.avatar__initiales')).toBeNull();
  });

  it('revient aux initiales si la photo ne se charge pas (lien mort)', () => {
    fixture.componentInstance.photoUrl = PHOTO_CASSEE;
    fixture.detectChanges();
    rendu.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(rendu.querySelector('img')).toBeNull();
    expect(rendu.querySelector('.avatar__initiales')?.textContent?.trim()).toBe('AK');
  });

  it('retente l’affichage quand une nouvelle photo remplace celle qui avait échoué', () => {
    fixture.componentInstance.photoUrl = PHOTO_CASSEE;
    fixture.detectChanges();
    rendu.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    fixture.componentInstance.photoUrl = PHOTO_VALIDE;
    fixture.detectChanges();
    expect(rendu.querySelector('img')?.getAttribute('src')).toBe(PHOTO_VALIDE);
  });
});
