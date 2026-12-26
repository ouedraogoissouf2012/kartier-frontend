import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Page, paginer } from '../../domain/models/annuaire.model';
import { PaginationComponent } from './pagination.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

@Component({
  standalone: true,
  imports: [PaginationComponent],
  template: `<app-pagination [page]="page" libelle="Pages de comptes" (pageChange)="demandes.push($event)"></app-pagination>`,
})
class HoteComponent {
  page: Page<number> = paginer(Array.from({ length: 45 }, (_, i) => i), 1);
  demandes: number[] = [];
}

describe('PaginationComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const precedente = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('button[aria-label="Page précédente"]')!;
  const suivante = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('button[aria-label="Page suivante"]')!;
  const afficherPage = (numero: number): void => {
    fixture.componentInstance.page = paginer(Array.from({ length: 45 }, (_, i) => i), numero);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('est une navigation nommée, qui situe la page et les éléments affichés', () => {
    expect(rendu.querySelector('nav')?.getAttribute('aria-label')).toBe('Pages de comptes');
    expect(lisible(rendu.querySelector('.pg__resume')?.textContent)).toBe('1 à 20 sur 45');
    expect(lisible(rendu.querySelector('.pg__position')?.textContent)).toBe('Page 1 sur 3');
  });

  it('ne permet pas de reculer depuis la première page, ni d’avancer depuis la dernière', () => {
    expect(precedente().disabled).toBeTrue();
    expect(suivante().disabled).toBeFalse();
    afficherPage(3);
    expect(precedente().disabled).toBeFalse();
    expect(suivante().disabled).toBeTrue();
    expect(lisible(rendu.querySelector('.pg__resume')?.textContent)).toBe('41 à 45 sur 45');
  });

  it('demande la page voisine', () => {
    suivante().click();
    afficherPage(2);
    precedente().click();
    expect(fixture.componentInstance.demandes).toEqual([2, 1]);
  });

  it('disparaît quand tout tient sur une page', () => {
    fixture.componentInstance.page = paginer([1, 2, 3], 1);
    fixture.detectChanges();
    expect(rendu.querySelector('nav')).toBeNull();
  });
});
