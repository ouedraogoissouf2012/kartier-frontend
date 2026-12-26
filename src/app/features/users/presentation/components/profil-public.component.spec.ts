import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { PROFILS_PUBLICS_REPOSITORY } from '../../domain/repositories/utilisateurs.repositories';
import { ProfilsPublicsRepositoryFactice } from '../../testing/depots-factices';
import { unCompte, unProfilPublic } from '../../testing/donnees';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { ProfilPublicComponent } from './profil-public.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('ProfilPublicComponent', () => {
  let fixture: ComponentFixture<ProfilPublicComponent>;
  let rendu: HTMLElement;
  let depot: ProfilsPublicsRepositoryFactice;

  const PROFIL = unProfilPublic({
    quartierNom: 'Cocody, Abidjan',
    noteMoyenne: 4.5,
    nbEvaluations: 2,
    services: [
      { id: 's1', categorie: 'PEINTURE', titre: 'Peinture intérieure', tarif: null, disponible: false },
      { id: 's2', categorie: 'PLOMBERIE', titre: 'Réparation de fuites', tarif: 5000, disponible: true },
    ],
  });

  const recevoir = (profil = PROFIL): void => {
    depot.profilAppels.repondre(profil);
    fixture.detectChanges();
  };

  beforeEach(() => {
    depot = new ProfilsPublicsRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [ProfilPublicComponent, NoopAnimationsModule],
      providers: [
        { provide: PROFILS_PUBLICS_REPOSITORY, useValue: depot },
        { provide: MatDialogRef, useValue: { close: jasmine.createSpy('close') } },
        { provide: MAT_DIALOG_DATA, useValue: { compte: unCompte({ id: 'p1', nom: 'Awa Koné' }) } },
      ],
    });
    fixture = TestBed.createComponent(ProfilPublicComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('lit le profil du prestataire choisi et annonce le chargement', () => {
    expect(lisible(rendu.querySelector('[mat-dialog-title]')?.textContent)).toBe('Profil public de Awa Koné');
    expect(depot.profilAppels.parametres()).toEqual(['p1']);
    expect(lisible(rendu.querySelector('[role="status"]')?.textContent)).toBe('Chargement du profil…');
  });

  it('montre le quartier et la note, puis les services disponibles d’abord', () => {
    recevoir();
    const faits = Array.from(rendu.querySelectorAll('.pp__fait')).map((f) => [lisible(f.querySelector('dt span')?.textContent), lisible(f.querySelector('dd')?.textContent)]);
    expect(faits).toEqual([['Quartier', 'Cocody, Abidjan'], ['Note des clients', '4,5 / 5 (2 avis)']]);
    expect(lisible(rendu.querySelector('.pp__sous-titre')?.textContent)).toBe('Services publiés (2)');
    const services = Array.from(rendu.querySelectorAll('.pp__service'));
    expect(services.map((s) => lisible(s.querySelector('.pp__service-titre')?.textContent))).toEqual(['Réparation de fuites', 'Peinture intérieure']);
    expect(lisible(services[0].querySelector('.pp__service-detail')?.textContent)).toBe('Plomberie · 5 000 F CFA / h');
    expect(lisible(services[1].querySelector('.pp__service-detail')?.textContent)).toBe('Peinture · À discuter');
    expect(lisible(services[1].querySelector('.pp__dispo')?.textContent)).toBe('Indisponible');
    expect(services[0].classList).toContain('k-cat-plomberie');
  });

  it('dit quand rien n’est renseigné', () => {
    recevoir(unProfilPublic({ quartierNom: null, noteMoyenne: null, nbEvaluations: 0, services: [] }));
    expect(Array.from(rendu.querySelectorAll('.pp__fait dd')).map((d) => lisible(d.textContent))).toEqual(['Non renseigné', 'Pas encore noté']);
    expect(lisible(rendu.querySelector('.pp__vide')?.textContent)).toBe('Aucun service publié.');
  });

  it('en cas d’échec, le dit et permet de réessayer', () => {
    depot.profilAppels.echouer(new HttpErrorResponse({ status: 404, error: { message: 'Prestataire introuvable' } }));
    fixture.detectChanges();
    expect(lisible(rendu.querySelector('[role="alert"] p')?.textContent)).toBe('Prestataire introuvable');
    rendu.querySelector<HTMLButtonElement>('.pp__reessayer')!.click();
    fixture.detectChanges();
    expect(depot.profilAppels.nombre).toBe(2);
    expect(rendu.querySelector('[role="status"]')).not.toBeNull();
  });

  for (const sombre of [false, true]) {
    it(`reste lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      recevoir();
      for (const element of Array.from(rendu.querySelectorAll<HTMLElement>(
        '.pp__titre, .pp__fait dt, .pp__fait dd, .pp__sous-titre, .pp__service-titre, .pp__service-detail, .pp__dispo, .pp__fermer .mdc-button__label',
      ))) {
        const ratio = contrasteDe(element);
        expect(ratio).withContext(`${element.className} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
