import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { couleurCalculeeTexte } from '../../../../core/theme/testing/contraste';
import { CENTRE_ABIDJAN } from '../../../../shared/geo/coordonnees';
import { EtatPosition } from '../../domain/models/position-recherche.model';
import { RayonKm } from '../../domain/models/service-trouve.model';
import { BarreRechercheComponent } from './barre-recherche.component';

@Component({
  standalone: true,
  imports: [BarreRechercheComponent],
  template: `
    <app-barre-recherche
      [position]="position"
      [rayon]="rayon"
      [motCle]="motCle"
      (localiser)="evenements.push('localiser')"
      (rayonChange)="evenements.push('rayon ' + $event)"
      (motCleChange)="evenements.push('mot-cle ' + $event)"
    ></app-barre-recherche>
  `,
})
class HoteComponent {
  position: EtatPosition = { statut: 'connue', coordonnees: { latitude: 5.36, longitude: -3.98 }, source: 'appareil' };
  rayon: RayonKm = 5;
  motCle = '';
  evenements: string[] = [];
}

describe('BarreRechercheComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;
  let hote: HoteComponent;

  const rayon = (km: number): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>(`button[aria-label="${km} kilomètres"]`)!;
  const localiser = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('.br__localiser')!;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('dit d’où l’on cherche, dans une zone annoncée aux lecteurs d’écran', () => {
    const texte = rendu.querySelector('.br__position-texte')!;
    expect(texte.getAttribute('aria-live')).toBe('polite');
    expect(texte.textContent).toContain('Autour de vous');
    hote.position = { statut: 'connue', coordonnees: CENTRE_ABIDJAN, source: 'centre-abidjan' };
    fixture.detectChanges();
    expect(texte.textContent).toContain('Autour du centre d’Abidjan (position approchée)');
  });

  it('relance la localisation, sauf pendant une localisation en cours', () => {
    localiser().click();
    expect(hote.evenements).toEqual(['localiser']);
    hote.position = { statut: 'localisation' };
    fixture.detectChanges();
    expect(localiser().disabled).toBeTrue();
    expect(rendu.querySelector('.br__position-texte')?.textContent).toContain('Localisation en cours');
  });

  it('propose les rayons dans un groupe nommé et indique le rayon courant', () => {
    expect(rendu.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Rayon de recherche');
    const libelles = Array.from(rendu.querySelectorAll('.br__rayon-choix')).map((b) => b.textContent!.replace(/\s/g, ' ').trim());
    expect(libelles).toEqual(['2 km', '5 km', '10 km', '20 km']);
    expect(rayon(5).getAttribute('aria-pressed')).toBe('true');
    expect(rayon(10).getAttribute('aria-pressed')).toBe('false');
  });

  it('émet le rayon choisi, et rien pour le rayon courant', () => {
    rayon(10).click();
    rayon(5).click();
    expect(hote.evenements).toEqual(['rayon 10']);
  });

  it('émet le mot-clé saisi, présenté comme un affinage des résultats trouvés', () => {
    const champ = rendu.querySelector<HTMLInputElement>('.br__mot-cle input')!;
    champ.value = 'fuite';
    champ.dispatchEvent(new Event('input'));
    expect(hote.evenements).toEqual(['mot-cle fuite']);
    expect(rendu.querySelector('.br__mot-cle mat-label')?.textContent).toContain('Affiner par mot-clé');
    expect(rendu.querySelector('.br__mot-cle mat-hint')?.textContent).toContain('Parmi les prestataires trouvés');
  });

  it('garde le champ du mot-clé focalisé lisible (couleur AA du thème)', () => {
    const libelle = rendu.querySelector<HTMLElement>('.br__mot-cle .mdc-floating-label')!;
    libelle.style.transition = 'none';
    rendu.querySelector<HTMLInputElement>('.br__mot-cle input')!.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(getComputedStyle(libelle).color).toBe(couleurCalculeeTexte('var(--k-on-primary-tint-2)'));
  });

  it('affiche le mot-clé courant', () => {
    hote.motCle = 'robinet';
    fixture.detectChanges();
    expect(rendu.querySelector<HTMLInputElement>('.br__mot-cle input')!.value).toBe('robinet');
  });
});
