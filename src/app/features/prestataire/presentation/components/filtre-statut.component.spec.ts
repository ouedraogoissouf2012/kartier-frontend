import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { couleurCalculee } from '../../../../core/theme/testing/contraste';
import { CompteParFiltre, FiltreStatut } from '../../domain/models/demande-recue.model';
import { FiltreStatutComponent } from './filtre-statut.component';

@Component({
  standalone: true,
  imports: [FiltreStatutComponent],
  template: `<app-filtre-statut [compte]="compte" [selection]="selection" (selectionChange)="choisis.push($event)"></app-filtre-statut>`,
})
class HoteComponent {
  compte: CompteParFiltre = { TOUTES: 6, OUVERTE: 2, EN_COURS: 1, TERMINEE: 3, ANNULEE: 0 };
  selection: FiltreStatut = 'TOUTES';
  choisis: FiltreStatut[] = [];
}

describe('FiltreStatutComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;
  const boutons = (): HTMLButtonElement[] => Array.from(rendu.querySelectorAll<HTMLButtonElement>('button'));
  const bouton = (libelle: string): HTMLButtonElement => {
    const trouve = boutons().find((b) => b.textContent!.includes(libelle));
    if (trouve === undefined) throw new Error(`Bouton « ${libelle} » absent`);
    return trouve;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('propose « Toutes » puis chaque statut, avec le nombre de demandes de chacun', () => {
    const textes = boutons().map((b) => b.textContent!.replace(/\s+/g, ' ').trim());
    expect(textes).toEqual(['Toutes 6', 'Ouvertes 2', 'En cours 1', 'Terminées 3', 'Annulées 0']);
  });

  it('forme un groupe nommé pour les lecteurs d’écran, et indique le filtre actif (aria-pressed)', () => {
    expect(rendu.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Filtrer les demandes par statut');
    expect(boutons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false', 'false']);
  });

  it('émet le statut choisi', () => {
    bouton('Terminées').click();
    expect(fixture.componentInstance.choisis).toEqual(['TERMINEE']);
  });

  it("n'émet rien quand on clique sur le filtre déjà actif", () => {
    bouton('Toutes').click();
    expect(fixture.componentInstance.choisis).toEqual([]);
  });

  it('colore le filtre actif avec la puce du design system de son statut', () => {
    fixture.componentInstance.selection = 'EN_COURS';
    fixture.detectChanges();
    expect(bouton('En cours').classList).toContain('k-chip');
    expect(bouton('En cours').classList).toContain('k-chip-en_cours');
    expect(bouton('En cours').getAttribute('aria-pressed')).toBe('true');
    expect(bouton('Ouvertes').classList).not.toContain('k-chip-ouverte');
  });

  it('le filtre actif prend réellement les couleurs de la puce de statut (aucun style local ne les écrase)', () => {
    fixture.componentInstance.selection = 'TERMINEE';
    fixture.detectChanges();
    const style = getComputedStyle(bouton('Terminées'));
    expect(couleurCalculee(style.backgroundColor)).toEqual(couleurCalculee('var(--k-success-bg)'));
    expect(couleurCalculee(style.color)).toEqual(couleurCalculee('var(--k-success-text)'));
  });
});
