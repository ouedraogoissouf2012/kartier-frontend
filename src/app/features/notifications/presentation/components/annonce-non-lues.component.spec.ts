import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AnnonceNonLuesComponent } from './annonce-non-lues.component';

describe('AnnonceNonLuesComponent', () => {
  let fixture: ComponentFixture<AnnonceNonLuesComponent>;
  let zone: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(AnnonceNonLuesComponent);
    fixture.detectChanges();
    zone = fixture.nativeElement.querySelector('[role="status"]');
  });

  function recevoir(nombre: number | null): void {
    fixture.componentRef.setInput('nombre', nombre);
    fixture.detectChanges();
  }

  it('présente une zone d’annonce polie dès le départ, vide (une zone ajoutée en même temps que son texte n’est pas lue)', () => {
    expect(zone).not.toBeNull();
    expect(zone.textContent?.trim()).toBe('');
  });

  it('se tait au premier nombre connu (le lien « Notifications » le dit déjà)', () => {
    recevoir(null);
    recevoir(3);
    expect(zone.textContent?.trim()).toBe('');
  });

  it('annonce une arrivée de notifications avec le nouveau total', () => {
    recevoir(3);
    recevoir(4);
    expect(zone.textContent?.trim()).toBe('Nouvelle notification : 4 non lues.');
    recevoir(6);
    expect(zone.textContent?.trim()).toBe('2 nouvelles notifications : 6 non lues.');
  });

  it('se tait quand le nombre baisse, et vide la zone pour qu’une même annonce plus tard soit relue', () => {
    recevoir(0);
    recevoir(1);
    expect(zone.textContent?.trim()).toBe('Nouvelle notification : 1 non lue.');
    recevoir(0);
    expect(zone.textContent?.trim()).toBe('');
    recevoir(1);
    expect(zone.textContent?.trim()).toBe('Nouvelle notification : 1 non lue.');
  });

  it('garde la dernière annonce quand une relecture rend le même nombre', () => {
    recevoir(1);
    recevoir(2);
    recevoir(2);
    expect(zone.textContent?.trim()).toBe('Nouvelle notification : 2 non lues.');
  });

  it('est masquée à l’écran mais pas aux lecteurs d’écran', () => {
    const style = getComputedStyle(zone);
    expect(style.position).toBe('absolute');
    expect(style.width).toBe('1px');
    expect(style.display).not.toBe('none');
    expect(zone.getAttribute('aria-hidden')).toBeNull();
  });
});
