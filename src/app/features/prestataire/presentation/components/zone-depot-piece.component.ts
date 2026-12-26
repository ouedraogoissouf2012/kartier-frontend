import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TEXTES_KYC } from '../libelles-kyc';

let prochainNumero = 0;

/** Le glisser-déposer porte au moins un fichier (et pas seulement du texte ou un lien). */
function porteDesFichiers(evenement: DragEvent): boolean {
  return evenement.dataTransfer?.types.includes('Files') ?? false;
}

/**
 * Zone de choix de la pièce : un vrai bouton (Tab, Entrée, Espace) qui ouvre le sélecteur de fichiers, et sur lequel on
 * peut déposer un fichier. Le champ natif est caché à tous : la zone le remplace. Un seul fichier est retenu (le
 * serveur garde une seule pièce par dossier). Tant qu'elle est affichée, un fichier lâché à côté n'est pas ouvert par
 * le navigateur (la page, et la pièce en cours, seraient quittées). Le contrôle du contenu est l'affaire du préparateur.
 */
@Component({
  selector: 'app-zone-depot-piece',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #zone
      type="button"
      class="zd"
      [class.zd--survol]="survol()"
      [attr.aria-labelledby]="ids.action + ' ' + ids.depot"
      [attr.aria-describedby]="ids.formats"
      (click)="ouvrir()"
      (dragover)="surSurvol($event)"
      (dragleave)="surSortie($event)"
      (drop)="surDepot($event)"
    >
      <span class="zd__icone"><mat-icon aria-hidden="true">upload_file</mat-icon></span>
      <span [id]="ids.action" class="zd__action">{{ textes.zoneAction }}</span>
      <span [id]="ids.depot" class="zd__depot">{{ textes.zoneDepot }}</span>
      <span [id]="ids.formats" class="zd__formats">{{ textes.zoneFormats }}</span>
    </button>
    <input
      #champ
      type="file"
      class="zd__champ"
      tabindex="-1"
      aria-hidden="true"
      [accept]="formatsAcceptes"
      (change)="surChoix($event)"
    />
  `,
  styles: [`
    :host { display: block; }
    .zd {
      appearance: none;
      width: 100%;
      margin: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 28px 16px;
      border: 2px dashed var(--k-on-primary-tint-2);
      border-radius: 18px;
      background: rgba(var(--k-primary-rgb), 0.04);
      color: var(--k-text-strong);
      font: inherit;
      text-align: center;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }
    .zd:hover, .zd--survol { background: rgba(var(--k-primary-rgb), 0.10); border-style: solid; }
    .zd:focus-visible { outline: 3px solid var(--k-primary-500); outline-offset: 3px; }
    .zd__icone {
      width: 52px; height: 52px;
      margin-bottom: 4px;
      border-radius: 16px;
      display: inline-flex; align-items: center; justify-content: center;
      background: rgba(var(--k-primary-rgb), 0.12);
      color: var(--k-on-primary-tint-2);
    }
    .zd__icone mat-icon { font-size: 28px; width: 28px; height: 28px; }
    .zd__action { font-size: 16px; font-weight: 700; color: var(--k-on-primary-tint-2); }
    .zd__depot { font-size: 14px; color: var(--k-text-2); }
    .zd__formats { margin-top: 6px; font-size: 12px; color: var(--k-text-2); overflow-wrap: anywhere; }
    .zd__champ { display: none; }
  `],
})
export class ZoneDepotPieceComponent {
  /** Le fichier choisi ou déposé, tel quel : sa préparation dira s'il convient. */
  @Output() readonly fichierChoisi = new EventEmitter<File>();

  @ViewChild('champ', { static: true }) private champ!: ElementRef<HTMLInputElement>;
  @ViewChild('zone', { static: true }) private zone!: ElementRef<HTMLButtonElement>;

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly textes = TEXTES_KYC;
  /** Types proposés par le sélecteur (le contenu est de toute façon reconnu à ses octets). */
  readonly formatsAcceptes = 'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf';
  readonly survol = signal(false);

  private readonly numero = ++prochainNumero;
  readonly ids = {
    action: `zd-action-${this.numero}`,
    depot: `zd-depot-${this.numero}`,
    formats: `zd-formats-${this.numero}`,
  };

  ouvrir(): void {
    this.champ.nativeElement.click();
  }

  focaliser(): void {
    this.zone.nativeElement.focus();
  }

  surChoix(evenement: Event): void {
    const champ = evenement.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    // Vidé pour qu'un nouveau choix du même fichier soit encore signalé.
    champ.value = '';
    if (fichier !== undefined) {
      this.fichierChoisi.emit(fichier);
    }
  }

  surSurvol(evenement: DragEvent): void {
    if (!porteDesFichiers(evenement)) {
      return;
    }
    evenement.preventDefault();
    evenement.dataTransfer!.dropEffect = 'copy';
    this.survol.set(true);
  }

  surSortie(evenement: DragEvent): void {
    const vers = evenement.relatedTarget;
    if (vers instanceof Node && this.zone.nativeElement.contains(vers)) {
      return;
    }
    this.survol.set(false);
  }

  surDepot(evenement: DragEvent): void {
    this.survol.set(false);
    if (!porteDesFichiers(evenement)) {
      return;
    }
    evenement.preventDefault();
    const fichier = evenement.dataTransfer?.files[0];
    if (fichier !== undefined) {
      this.fichierChoisi.emit(fichier);
    }
  }

  /** Un fichier lâché hors de la zone n'est ni ouvert par le navigateur, ni choisi. */
  @HostListener('window:dragover', ['$event'])
  @HostListener('window:drop', ['$event'])
  protegerLaPage(evenement: DragEvent): void {
    if (!porteDesFichiers(evenement) || (evenement.target instanceof Node && this.hote.nativeElement.contains(evenement.target))) {
      return;
    }
    evenement.preventDefault();
    if (evenement.dataTransfer !== null) {
      evenement.dataTransfer.dropEffect = 'none';
    }
  }
}
