import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject } from 'rxjs';
import { CENTRE_ABIDJAN } from '../../../../shared/geo/coordonnees';
import { GEOLOCALISATION, PositionIndisponible } from '../../../../shared/geo/geolocalisation';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { ServiceTrouve } from '../../domain/models/service-trouve.model';
import { RECHERCHE_SERVICES_REPOSITORY } from '../../domain/repositories/client.repositories';
import { GeolocalisationFactice, RechercheServicesRepositoryFactice } from '../../testing/depots-factices';
import { unServiceTrouve, uneDemandeClient } from '../../testing/donnees';
import { FormulaireDemandeComponent } from '../components/formulaire-demande.component';
import { RechercheComponent } from './recherche.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('RechercheComponent', () => {
  let fixture: ComponentFixture<RechercheComponent>;
  let rendu: HTMLElement;
  let depot: RechercheServicesRepositoryFactice;
  let geo: GeolocalisationFactice;
  let dialog: jasmine.SpyObj<MatDialog>;
  let fermeture: Subject<DemandeClient | undefined>;
  let snackBar: jasmine.SpyObj<MatSnackBar>;
  let actionSnack: Subject<void>;
  let navigation: jasmine.Spy<Router['navigate']>;

  const ICI = { latitude: 5.36, longitude: -3.98 };
  const RESULTATS: readonly ServiceTrouve[] = [
    unServiceTrouve({ id: 's1', titre: 'Réparation de fuites', prestataireNom: 'Awa Koné', scoreMatching: 81 }),
    unServiceTrouve({ id: 's2', titre: 'Dépannage électrique', categorie: 'ELECTRICITE', prestataireNom: 'Kouadio O.', scoreMatching: 64 }),
    unServiceTrouve({ id: 's3', titre: 'Débouchage de canalisations', prestataireNom: 'Ama M.', scoreMatching: 52 }),
  ];

  const titres = (): string[] => Array.from(rendu.querySelectorAll('app-carte-resultat h3')).map((h) => lisible(h.textContent));
  const localise = (): void => {
    geo.positionAppels.repondre(ICI);
    fixture.detectChanges();
  };
  const repondre = (services: readonly ServiceTrouve[]): void => {
    depot.rechercherAppels.repondre(services);
    fixture.detectChanges();
  };
  const bouton = (libelle: string): HTMLButtonElement =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>('button')).find((b) => lisible(b.textContent).includes(libelle))!;
  const choix = (aria: string): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>(`button[aria-label="${aria}"]`)!;

  beforeEach(() => {
    depot = new RechercheServicesRepositoryFactice();
    geo = new GeolocalisationFactice();
    fermeture = new Subject();
    dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue({ afterClosed: () => fermeture.asObservable() } as unknown as ReturnType<MatDialog['open']>);
    actionSnack = new Subject();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    snackBar.open.and.returnValue({ onAction: () => actionSnack.asObservable() } as unknown as ReturnType<MatSnackBar['open']>);
    TestBed.configureTestingModule({
      imports: [RechercheComponent, NoopAnimationsModule],
      providers: [
        { provide: RECHERCHE_SERVICES_REPOSITORY, useValue: depot },
        { provide: GEOLOCALISATION, useValue: geo },
        // Vrai routeur : les cartes de résultat portent un lien vers la fiche du prestataire (RouterLink).
        provideRouter([]),
      ],
    }).overrideComponent(RechercheComponent, {
      add: { providers: [{ provide: MatDialog, useValue: dialog }, { provide: MatSnackBar, useValue: snackBar }] },
    });
    navigation = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(RechercheComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('position', () => {
    it('demande la position de l’appareil à l’ouverture, sans chercher avant de la connaître', () => {
      expect(geo.positionAppels.nombre).toBe(1);
      expect(depot.rechercherAppels.nombre).toBe(0);
      expect(lisible(rendu.querySelector('.rc__attente')?.textContent)).toContain('Localisation en cours');
    });

    it('cherche autour de la position de l’appareil, dans le rayon par défaut du backend (5 km), toutes catégories', () => {
      localise();
      expect(depot.rechercherAppels.parametres()).toEqual([{ position: ICI, rayonKm: 5, categorie: null }]);
      expect(lisible(rendu.querySelector('.br__position-texte')?.textContent)).toBe('Autour de vous');
    });

    it('position refusée : l’explique, sans chercher au hasard, et propose de réessayer ou de chercher autour d’Abidjan', () => {
      geo.positionAppels.echouer(new PositionIndisponible('refusee'));
      fixture.detectChanges();
      expect(depot.rechercherAppels.nombre).toBe(0);
      expect(lisible(rendu.querySelector('[role="alert"]')?.textContent)).toContain('Vous n’avez pas autorisé l’accès à votre position');

      bouton('Réessayer').click();
      expect(geo.positionAppels.nombre).toBe(2);
      geo.positionAppels.echouer(new PositionIndisponible('delai'));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('[role="alert"]')?.textContent)).toContain('La localisation a pris trop de temps');

      bouton('Chercher autour du centre d’Abidjan').click();
      fixture.detectChanges();
      expect(depot.rechercherAppels.parametres()).toEqual([{ position: CENTRE_ABIDJAN, rayonKm: 5, categorie: null }]);
      expect(lisible(rendu.querySelector('.br__position-texte')?.textContent)).toBe('Autour du centre d’Abidjan (position approchée)');
      expect(rendu.querySelector('.rc__position')).toBeNull();
    });

    it('une erreur inattendue de localisation vaut position indisponible', () => {
      geo.positionAppels.echouer(new Error('inattendue'));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('[role="alert"]')?.textContent)).toContain('Votre position n’a pas pu être déterminée');
    });

    it('« Me localiser » relance la localisation puis la recherche', () => {
      localise();
      repondre(RESULTATS);
      rendu.querySelector<HTMLButtonElement>('.br__localiser')!.click();
      expect(geo.positionAppels.nombre).toBe(2);
      geo.positionAppels.repondre({ latitude: 5.4, longitude: -4.0 });
      expect(depot.rechercherAppels.parametres()).toEqual([{ position: { latitude: 5.4, longitude: -4.0 }, rayonKm: 5, categorie: null }]);
    });
  });

  describe('résultats', () => {
    beforeEach(() => localise());

    it('annonce la recherche en cours', () => {
      expect(lisible(rendu.querySelector('[role="status"].rc__attente')?.textContent)).toContain('Recherche des prestataires');
    });

    it('affiche les résultats dans l’ordre du serveur (score de matching), avec leur nombre', () => {
      repondre(RESULTATS);
      expect(titres()).toEqual(['Réparation de fuites', 'Dépannage électrique', 'Débouchage de canalisations']);
      expect(lisible(rendu.querySelector('.rc__bilan')?.textContent)).toBe('3 prestataires dans un rayon de 5 km');
    });

    it('accorde le bilan au singulier', () => {
      repondre([RESULTATS[0]]);
      expect(lisible(rendu.querySelector('.rc__bilan')?.textContent)).toBe('1 prestataire dans un rayon de 5 km');
    });

    it('aucun résultat : le dit, et propose d’élargir au rayon suivant', () => {
      repondre([]);
      expect(lisible(rendu.querySelector('.rc__vide-titre')?.textContent)).toBe('Aucun prestataire disponible dans un rayon de 5 km');
      bouton('Chercher dans un rayon de 10').click();
      expect(depot.rechercherAppels.parametres()).toEqual([{ position: ICI, rayonKm: 10, categorie: null }]);
    });

    it('au rayon maximal, ne propose plus d’élargir', () => {
      choix('20 kilomètres').click();
      repondre([]);
      expect(rendu.querySelector('.rc__elargir')).toBeNull();
    });

    it('échec : le distingue d’une liste vide, sans exposer une erreur serveur, et permet de relancer la même recherche', () => {
      depot.rechercherAppels.echouer(new HttpErrorResponse({ status: 500, error: { message: 'SQL' } }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.rc__erreur')?.textContent)).toContain('La recherche n’a pas abouti');
      expect(rendu.querySelector('.rc__vide')).toBeNull();
      rendu.querySelector<HTMLButtonElement>('.rc__reessayer')!.click();
      expect(depot.rechercherAppels.parametres(1)).toEqual([{ position: ICI, rayonKm: 5, categorie: null }]);
      repondre(RESULTATS);
      expect(titres().length).toBe(3);
    });

    it('montre le message d’un refus du serveur (400 : coordonnées invalides)', () => {
      depot.rechercherAppels.echouer(new HttpErrorResponse({ status: 400, error: { message: 'Coordonnées invalides' } }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.rc__erreur')?.textContent)).toContain('Coordonnées invalides');
    });

    it('prévient quand le serveur a atteint sa limite de 50 résultats', () => {
      repondre(Array.from({ length: 50 }, (_, i) => unServiceTrouve({ id: `s${i}` })));
      expect(lisible(rendu.querySelector('.rc__limite')?.textContent)).toContain('Seuls les 50 prestataires les plus pertinents');
    });
  });

  describe('critères', () => {
    beforeEach(() => {
      localise();
      repondre(RESULTATS);
    });

    it('relance la recherche sur le serveur avec la catégorie choisie, puis sans catégorie', () => {
      bouton('Plomberie').click();
      expect(depot.rechercherAppels.parametres()).toEqual([{ position: ICI, rayonKm: 5, categorie: 'PLOMBERIE' }]);
      fixture.detectChanges();
      bouton('Toutes').click();
      expect(depot.rechercherAppels.parametres()).toEqual([{ position: ICI, rayonKm: 5, categorie: null }]);
    });

    it('relance la recherche avec le rayon choisi, en gardant la catégorie', () => {
      bouton('Plomberie').click();
      choix('10 kilomètres').click();
      expect(depot.rechercherAppels.parametres()).toEqual([{ position: ICI, rayonKm: 10, categorie: 'PLOMBERIE' }]);
    });

    it('n’affiche que la réponse de la recherche la plus récente (une réponse tardive est ignorée)', () => {
      bouton('Plomberie').click();
      bouton('Électricité').click();
      depot.rechercherAppels.repondre([RESULTATS[1]], 2);
      fixture.detectChanges();
      depot.rechercherAppels.repondre([RESULTATS[0]], 1);
      fixture.detectChanges();
      expect(titres()).toEqual(['Dépannage électrique']);
    });

    it('affine localement par mot-clé, sans nouvelle requête et sans changer l’ordre', () => {
      const champ = rendu.querySelector<HTMLInputElement>('.br__mot-cle input')!;
      champ.value = 'de';
      champ.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(depot.rechercherAppels.nombre).toBe(1);
      expect(titres()).toEqual(['Réparation de fuites', 'Dépannage électrique', 'Débouchage de canalisations']);
      champ.value = 'débouchage';
      champ.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(titres()).toEqual(['Débouchage de canalisations']);
      expect(lisible(rendu.querySelector('.rc__bilan')?.textContent)).toBe('3 prestataires dans un rayon de 5 km · 1 correspond à « débouchage »');
    });

    it('dit quand aucun résultat ne correspond au mot-clé, et permet de l’effacer', () => {
      const champ = rendu.querySelector<HTMLInputElement>('.br__mot-cle input')!;
      champ.value = 'jardin';
      champ.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(titres()).toEqual([]);
      expect(lisible(rendu.querySelector('.rc__aucun')?.textContent)).toContain('Aucun des prestataires trouvés ne correspond à « jardin »');
      bouton('Effacer le mot-clé').click();
      fixture.detectChanges();
      expect(titres().length).toBe(3);
    });
  });

  describe('faire une demande', () => {
    beforeEach(() => {
      localise();
      repondre(RESULTATS);
    });

    it('ouvre le formulaire pour le service choisi, avec l’injecteur de la page (ports de la route client)', () => {
      rendu.querySelectorAll<HTMLButtonElement>('.cr__demander')[1].click();
      expect(dialog.open).toHaveBeenCalledTimes(1);
      const [composant, config] = dialog.open.calls.mostRecent().args;
      expect(composant).toBe(FormulaireDemandeComponent);
      expect(config?.data).toEqual({ service: RESULTATS[1] });
      expect(config?.injector?.get(RECHERCHE_SERVICES_REPOSITORY)).toBe(depot);
    });

    it('après l’envoi, confirme et propose de suivre la demande', () => {
      rendu.querySelector<HTMLButtonElement>('.cr__demander')!.click();
      fermeture.next(uneDemandeClient({ id: 'd9' }));
      expect(snackBar.open).toHaveBeenCalledWith('Demande envoyée à Awa Koné', 'Suivre', jasmine.objectContaining({ duration: 6000 }));
      actionSnack.next();
      expect(navigation).toHaveBeenCalledWith(['/client/demandes']);
    });

    it('ne dit rien si le formulaire est fermé sans envoi', () => {
      rendu.querySelector<HTMLButtonElement>('.cr__demander')!.click();
      fermeture.next(undefined);
      expect(snackBar.open).not.toHaveBeenCalled();
    });
  });
});
