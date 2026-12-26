import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EvenementSuivi } from '../../domain/models/journal-suivi.model';
import { JournalSuiviComponent } from './journal-suivi.component';

@Component({
  standalone: true,
  imports: [JournalSuiviComponent],
  template: `<app-journal-suivi [evenements]="evenements"></app-journal-suivi>`,
})
class HoteComponent {
  evenements: readonly EvenementSuivi[] = [
    { date: '2026-12-18T09:00:00', libelle: 'Demande envoyée', icone: 'send' },
    { date: '2026-12-19T15:30:00', libelle: 'Devis de 25 000 F CFA proposé', icone: 'request_quote' },
  ];
}

describe('JournalSuiviComponent', () => {
  it('liste les évènements dans l’ordre donné, chacun avec sa date lisible et machine', () => {
    const fixture: ComponentFixture<HoteComponent> = TestBed.createComponent(HoteComponent);
    fixture.detectChanges();
    const rendu: HTMLElement = fixture.nativeElement;
    const lignes = Array.from(rendu.querySelectorAll('ol li')).map((li) =>
      `${li.querySelector('.js__libelle')!.textContent!.trim()} | ${li.querySelector('time')!.textContent!.trim()} | ${li.querySelector('time')!.getAttribute('datetime')}`,
    );
    expect(lignes).toEqual([
      'Demande envoyée | 18/12/2026 à 09:00 | 2026-12-18T09:00:00',
      'Devis de 25 000 F CFA proposé | 19/12/2026 à 15:30 | 2026-12-19T15:30:00',
    ]);
    expect(rendu.querySelector('ol li .js__icone')?.getAttribute('aria-hidden')).toBe('true');
  });
});
