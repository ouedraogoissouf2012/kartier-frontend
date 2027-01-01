import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { EchecKyc } from '../../domain/models/echec-kyc.model';
import { EchecPiece } from '../../domain/models/piece-identite.model';
import { PREPARATEUR_PIECE, VERIFICATION_IDENTITE_REPOSITORY } from '../../domain/repositories/prestataire.repositories';
import { PreparateurPieceFactice, VerificationIdentiteRepositoryFactice } from '../../testing/depots-factices';
import {
  MOTIF_REFUS,
  unDossierEnAttente,
  unDossierKyc,
  unDossierRefuse,
  unDossierValide,
  unePiecePreparee,
} from '../../testing/donnees';
import { ZoneDepotPieceComponent } from '../components/zone-depot-piece.component';
import { VerificationIdentiteComponent } from './verification-identite.component';

const unFichier = (nom = 'cni.jpg'): File => new File([new Uint8Array([0xff, 0xd8, 0xff])], nom, { type: 'image/jpeg' });

describe('VerificationIdentiteComponent', () => {
  let fixture: ComponentFixture<VerificationIdentiteComponent>;
  let rendu: HTMLElement;
  let depot: VerificationIdentiteRepositoryFactice;
  let preparateur: PreparateurPieceFactice;

  const texte = (selecteur: string): string => rendu.querySelector(selecteur)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const element = <T extends HTMLElement = HTMLElement>(selecteur: string): T | null => rendu.querySelector<T>(selecteur);
  const rafraichir = (): void => fixture.detectChanges();
  const afficherDossier = (dossier = unDossierKyc()): void => {
    depot.monDossierAppels.repondre(dossier);
    rafraichir();
  };
  const choisir = (fichier = unFichier()): void => {
    fixture.debugElement.query((d) => d.componentInstance instanceof ZoneDepotPieceComponent)
      .componentInstance.fichierChoisi.emit(fichier);
    rafraichir();
  };
  const piecePrete = (dossier = unDossierKyc(), piece = unePiecePreparee()): void => {
    afficherDossier(dossier);
    choisir();
    preparateur.preparerAppels.repondre(piece);
    rafraichir();
  };
  const envoyer = (): void => {
    element<HTMLButtonElement>('button.vi__envoyer')!.click();
    rafraichir();
  };

  beforeEach(() => {
    depot = new VerificationIdentiteRepositoryFactice();
    preparateur = new PreparateurPieceFactice();
    TestBed.configureTestingModule({
      imports: [VerificationIdentiteComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: VERIFICATION_IDENTITE_REPOSITORY, useValue: depot },
        { provide: PREPARATEUR_PIECE, useValue: preparateur },
      ],
    });
    fixture = TestBed.createComponent(VerificationIdentiteComponent);
    rendu = fixture.nativeElement;
    rafraichir();
  });

  afterEach(() => appliquerThemeDeTest(false));

  describe('dossier', () => {
    it('titre la page, ramène au profil, et annonce le chargement du dossier', () => {
      expect(texte('h1')).toBe('Vérification d’identité');
      expect(element<HTMLAnchorElement>('a.vi__retour')?.getAttribute('href')).toBe('/prestataire/profil');
      expect(depot.monDossierAppels.nombre).toBe(1);
      expect(texte('.vi__attente[role="status"]')).toBe('Chargement de votre vérification d’identité…');
      expect(element('app-carte-statut-kyc')).toBeNull();
    });

    it('rien soumis : montre le statut et propose la zone de dépôt, avec conseils et confidentialité', () => {
      afficherDossier(unDossierKyc());
      expect(texte('app-carte-statut-kyc h2')).toBe('Identité non vérifiée');
      expect(texte('.vi__piece h2')).toBe('Votre pièce d’identité');
      expect(texte('.vi__texte')).toContain('le recto de votre carte nationale d’identité');
      expect(texte('.vi__confidentialite')).toContain('retire des photos leur position et leurs autres métadonnées');
      expect(element('app-zone-depot-piece')).not.toBeNull();
    });

    it('après un refus : montre le motif et propose d’envoyer une nouvelle pièce', () => {
      afficherDossier(unDossierRefuse());
      expect(texte('app-carte-statut-kyc h2')).toBe('Pièce refusée');
      expect(element('.cs__motif-texte')?.textContent).toBe(MOTIF_REFUS);
      expect(element('app-zone-depot-piece')).not.toBeNull();
    });

    it('pendant l’examen et après validation : statut seul, aucun envoi proposé', () => {
      for (const dossier of [unDossierEnAttente(), unDossierValide()]) {
        fixture = TestBed.createComponent(VerificationIdentiteComponent);
        rendu = fixture.nativeElement;
        rafraichir();
        afficherDossier(dossier);
        expect(element('app-carte-statut-kyc')).withContext(dossier.statut).not.toBeNull();
        expect(element('.vi__piece')).withContext(dossier.statut).toBeNull();
      }
    });

    it('dit un échec de lecture et propose de réessayer quand cela peut servir', () => {
      depot.monDossierAppels.echouer(new EchecKyc('HORS_LIGNE'));
      rafraichir();
      expect(texte('.vi__erreur[role="alert"] h2')).toBe('Pas de connexion');
      expect(texte('.vi__erreur-message')).toBe('Vérifiez votre connexion, puis réessayez.');
      element<HTMLButtonElement>('button.vi__reessayer')!.click();
      rafraichir();
      expect(depot.monDossierAppels.nombre).toBe(2);
      afficherDossier();
      expect(element('.vi__erreur')).toBeNull();
    });

    it('réserve la page aux prestataires (403) sans proposer de réessayer', () => {
      depot.monDossierAppels.echouer(new EchecKyc('ACCES_REFUSE'));
      rafraichir();
      expect(texte('.vi__erreur h2')).toBe('Réservé aux prestataires');
      expect(element('button.vi__reessayer')).toBeNull();
    });
  });

  describe('choix de la pièce', () => {
    it('annonce la préparation, puis montre l’aperçu, annonce la pièce prête et met le focus sur l’envoi', fakeAsync(() => {
      afficherDossier();
      choisir();
      expect(texte('.vi__preparation')).toBe('Préparation de la pièce…');
      expect(texte('.vi__masque[role="status"]')).toBe('Préparation de la pièce…');
      preparateur.preparerAppels.repondre(unePiecePreparee());
      rafraichir();
      flush();
      expect(element('app-apercu-piece')).not.toBeNull();
      expect(texte('.vi__masque')).toBe('Pièce prête : vérifiez l’aperçu, puis envoyez-la.');
      expect(texte('button.vi__envoyer')).toBe('send Envoyer la pièce');
      expect(document.activeElement).toBe(element('button.vi__envoyer'));
    }));

    it('explique un fichier refusé, sous la zone, et y ramène le focus', fakeAsync(() => {
      afficherDossier();
      choisir();
      preparateur.preparerAppels.echouer(new EchecPiece('DEFINITION_TROP_GRANDE', 64));
      rafraichir();
      flush();
      expect(texte('.vi__echec[role="alert"] .vi__echec-texte')).toBe(
        'Cette photo est en trop haute définition (64 Mpx). Réduisez-la, ou choisissez-en une autre.',
      );
      expect(document.activeElement).toBe(element('button.zd'));
    }));

    it('retire la pièce et ramène le focus sur la zone de dépôt', fakeAsync(() => {
      piecePrete();
      flush();
      element<HTMLButtonElement>('button.vi__retirer')!.click();
      rafraichir();
      flush();
      expect(element('app-apercu-piece')).toBeNull();
      expect(document.activeElement).toBe(element('button.zd'));
    }));
  });

  describe('envoi', () => {
    it('montre la progression, d’abord indéterminée, puis en pourcentage', () => {
      piecePrete();
      envoyer();
      expect(depot.envoyerAppels.nombre).toBe(1);
      expect(element('mat-progress-bar')?.getAttribute('mode')).toBe('indeterminate');
      expect(element('mat-progress-bar')?.getAttribute('aria-label')).toBe('Progression de l’envoi');
      expect(texte('.vi__progression-texte')).toBe('Envoi en cours…');
      expect(texte('.vi__masque')).toBe('Envoi en cours…');
      depot.envoyerAppels.emettre({ type: 'progression', part: 0.4 });
      rafraichir();
      expect(element('mat-progress-bar')?.getAttribute('mode')).toBe('determinate');
      expect(element('mat-progress-bar')?.getAttribute('aria-valuenow')).toBe('40');
      expect(texte('.vi__progression-texte')).toBe('Envoi en cours : 40 %');
      expect(texte('.vi__masque')).withContext('pas d’annonce à chaque pourcentage').toBe('Envoi en cours…');
    });

    it('garde les boutons focalisables mais inactifs pendant l’envoi', () => {
      piecePrete();
      envoyer();
      for (const selecteur of ['button.vi__retirer', 'button.vi__envoyer']) {
        expect(element(selecteur)?.getAttribute('aria-disabled')).withContext(selecteur).toBe('true');
        expect(element<HTMLButtonElement>(selecteur)?.disabled).withContext(selecteur).toBeFalse();
      }
      element<HTMLButtonElement>('button.vi__envoyer')!.click();
      element<HTMLButtonElement>('button.vi__retirer')!.click();
      rafraichir();
      expect(depot.envoyerAppels.nombre).toBe(1);
      expect(element('app-apercu-piece')).not.toBeNull();
    });

    it('après l’envoi : dossier en attente, annonce de succès et focus sur le statut', fakeAsync(() => {
      piecePrete();
      flush();
      envoyer();
      depot.envoyerAppels.repondre({ type: 'enregistree', dossier: unDossierEnAttente() });
      rafraichir();
      flush();
      expect(element('.vi__piece')).toBeNull();
      expect(texte('app-carte-statut-kyc h2')).toBe('Vérification en cours');
      expect(texte('.vi__annonce[role="status"] .vi__bandeau--succes .vi__bandeau-texte')).toBe(
        'Pièce envoyée : elle sera examinée par l’équipe Kartier.',
      );
      expect(document.activeElement).toBe(element('app-carte-statut-kyc h2'));
    }));

    it('refus 409 : montre le dossier relu et annonce le motif du serveur', fakeAsync(() => {
      piecePrete();
      flush();
      envoyer();
      depot.envoyerAppels.echouer(new EchecKyc('CONFLIT', 'Votre identité est déjà vérifiée : aucune nouvelle pièce n’est nécessaire'));
      depot.monDossierAppels.repondre(unDossierValide());
      rafraichir();
      flush();
      expect(texte('app-carte-statut-kyc h2')).toBe('Identité vérifiée');
      expect(texte('.vi__bandeau--attention .vi__bandeau-texte')).toBe(
        'Votre identité est déjà vérifiée : aucune nouvelle pièce n’est nécessaire',
      );
      expect(element('.vi__piece')).toBeNull();
    }));

    it('échec réseau : dit la cause et propose de réessayer l’envoi de la même pièce', () => {
      const piece = unePiecePreparee();
      piecePrete(unDossierKyc(), piece);
      envoyer();
      depot.envoyerAppels.echouer(new EchecKyc('HORS_LIGNE'));
      rafraichir();
      expect(texte('.vi__echec[role="alert"] .vi__echec-texte')).toBe(
        'Pas de connexion : la pièce n’est pas partie. Vérifiez votre connexion, puis réessayez.',
      );
      expect(texte('button.vi__envoyer')).toBe('send Réessayer l’envoi');
      envoyer();
      expect(depot.envoyerAppels.parametres()).toEqual([piece]);
    });

    it('pièce refusée par le serveur (400) : son motif, pas de renvoi tel quel, focus sur le retrait', fakeAsync(() => {
      piecePrete();
      flush();
      envoyer();
      depot.envoyerAppels.echouer(new EchecKyc('PIECE_REFUSEE', 'Format non accepté : la pièce d’identité doit être une image JPEG ou PNG, ou un PDF'));
      rafraichir();
      flush();
      expect(texte('.vi__echec-texte')).toBe('Format non accepté : la pièce d’identité doit être une image JPEG ou PNG, ou un PDF');
      expect(element('button.vi__envoyer')).toBeNull();
      expect(document.activeElement).toBe(element('button.vi__retirer'));
    }));
  });

  describe('vie privée', () => {
    it('n’écrit rien dans le stockage du navigateur ni dans la console, du choix à l’envoi', fakeAsync(() => {
      const ecritures = spyOn(Storage.prototype, 'setItem').and.callThrough();
      const consoles = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => spyOn(console, m));
      piecePrete(unDossierRefuse());
      envoyer();
      depot.envoyerAppels.emettre({ type: 'progression', part: 0.5 });
      depot.envoyerAppels.echouer(new EchecKyc('HORS_LIGNE'));
      rafraichir();
      envoyer();
      depot.envoyerAppels.repondre({ type: 'enregistree', dossier: unDossierEnAttente() });
      rafraichir();
      flush();
      expect(ecritures).not.toHaveBeenCalled();
      for (const espion of consoles) {
        expect(espion).not.toHaveBeenCalled();
      }
    }));
  });

  describe('affichage', () => {
    for (const sombre of [false, true]) {
      it(`reste lisible (AA) en thème ${sombre ? 'sombre' : 'clair'} : titres, conseils, échecs, progression, annonces`, () => {
        appliquerThemeDeTest(sombre);
        piecePrete();
        envoyer();
        depot.envoyerAppels.echouer(new EchecKyc('HORS_LIGNE'));
        rafraichir();
        envoyer();
        depot.envoyerAppels.emettre({ type: 'progression', part: 0.5 });
        rafraichir();
        const verifier = (liste: string[]): void => {
          for (const selecteur of liste) {
            const cible = element(selecteur);
            expect(cible).withContext(`${selecteur} affiché`).not.toBeNull();
            if (cible !== null) {
              const ratio = contrasteDe(cible);
              expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
            }
          }
        };
        verifier(['h1', '.vi__intro', 'a.vi__retour', '.vi__piece h2', '.vi__texte', '.vi__confidentialite span',
          '.vi__progression-texte']);
        depot.envoyerAppels.repondre({ type: 'enregistree', dossier: unDossierEnAttente() });
        rafraichir();
        verifier(['.vi__bandeau--succes']);
      });

      it(`garde lisible l’annonce d’un refus 409 en thème ${sombre ? 'sombre' : 'clair'}`, () => {
        appliquerThemeDeTest(sombre);
        piecePrete();
        envoyer();
        depot.envoyerAppels.echouer(new EchecKyc('CONFLIT'));
        depot.monDossierAppels.repondre(unDossierEnAttente());
        rafraichir();
        expect(contrasteDe(element('.vi__bandeau--attention')!)).toBeGreaterThanOrEqual(4.5);
      });

      it(`garde lisibles l’échec de lecture et un fichier refusé en thème ${sombre ? 'sombre' : 'clair'}`, () => {
        appliquerThemeDeTest(sombre);
        depot.monDossierAppels.echouer(new EchecKyc('INCONNUE'));
        rafraichir();
        for (const selecteur of ['.vi__erreur-titre', '.vi__erreur-message']) {
          expect(contrasteDe(element(selecteur)!)).withContext(selecteur).toBeGreaterThanOrEqual(4.5);
        }
        element<HTMLButtonElement>('button.vi__reessayer')!.click();
        afficherDossier();
        choisir();
        preparateur.preparerAppels.echouer(new EchecPiece('FORMAT_NON_ACCEPTE'));
        rafraichir();
        expect(contrasteDe(element('.vi__echec-texte')!)).toBeGreaterThanOrEqual(4.5);
      });
    }

    it('ne déborde pas à 390 px, même avec un nom de fichier et un motif très longs', () => {
      @Component({
        standalone: true,
        imports: [VerificationIdentiteComponent],
        template: '<div style="width: 390px"><app-verification-identite></app-verification-identite></div>',
      })
      class Etroit {}
      const etroit = TestBed.createComponent(Etroit);
      etroit.detectChanges();
      depot.monDossierAppels.repondre(unDossierRefuse({ motifRefus: `${'Photo-illisible-'.repeat(30)} fin` }), 1);
      etroit.detectChanges();
      const zone = etroit.debugElement.query((d) => d.componentInstance instanceof ZoneDepotPieceComponent);
      zone.componentInstance.fichierChoisi.emit(unFichier());
      etroit.detectChanges();
      preparateur.preparerAppels.repondre(unePiecePreparee({ nomOrigine: `${'carte-nationale-identite-'.repeat(10)}.jpg` }));
      etroit.detectChanges();
      const page = (etroit.nativeElement as HTMLElement).querySelector<HTMLElement>('.vi')!;
      expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
      for (const bloc of Array.from(page.querySelectorAll<HTMLElement>('.cs, .vi__piece, .ap, .zd, .vi__actions'))) {
        expect(bloc.getBoundingClientRect().right).withContext(bloc.className).toBeLessThanOrEqual(page.getBoundingClientRect().right + 0.5);
      }
    });
  });
});

describe('VerificationIdentiteComponent sous la route de l’espace prestataire', () => {
  it('trouve ses ports dans les fournisseurs de la route, comme dans l’application', async () => {
    const depot = new VerificationIdentiteRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([
          {
            path: 'prestataire',
            providers: [
              { provide: VERIFICATION_IDENTITE_REPOSITORY, useValue: depot },
              { provide: PREPARATEUR_PIECE, useValue: new PreparateurPieceFactice() },
            ],
            children: [{ path: 'profil/verification-identite', component: VerificationIdentiteComponent }],
          },
        ]),
      ],
    });
    const harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/prestataire/profil/verification-identite', VerificationIdentiteComponent);
    expect(depot.monDossierAppels.nombre).toBe(1);
    depot.monDossierAppels.repondre(unDossierKyc());
    harnais.detectChanges();
    expect(harnais.routeNativeElement?.querySelector('app-zone-depot-piece')).not.toBeNull();
  });
});
