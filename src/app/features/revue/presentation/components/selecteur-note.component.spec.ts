import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { SelecteurNoteComponent } from './selecteur-note.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SelecteurNoteComponent],
  template: `
    <app-selecteur-note [formControl]="note" [erreur]="erreur"></app-selecteur-note>
    <app-selecteur-note class="autre" [formControl]="autre"></app-selecteur-note>
  `,
})
class HoteComponent {
  readonly note = new FormControl<number | null>(null);
  readonly autre = new FormControl<number | null>(3);
  erreur: string | null = null;
}

describe('SelecteurNoteComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let hote: HoteComponent;
  let rendu: HTMLElement;

  const premier = (): HTMLElement => rendu.querySelector<HTMLElement>('app-selecteur-note:not(.autre)')!;
  const radios = (racine: HTMLElement = premier()): HTMLInputElement[] =>
    Array.from(racine.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const icones = (): string[] => Array.from(premier().querySelectorAll('.sn__icone')).map((i) => (i.textContent ?? '').trim());
  const valeurEcrite = (): string => (premier().querySelector('.sn__valeur')?.textContent ?? '').replace(/\s+/g, ' ').trim();
  /** Nom donné par le `label` d'un bouton radio, sans ce que les lecteurs d'écran ignorent (`aria-hidden`). */
  const nomAccessible = (radio: HTMLInputElement): string => {
    const label = radio.labels?.[0]?.cloneNode(true) as HTMLElement | undefined;
    label?.querySelectorAll('[aria-hidden="true"], input').forEach((e) => e.remove());
    return (label?.textContent ?? '').replace(/\s+/g, ' ').trim();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('est un groupe de cinq vrais boutons radio, sous la légende « Votre note »', () => {
    const groupe = premier().querySelector('fieldset')!;
    expect(groupe).not.toBeNull();
    expect((groupe.querySelector('legend')?.textContent ?? '').trim()).toBe('Votre note');
    expect(radios().length).toBe(5);
    expect(new Set(radios().map((r) => r.name)).size).toBe(1);
    expect(radios().map((r) => r.value)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('nomme chaque étoile pour les lecteurs d’écran (pas seulement une icône)', () => {
    expect(radios().map(nomAccessible)).toEqual([
      '1 étoile sur 5 : Très mauvais',
      '2 étoiles sur 5 : Mauvais',
      '3 étoiles sur 5 : Correct',
      '4 étoiles sur 5 : Bien',
      '5 étoiles sur 5 : Excellent',
    ]);
    // Les icônes ne sont que décoratives.
    for (const icone of Array.from(premier().querySelectorAll('mat-icon'))) {
      expect(icone.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('sans note : aucune étoile cochée ni pleine, et « Aucune note choisie » écrit', () => {
    expect(radios().some((r) => r.checked)).toBeFalse();
    expect(icones()).toEqual(['star_border', 'star_border', 'star_border', 'star_border', 'star_border']);
    expect(valeurEcrite()).toBe('Aucune note choisie');
  });

  it('choisir une étoile donne sa note au formulaire, la coche, remplit les étoiles jusqu’à elle et l’écrit', () => {
    radios()[3].click();
    fixture.detectChanges();
    expect(hote.note.value).toBe(4);
    expect(radios().map((r) => r.checked)).toEqual([false, false, false, true, false]);
    expect(icones()).toEqual(['star', 'star', 'star', 'star', 'star_border']);
    expect(valeurEcrite()).toBe('4/5 · Bien');
    expect(premier().querySelectorAll('.sn__etoile--pleine').length).toBe(4);
  });

  it('suit la valeur posée par le formulaire', () => {
    hote.note.setValue(2);
    fixture.detectChanges();
    expect(radios().map((r) => r.checked)).toEqual([false, true, false, false, false]);
    expect(valeurEcrite()).toBe('2/5 · Mauvais');
    hote.note.setValue(null);
    fixture.detectChanges();
    expect(radios().some((r) => r.checked)).toBeFalse();
    expect(valeurEcrite()).toBe('Aucune note choisie');
  });

  it('se désactive avec le formulaire', () => {
    hote.note.disable();
    fixture.detectChanges();
    expect(radios().every((r) => r.disabled)).toBeTrue();
    hote.note.enable();
    fixture.detectChanges();
    expect(radios().every((r) => !r.disabled)).toBeTrue();
  });

  it('marque le contrôle comme touché quand le focus quitte une étoile', () => {
    expect(hote.note.touched).toBeFalse();
    radios()[0].dispatchEvent(new FocusEvent('blur'));
    expect(hote.note.touched).toBeTrue();
  });

  it('relie l’erreur à chaque étoile (description et état invalide)', () => {
    expect(premier().querySelector('.sn__erreur')).toBeNull();
    expect(radios().every((r) => !r.hasAttribute('aria-invalid') && !r.hasAttribute('aria-describedby'))).toBeTrue();

    hote.erreur = 'Choisissez une note de 1 à 5 étoiles.';
    fixture.detectChanges();
    const erreur = premier().querySelector<HTMLElement>('.sn__erreur')!;
    expect((erreur.textContent ?? '').trim()).toBe('Choisissez une note de 1 à 5 étoiles.');
    for (const radio of radios()) {
      expect(radio.getAttribute('aria-invalid')).toBe('true');
      expect(radio.getAttribute('aria-describedby')).toBe(erreur.id);
    }
    expect(erreur.id).not.toBe('');
  });

  it('donne un groupe distinct à chaque sélecteur de la page', () => {
    const autre = rendu.querySelector<HTMLElement>('app-selecteur-note.autre')!;
    expect(radios(autre)[0].name).not.toBe(radios()[0].name);
    expect(radios(autre).map((r) => r.checked)).toEqual([false, false, true, false, false]);
    radios()[0].click();
    fixture.detectChanges();
    expect(hote.autre.value).toBe(3);
    expect(radios(autre)[2].checked).toBeTrue();
  });

  it('offre une cible d’au moins 44 × 44 px par étoile', () => {
    for (const etoile of Array.from(premier().querySelectorAll<HTMLElement>('.sn__etoile'))) {
      const { width, height } = etoile.getBoundingClientRect();
      expect(width).toBeGreaterThanOrEqual(44);
      expect(height).toBeGreaterThanOrEqual(44);
    }
  });

  it('garde le bouton radio sous l’étoile (clic, focus) mais invisible', () => {
    const radio = radios()[0];
    const style = getComputedStyle(radio);
    expect(style.opacity).toBe('0');
    const etoile = radio.closest<HTMLElement>('.sn__etoile')!.getBoundingClientRect();
    const zone = radio.getBoundingClientRect();
    expect(zone.width).toBeCloseTo(etoile.width, 0);
    expect(zone.height).toBeCloseTo(etoile.height, 0);
  });
});
