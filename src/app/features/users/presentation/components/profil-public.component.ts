import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { libelleTarif } from '../../../../shared/format/montant-fcfa';
import { Compte } from '../../domain/models/compte.model';
import { ProfilPublic, ServicePublie, libelleNote, servicesDisponiblesDabord } from '../../domain/models/profil-public.model';
import { PROFILS_PUBLICS_REPOSITORY } from '../../domain/repositories/utilisateurs.repositories';

/** Ce que la page transmet à la boîte du profil public. */
export interface DonneesProfilPublic {
  readonly compte: Compte;
}

/**
 * Profil public d'un prestataire, tel que les clients le voient (quartier, note, services), consulté depuis
 * l'annuaire. Lecture seule.
 */
@Component({
  selector: 'app-profil-public',
  standalone: true,
  imports: [NgFor, NgIf, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="pp__titre">Profil public de {{ donnees.compte.nom }}</h2>
    <mat-dialog-content class="pp__contenu">
      <div *ngIf="etat().statut === 'chargement'" class="pp__attente" role="status">
        <mat-spinner diameter="32"></mat-spinner>
        <span>Chargement du profil…</span>
      </div>

      <div *ngIf="etat().statut === 'erreur'" class="pp__erreur" role="alert">
        <p>{{ messageErreur() }}</p>
        <button mat-stroked-button type="button" class="pp__reessayer" (click)="charger()">Réessayer</button>
      </div>

      <ng-container *ngIf="profil() as p">
        <dl class="pp__faits">
          <div class="pp__fait">
            <dt><mat-icon aria-hidden="true">place</mat-icon><span>Quartier</span></dt>
            <dd>{{ p.quartierNom ?? 'Non renseigné' }}</dd>
          </div>
          <div class="pp__fait">
            <dt><mat-icon aria-hidden="true">star</mat-icon><span>Note des clients</span></dt>
            <dd>{{ note(p) }}</dd>
          </div>
        </dl>

        <h3 class="pp__sous-titre">Services publiés ({{ p.services.length }})</h3>
        <p *ngIf="p.services.length === 0" class="pp__vide">Aucun service publié.</p>
        <ul *ngIf="p.services.length > 0" class="pp__services">
          <li *ngFor="let s of services(p)" [class]="'pp__service ' + categorie(s).classe">
            <span class="pp__emoji" aria-hidden="true">{{ categorie(s).emoji }}</span>
            <span class="pp__service-texte">
              <span class="pp__service-titre">{{ s.titre }}</span>
              <span class="pp__service-detail">{{ categorie(s).libelle }} · {{ tarif(s) }}</span>
            </span>
            <span class="k-chip pp__dispo" [class.pp__dispo--non]="!s.disponible">{{ s.disponible ? 'Disponible' : 'Indisponible' }}</span>
          </li>
        </ul>
      </ng-container>
    </mat-dialog-content>
    <mat-dialog-actions align="end" class="pp__actions">
      <button mat-button type="button" class="pp__fermer" mat-dialog-close cdkFocusInitial>Fermer</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .pp__titre { color: var(--k-text-strong); }
    .pp__contenu { display: flex; flex-direction: column; gap: 12px; }
    .pp__attente, .pp__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 24px 8px; text-align: center;
      font-size: 14px; color: var(--k-text-2);
    }
    .pp__erreur { color: var(--k-danger-strong); }
    .pp__erreur p { margin: 0; }
    .pp__faits { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 8px; margin: 0; }
    .pp__fait { padding: 10px 12px; border-radius: 12px; background: var(--k-fill); }
    .pp__fait dt { display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: var(--k-text-2); }
    .pp__fait dt mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .pp__fait dd { margin: 4px 0 0; font-size: 14px; font-weight: 600; color: var(--k-text-strong); }
    .pp__sous-titre { margin: 4px 0 0; font-size: 14px; font-weight: 700; color: var(--k-text-strong); }
    .pp__vide { margin: 0; font-size: 14px; color: var(--k-text-2); }
    .pp__services { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .pp__service {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 12px; border-radius: 12px; border: 1px solid var(--k-card-border);
    }
    .pp__emoji {
      width: 36px; height: 36px; flex-shrink: 0; border-radius: 10px;
      display: flex; align-items: center; justify-content: center; font-size: 18px; background: var(--k-cat-bg);
    }
    .pp__service-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .pp__service-titre { font-size: 14px; font-weight: 600; color: var(--k-text-strong); overflow-wrap: anywhere; }
    .pp__service-detail { font-size: 12px; color: var(--k-text-2); }
    .pp__dispo { flex-shrink: 0; padding: 2px 10px; font-size: 11px; background: var(--k-success-bg); color: var(--k-success-text); }
    .pp__dispo--non { background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .pp__actions { --mat-dialog-actions-padding: 8px 24px 20px; }
    .pp__fermer { --mdc-text-button-label-text-color: var(--k-text-2); }
    .pp__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
  `],
})
export class ProfilPublicComponent implements OnInit {
  readonly donnees = inject<DonneesProfilPublic>(MAT_DIALOG_DATA);
  private readonly depot = inject(PROFILS_PUBLICS_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);

  readonly etat = signal<EtatChargement<ProfilPublic>>(EN_CHARGEMENT);
  readonly profil = computed(() => {
    const etat = this.etat();
    return etat.statut === 'pret' ? etat.donnees : null;
  });
  readonly messageErreur = computed(() => {
    const etat = this.etat();
    return etat.statut === 'erreur' ? etat.message : '';
  });

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.etat.set(EN_CHARGEMENT);
    this.depot
      .profil(this.donnees.compte.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profil) => this.etat.set(etatPret(profil)),
        error: (erreur: unknown) => this.etat.set(etatErreur(messageErreurHttp(erreur, 'Le profil n’a pas pu être chargé.'))),
      });
  }

  note(profil: ProfilPublic): string {
    return libelleNote(profil);
  }

  services(profil: ProfilPublic): readonly ServicePublie[] {
    return servicesDisponiblesDabord(profil);
  }

  categorie(service: ServicePublie): PresentationCategorie {
    return presentationCategorie(service.categorie);
  }

  tarif(service: ServicePublie): string {
    return libelleTarif(service.tarif);
  }
}
