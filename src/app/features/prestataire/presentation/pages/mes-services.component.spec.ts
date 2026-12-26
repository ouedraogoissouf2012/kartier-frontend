import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SERVICES_PRESTATAIRE_REPOSITORY } from '../../domain/repositories/prestataire.repositories';
import { ServicesPrestataireRepositoryFactice } from '../../testing/depots-factices';
import { unService } from '../../testing/donnees';
import { MesServicesComponent } from './mes-services.component';

describe('MesServicesComponent', () => {
  let fixture: ComponentFixture<MesServicesComponent>;
  let composant: MesServicesComponent;
  let rendu: HTMLElement;
  let depot: ServicesPrestataireRepositoryFactice;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  const lisible = (e: Element | null): string => e?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const cartes = (): HTMLElement[] => Array.from(rendu.querySelectorAll<HTMLElement>('app-carte-service'));
  const ouvrirFormulaire = (): void => {
    rendu.querySelector<HTMLButtonElement>('.ms__ajouter')!.click();
    fixture.detectChanges();
  };
  const remplir = (valeurs: { categorie?: string; titre?: string; description?: string; tarif?: number | null }): void => {
    composant.formulaire.patchValue(valeurs as never);
    fixture.detectChanges();
  };

  beforeEach(() => {
    depot = new ServicesPrestataireRepositoryFactice();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      imports: [MesServicesComponent, NoopAnimationsModule],
      providers: [{ provide: SERVICES_PRESTATAIRE_REPOSITORY, useValue: depot }],
    }).overrideComponent(MesServicesComponent, {
      add: { providers: [{ provide: MatSnackBar, useValue: snackBar }] },
    });
    fixture = TestBed.createComponent(MesServicesComponent);
    composant = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('chargement, vide, erreur', () => {
    it('demande les services du compte connecté et annonce le chargement', () => {
      expect(depot.mesServicesAppels.nombre).toBe(1);
      expect(lisible(rendu.querySelector('[role="status"]'))).toContain('Chargement de vos services');
    });

    it('invite à publier un premier service quand la liste est vide', () => {
      depot.mesServicesAppels.repondre([]);
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.ms__vide'))).toContain('Aucun service publié');
      expect(lisible(rendu.querySelector('.ms__sous-titre'))).toBe('Aucun service publié');
      expect(rendu.querySelector('[role="alert"]')).toBeNull();
    });

    it("affiche l'échec du chargement, distinct d'une liste vide, et permet de réessayer", () => {
      depot.mesServicesAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('[role="alert"]'))).toContain('Impossible de charger vos services');
      expect(rendu.querySelector('.ms__vide')).toBeNull();
      rendu.querySelector<HTMLButtonElement>('.ms__reessayer')!.click();
      expect(depot.mesServicesAppels.nombre).toBe(2);
    });
  });

  describe('grille', () => {
    it('affiche une carte par service, aux couleurs de sa catégorie, et le nombre de services', () => {
      depot.mesServicesAppels.repondre([
        unService({ id: 's1', categorie: 'PLOMBERIE', titre: 'Fuites' }),
        unService({ id: 's2', categorie: 'CUISINE', titre: 'Repas de fête' }),
      ]);
      fixture.detectChanges();
      expect(cartes().length).toBe(2);
      expect(cartes()[0].querySelector('.cs')?.classList).toContain('k-cat-plomberie');
      expect(cartes()[1].querySelector('.cs')?.classList).toContain('k-cat-cuisine');
      expect(lisible(rendu.querySelector('.ms__sous-titre'))).toBe('2 services publiés');
    });

    it('accorde le décompte au singulier', () => {
      depot.mesServicesAppels.repondre([unService()]);
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.ms__sous-titre'))).toBe('1 service publié');
    });
  });

  describe('publication', () => {
    beforeEach(() => {
      depot.mesServicesAppels.repondre([]);
      fixture.detectChanges();
    });

    it('le bouton d’ajout est le bouton primaire du design system et ouvre le formulaire', () => {
      expect(rendu.querySelector('.ms__ajouter')?.classList).toContain('k-btn-primary');
      ouvrirFormulaire();
      expect(rendu.querySelector('form.ms__formulaire')).not.toBeNull();
      expect(lisible(rendu.querySelector('.ms__ajouter'))).toContain('Annuler');
    });

    it('propose les douze catégories du backend, avec leur libellé français', () => {
      expect(composant.categories.map((c) => c.code)).toEqual([
        'PLOMBERIE', 'ELECTRICITE', 'JARDINAGE', 'MENAGE', 'GARDIENNAGE', 'COURS_PARTICULIERS',
        'DEMENAGEMENT', 'PEINTURE', 'INFORMATIQUE', 'CUISINE', 'BABY_SITTING', 'AUTRE',
      ]);
      expect(composant.categories[1].libelle).toBe('Électricité');
    });

    it('applique les contraintes du backend : catégorie et titre (3 à 150 caractères) obligatoires', () => {
      ouvrirFormulaire();
      expect(composant.formulaire.invalid).toBeTrue();
      remplir({ categorie: 'JARDINAGE', titre: 'ab' });
      expect(composant.formulaire.controls.titre.hasError('minlength')).toBeTrue();
      remplir({ titre: '   ' });
      expect(composant.formulaire.controls.titre.hasError('vide')).toBeTrue();
      remplir({ titre: 'x'.repeat(151) });
      expect(composant.formulaire.controls.titre.hasError('maxlength')).toBeTrue();
      remplir({ titre: 'Taille de haies' });
      expect(composant.formulaire.valid).toBeTrue();
    });

    it('refuse une description de plus de 1000 caractères et un tarif nul ou négatif', () => {
      ouvrirFormulaire();
      remplir({ categorie: 'JARDINAGE', titre: 'Taille de haies', description: 'x'.repeat(1001) });
      expect(composant.formulaire.controls.description.hasError('maxlength')).toBeTrue();
      remplir({ description: '', tarif: 0 });
      expect(composant.formulaire.controls.tarif.hasError('min')).toBeTrue();
      remplir({ tarif: null });
      expect(composant.formulaire.valid).toBeTrue();
    });

    it("n'envoie rien tant que le formulaire est invalide", () => {
      ouvrirFormulaire();
      composant.publier();
      expect(depot.publierAppels.nombre).toBe(0);
      expect(composant.formulaire.controls.titre.touched).toBeTrue();
    });

    it('publie le service (texte nettoyé, champs vides en null), puis recharge la liste et referme le formulaire', () => {
      ouvrirFormulaire();
      remplir({ categorie: 'JARDINAGE', titre: '  Taille de haies  ', description: '   ', tarif: 3000 });
      rendu.querySelector<HTMLButtonElement>('.ms__publier')!.click();
      expect(depot.publierAppels.parametres()).toEqual([
        { categorie: 'JARDINAGE', titre: 'Taille de haies', description: null, tarif: 3000 },
      ]);
      depot.publierAppels.repondre(undefined);
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('Service publié', 'OK', jasmine.any(Object));
      expect(rendu.querySelector('form.ms__formulaire')).toBeNull();
      expect(depot.mesServicesAppels.nombre).toBe(2);
      depot.mesServicesAppels.repondre([unService({ categorie: 'JARDINAGE', titre: 'Taille de haies' })]);
      fixture.detectChanges();
      expect(cartes().length).toBe(1);
    });

    it('bloque une double publication pendant l’envoi', () => {
      ouvrirFormulaire();
      remplir({ categorie: 'JARDINAGE', titre: 'Taille de haies' });
      composant.publier();
      fixture.detectChanges();
      composant.publier();
      expect(depot.publierAppels.nombre).toBe(1);
      expect(rendu.querySelector<HTMLButtonElement>('.ms__publier')!.disabled).toBeTrue();
    });

    it("garde la saisie et affiche le refus du serveur quand la publication échoue", () => {
      ouvrirFormulaire();
      remplir({ categorie: 'JARDINAGE', titre: 'Taille de haies' });
      composant.publier();
      depot.publierAppels.echouer(new HttpErrorResponse({ status: 400, error: { message: 'Le titre est trop court' } }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('Le titre est trop court', 'OK', jasmine.any(Object));
      expect(composant.formulaire.controls.titre.value).toBe('Taille de haies');
      expect(rendu.querySelector('form.ms__formulaire')).not.toBeNull();
      expect(rendu.querySelector<HTMLButtonElement>('.ms__publier')!.disabled).toBeFalse();
    });
  });
});
