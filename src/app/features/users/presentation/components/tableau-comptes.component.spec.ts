import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { couleurCalculee } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { EN_CHARGEMENT, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { Compte } from '../../domain/models/compte.model';
import { unCompte, unDossierKyc, unTrustScore } from '../../testing/donnees';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { ActionCompte, ExamenDemande, LigneCompte, TableauComptesComponent } from './tableau-comptes.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

@Component({
  standalone: true,
  imports: [TableauComptesComponent],
  template: `
    <div class="cadre" [style.width.px]="largeur">
      <app-tableau-comptes
        [lignes]="lignes"
        [actionsEnCours]="enCours"
        (activation)="activations.push($event)"
        (verification)="verifications.push($event)"
        (examiner)="examens.push($event)"
        (profil)="profils.push($event)"
        (relancerTrustScore)="relances.push($event)"
      ></app-tableau-comptes>
    </div>
  `,
})
class HoteComponent {
  largeur = 1100;
  lignes: readonly LigneCompte[] = [];
  enCours: ReadonlyMap<string, ActionCompte> = new Map();
  activations: Compte[] = [];
  verifications: Compte[] = [];
  examens: ExamenDemande[] = [];
  profils: Compte[] = [];
  relances: string[] = [];
}

describe('TableauComptesComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let hote: HoteComponent;
  let rendu: HTMLElement;

  const awa = unCompte({
    id: 'p1', nom: 'Awa Koné', email: 'awa@exemple.ci', telephone: '+225 07 00 00 01', role: 'PRESTATAIRE',
    verifie: false, createdAt: '2026-12-01T09:00:00',
  });
  const yao = unCompte({ id: 'p2', nom: 'Yao Brou', email: 'yao@exemple.ci', role: 'PRESTATAIRE', verifie: true, actif: false });
  const koffi = unCompte({ id: 'c1', nom: 'Koffi Aka', email: 'koffi@exemple.ci', role: 'CLIENT', createdAt: null });
  const eve = unCompte({ id: 'a1', nom: 'Ève Diallo', email: 'eve@kartier.ci', role: 'ADMIN' });
  const dossierAwa = unDossierKyc({ prestataireId: 'p1', statut: 'PENDING' });

  const LIGNES: readonly LigneCompte[] = [
    { compte: awa, kyc: etatPret(dossierAwa), trustScore: etatPret(unTrustScore({ prestataireId: 'p1', score: 64, couverture: 60 })) },
    { compte: yao, kyc: etatPret(unDossierKyc({ prestataireId: 'p2', statut: 'APPROVED', decideLe: '2026-12-21T08:00:00' })), trustScore: EN_CHARGEMENT },
    { compte: koffi, kyc: null, trustScore: null },
    { compte: eve, kyc: null, trustScore: null },
  ];

  const afficher = (lignes = LIGNES, largeur = 1100): void => {
    hote.lignes = lignes;
    hote.largeur = largeur;
    fixture.detectChanges();
  };
  const ligne = (nom: string): HTMLElement =>
    Array.from(rendu.querySelectorAll<HTMLElement>('tr.tc__ligne')).find((l) => l.querySelector('.tc__nom')?.textContent === nom)!;
  const bouton = (libelle: string): HTMLButtonElement | null => rendu.querySelector<HTMLButtonElement>(`button[aria-label="${libelle}"]`);

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
    afficher();
  });

  afterEach(() => appliquerThemeDeTest(false));

  describe('contenu', () => {
    it('garde la sémantique de tableau : légende, six en-têtes de colonne, une ligne par compte', () => {
      expect(rendu.querySelector('table')?.getAttribute('role')).toBe('table');
      expect(lisible(rendu.querySelector('caption')?.textContent)).toBe('Comptes de la plateforme');
      expect(Array.from(rendu.querySelectorAll('th[role="columnheader"]')).map((th) => lisible(th.textContent))).toEqual([
        'Utilisateur', 'Rôle', 'Pièce d’identité', 'Vérification', 'Trust Score', 'Compte',
      ]);
      expect(rendu.querySelectorAll('tr[role="row"].tc__ligne').length).toBe(4);
      expect(rendu.querySelectorAll('tr.tc__ligne td[role="cell"]').length).toBe(24);
    });

    it('identifie chaque compte : initiales, nom, courriel, téléphone, date d’inscription', () => {
      const l = ligne('Awa Koné');
      expect(lisible(l.querySelector('app-avatar')?.textContent)).toBe('AK');
      expect(lisible(l.querySelector('.tc__courriel')?.textContent)).toBe('awa@exemple.ci');
      expect(lisible(l.querySelector('.tc__telephone')?.textContent)).toBe('+225 07 00 00 01');
      expect(lisible(l.querySelector('.tc__inscription')?.textContent)).toBe('Inscrit le 01/12/2026');
      expect(l.querySelector('.tc__inscription time')?.getAttribute('datetime')).toBe('2026-12-01T09:00:00');
    });

    it('n’affiche ni téléphone ni date d’inscription absents', () => {
      const l = ligne('Koffi Aka');
      expect(l.querySelector('.tc__telephone')).toBeNull();
      expect(l.querySelector('.tc__inscription')).toBeNull();
    });

    it('nomme le rôle de chaque compte, avec sa couleur', () => {
      expect(lisible(ligne('Awa Koné').querySelector('.tc__role')?.textContent)).toBe('Prestataire');
      expect(ligne('Awa Koné').querySelector('.tc__role')?.classList).toContain('tc__role--prestataire');
      expect(ligne('Koffi Aka').querySelector('.tc__role')?.classList).toContain('tc__role--client');
      expect(lisible(ligne('Ève Diallo').querySelector('.tc__role')?.textContent)).toBe('Administrateur');
      expect(ligne('Ève Diallo').querySelector('.tc__role')?.classList).toContain('tc__role--admin');
    });

    it('montre les signaux de confiance des prestataires, et « sans objet » pour les autres comptes', () => {
      expect(lisible(ligne('Awa Koné').querySelector('.tc__c-kyc .bk')?.textContent)).toContain('À examiner');
      expect(lisible(ligne('Awa Koné').querySelector('.tc__c-trust .bt__valeur')?.textContent)).toBe('64');
      expect(lisible(ligne('Yao Brou').querySelector('.tc__c-kyc .bk')?.textContent)).toContain('Validée');
      expect(ligne('Yao Brou').querySelector('.tc__c-trust mat-spinner')).not.toBeNull();
      for (const nom of ['Koffi Aka', 'Ève Diallo']) {
        for (const cellule of ['.tc__c-kyc', '.tc__c-verification', '.tc__c-trust']) {
          const td = ligne(nom).querySelector(cellule)!;
          expect(td.classList).withContext(`${nom} ${cellule}`).toContain('tc__sans-objet');
          expect(lisible(td.querySelector('.tc__masque')?.textContent)).toBe('Sans objet');
          expect(td.querySelector('button')).toBeNull();
        }
      }
    });

    it('dit si le prestataire porte le badge « vérifié »', () => {
      expect(lisible(ligne('Awa Koné').querySelector('.tc__c-verification .tc__etat')?.textContent)).toBe('Non vérifié');
      expect(lisible(ligne('Yao Brou').querySelector('.tc__c-verification .tc__etat')?.textContent)).toBe('verified Vérifié');
    });

    it('dit si le compte est actif ou désactivé ; un administrateur n’est pas modifiable', () => {
      expect(lisible(ligne('Awa Koné').querySelector('.tc__c-compte .tc__etat')?.textContent)).toBe('Actif');
      expect(lisible(ligne('Yao Brou').querySelector('.tc__c-compte .tc__etat')?.textContent)).toBe('block Désactivé');
      expect(ligne('Yao Brou').classList).toContain('tc__ligne--desactivee');
      expect(lisible(ligne('Ève Diallo').querySelector('.tc__protege')?.textContent)).toBe('Non modifiable');
      expect(ligne('Ève Diallo').querySelector('.tc__c-compte button')).toBeNull();
    });
  });

  describe('actions', () => {
    it('propose « Désactiver » sur un compte actif et « Réactiver » sur un compte désactivé', () => {
      expect(lisible(bouton('Désactiver le compte de Awa Koné')?.textContent)).toBe('block Désactiver');
      expect(bouton('Réactiver le compte de Awa Koné')).toBeNull();
      expect(lisible(bouton('Réactiver le compte de Yao Brou')?.textContent)).toBe('check_circle Réactiver');
      expect(bouton('Désactiver le compte de Koffi Aka')).not.toBeNull();
      bouton('Désactiver le compte de Awa Koné')!.click();
      bouton('Réactiver le compte de Yao Brou')!.click();
      expect(hote.activations).toEqual([awa, yao]);
    });

    it('propose d’accorder ou de retirer le badge « vérifié » aux seuls prestataires', () => {
      expect(lisible(bouton('Marquer comme vérifié : Awa Koné')?.textContent)).toBe('Vérifier');
      expect(lisible(bouton('Retirer la vérification de Yao Brou')?.textContent)).toBe('Retirer');
      bouton('Marquer comme vérifié : Awa Koné')!.click();
      expect(hote.verifications).toEqual([awa]);
    });

    it('ne propose l’examen que d’une pièce en attente, et transmet son dossier', () => {
      expect(bouton('Examiner la pièce d’identité de Yao Brou')).toBeNull();
      bouton('Examiner la pièce d’identité de Awa Koné')!.click();
      expect(hote.examens).toEqual([{ compte: awa, dossier: dossierAwa }]);
    });

    it('ne propose pas d’examen tant que le statut de la pièce est inconnu', () => {
      afficher([
        { compte: awa, kyc: EN_CHARGEMENT, trustScore: null },
        { compte: yao, kyc: etatErreur('x'), trustScore: null },
      ]);
      expect(rendu.querySelector('.tc__action--examiner')).toBeNull();
    });

    it('ouvre le profil public d’un prestataire, et d’aucun autre compte', () => {
      expect(bouton('Voir le profil public de Koffi Aka')).toBeNull();
      expect(bouton('Voir le profil public de Ève Diallo')).toBeNull();
      bouton('Voir le profil public de Awa Koné')!.click();
      expect(hote.profils).toEqual([awa]);
    });

    it('relance le calcul d’un Trust Score indisponible', () => {
      afficher([{ compte: awa, kyc: null, trustScore: etatErreur('x') }]);
      bouton('Relancer le calcul du Trust Score de Awa Koné')!.click();
      expect(hote.relances).toEqual(['p1']);
    });

    it('pendant une action, bloque toutes les actions de la ligne et montre laquelle est en cours', () => {
      hote.enCours = new Map([['p1', 'activation']]);
      afficher();
      const l = ligne('Awa Koné');
      expect(l.getAttribute('aria-busy')).toBe('true');
      expect(Array.from(l.querySelectorAll<HTMLButtonElement>('.tc__action')).every((b) => b.disabled)).toBeTrue();
      expect(l.querySelector('.tc__action--danger mat-spinner')).not.toBeNull();
      expect(l.querySelector('.tc__action--secondaire mat-spinner')).toBeNull();
      expect(ligne('Yao Brou').hasAttribute('aria-busy')).toBeFalse();
      expect(bouton('Réactiver le compte de Yao Brou')?.disabled).toBeFalse();
    });

    it('montre la vérification en cours sur son propre bouton', () => {
      hote.enCours = new Map([['p1', 'verification']]);
      afficher();
      expect(ligne('Awa Koné').querySelector('.tc__action--secondaire mat-spinner')).not.toBeNull();
      expect(ligne('Awa Koné').querySelector('.tc__action--danger mat-spinner')).toBeNull();
    });
  });

  describe('disposition', () => {
    const entete = (): HTMLElement => rendu.querySelector<HTMLElement>('thead')!;

    it('est un tableau à colonnes quand la place le permet', () => {
      afficher(LIGNES, 1100);
      expect(getComputedStyle(rendu.querySelector('table')!).display).toBe('table');
      expect(getComputedStyle(entete()).display).toBe('table-header-group');
      expect(getComputedStyle(ligne('Koffi Aka').querySelector('.tc__c-kyc')!).display).toBe('table-cell');
    });

    it('devient une liste de cartes sur un téléphone, sans en-tête visible ni cellule sans objet', () => {
      afficher(LIGNES, 360);
      expect(getComputedStyle(rendu.querySelector('table')!).display).toBe('block');
      expect(entete().getBoundingClientRect().width).toBeLessThanOrEqual(1);
      expect(getComputedStyle(ligne('Awa Koné')).display).toBe('grid');
      expect(getComputedStyle(ligne('Koffi Aka').querySelector('.tc__c-kyc')!).display).toBe('none');
      expect(getComputedStyle(ligne('Awa Koné').querySelector('.tc__c-kyc')!, '::before').content).toBe('"Pièce d’identité"');
    });

    it('bascule en tableau à partir de 920 px de largeur utile', () => {
      afficher(LIGNES, 919);
      expect(getComputedStyle(rendu.querySelector('table')!).display).toBe('block');
      afficher(LIGNES, 920);
      expect(getComputedStyle(rendu.querySelector('table')!).display).toBe('table');
    });

    for (const largeur of [360, 919, 920, 1100]) {
      it(`ne déborde pas horizontalement à ${largeur} px`, () => {
        afficher(LIGNES, largeur);
        const cadre = rendu.querySelector<HTMLElement>('.cadre')!;
        expect(cadre.scrollWidth).toBeLessThanOrEqual(cadre.clientWidth);
        for (const l of Array.from(rendu.querySelectorAll<HTMLElement>('tr.tc__ligne'))) {
          expect(l.getBoundingClientRect().right).toBeLessThanOrEqual(cadre.getBoundingClientRect().right + 0.5);
        }
      });
    }
  });

  describe('couleurs', () => {
    it('teinte l’en-tête du tableau de la couleur de marque du thème', () => {
      afficher(LIGNES, 1100);
      const th = rendu.querySelector<HTMLElement>('th')!;
      appliquerThemeDeTest(false);
      expect(getComputedStyle(th).backgroundColor).toBe('rgba(224, 123, 57, 0.1)');
      expect(getComputedStyle(th).color).toBe(`rgb(129, 63, 24)`);
      appliquerThemeDeTest(true);
      expect(getComputedStyle(th).backgroundColor).toBe('rgba(0, 212, 255, 0.1)');
      expect(getComputedStyle(th).color).toBe('rgb(165, 243, 252)');
    });

    it('éclaire la ligne survolée ou parcourue au clavier', () => {
      afficher(LIGNES, 1100);
      const cellule = ligne('Awa Koné').querySelector<HTMLElement>('td')!;
      cellule.style.transition = 'none';
      expect(getComputedStyle(cellule).backgroundColor).toBe('rgba(0, 0, 0, 0)');
      bouton('Voir le profil public de Awa Koné')!.focus();
      expect(getComputedStyle(cellule).backgroundColor).toBe('rgba(224, 123, 57, 0.05)');
    });

    it('donne au bouton « Examiner » un fond de marque assez foncé pour son libellé', () => {
      appliquerThemeDeTest(false);
      expect(couleurCalculee(getComputedStyle(bouton('Examiner la pièce d’identité de Awa Koné')!).backgroundColor))
        .toEqual(couleurCalculee('var(--k-primary-700)'));
    });

    for (const sombre of [false, true]) {
      for (const largeur of [360, 1100]) {
        it(`garde tous les textes lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'} à ${largeur} px`, () => {
          appliquerThemeDeTest(sombre);
          afficher(LIGNES, largeur);
          const textes = Array.from(rendu.querySelectorAll<HTMLElement>(
            'th, .tc__nom, .tc__courriel, .tc__telephone, .tc__inscription, .tc__role, .tc__etat, .tc__protege, .tc__vide, '
            + '.tc__action .mdc-button__label, .bk, .bk__detail, .bt, .bt__detail, .bt__attente',
          )).filter((e) => e.getBoundingClientRect().width > 1);
          expect(textes.length).toBeGreaterThan(20);
          for (const element of textes) {
            const ratio = contrasteDe(element);
            expect(ratio).withContext(`${element.className} « ${lisible(element.textContent)} » : ${ratio.toFixed(2)}:1`)
              .toBeGreaterThanOrEqual(4.5);
          }
        });
      }
    }
  });
});
