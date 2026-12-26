import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
  inject,
} from '@angular/core';
import { NgIf } from '@angular/common';
import {
  FeatureGroup,
  LayerGroup,
  Map as CarteLeaflet,
  circle,
  control,
  divIcon,
  featureGroup,
  layerGroup,
  map as creerCarte,
  marker,
  tileLayer,
} from 'leaflet/dist/leaflet-src.esm.js';
import { FOND_DE_CARTE, attributionHtml } from '../../../../core/config/fond-de-carte';
import { CENTRE_ABIDJAN } from '../../../../shared/geo/coordonnees';
import { empriseDeZones } from '../../../../shared/geo/emprise';
import { formatNombre } from '../libelles-heatmap';
import { ZoneCarte } from '../zones-carte';

let numero = 0;

/** Zoom de la ville entière quand aucune zone ne permet de cadrer. */
const ZOOM_VILLE = 11;
/** Cadrage : jamais plus près qu'un quartier, même avec une seule petite zone. */
const ZOOM_MAX_CADRAGE = 15;

/**
 * Carte des densités (Leaflet) : une zone circulaire par quartier (centre et rayon du référentiel), teintée selon sa
 * classe de densité, avec son nombre de demandes au centre. Composant de présentation : il dessine les zones reçues,
 * rien d'autre.
 *
 * - Honnêteté : le serveur ne renvoie que des agrégats par quartier, jamais la position des demandes. La carte dessine
 *   donc les ZONES du référentiel (pas un nuage de chaleur interpolé, qui inventerait une répartition à l'intérieur des
 *   quartiers).
 * - Accessibilité : région nommée et décrite (mode d'emploi au clavier, renvoi au tableau, qui porte les mêmes données) ;
 *   chaque quartier est un repère atteignable au clavier, nommé par son quartier et ses demandes, dont le focus, le
 *   survol, le toucher ou Entrée ouvrent l'infobulle de détails ; la couleur n'est jamais seule (nombre affiché,
 *   contour pointillé des zones sans demande, légende à côté).
 * - Sécurité : les textes viennent du serveur (noms de quartiers) : ils sont posés en `textContent`, jamais en HTML.
 * - Le cadrage se fait une fois, à la première réception de zones : changer de filtre ou de période ne déplace pas la
 *   vue que l'administrateur a choisie.
 * - Leaflet tourne hors de la zone Angular (déplacements, survols : aucune détection de changements).
 *
 * Styles sans encapsulation (`carte-densite.component.scss`) : Leaflet crée ses éléments lui-même ; ils portent la
 * feuille de Leaflet et des règles préfixées par `.cd`.
 */
@Component({
  selector: 'app-carte-densite',
  standalone: true,
  imports: [NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './carte-densite.component.scss',
  host: { class: 'cd' },
  template: `
    <div
      #elementCarte
      class="cd__carte"
      role="region"
      aria-roledescription="carte"
      [attr.aria-label]="libelle"
      [attr.aria-describedby]="idModeEmploi"
    ></div>
    <p class="cd__masque" [id]="idModeEmploi">
      Utilisez les flèches pour déplacer la carte, plus et moins pour zoomer, et Tabulation pour parcourir les quartiers.
      Les mêmes données figurent dans le tableau des quartiers.
    </p>
    <p *ngIf="fond === null" class="cd__sans-fond">
      Fond de carte non configuré : les zones sont à leur position, sans plan de la ville.
    </p>
  `,
})
export class CarteDensiteComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) zones: readonly ZoneCarte[] = [];
  /** Nom accessible de la carte. */
  @Input({ required: true }) libelle = '';

  @ViewChild('elementCarte', { static: true }) private readonly elementCarte!: ElementRef<HTMLElement>;

  readonly fond = inject(FOND_DE_CARTE);
  readonly idModeEmploi = `cd-mode-emploi-${++numero}`;
  private readonly ngZone = inject(NgZone);
  private carte: CarteLeaflet | null = null;
  private calque: LayerGroup | null = null;
  private cadree = false;
  private observateur: ResizeObserver | null = null;

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => this.creer());
  }

  ngOnChanges(): void {
    if (this.carte !== null) {
      this.ngZone.runOutsideAngular(() => this.dessiner());
    }
  }

  ngOnDestroy(): void {
    this.observateur?.disconnect();
    this.carte?.remove();
    this.carte = null;
    this.calque = null;
  }

  private creer(): void {
    const element = this.elementCarte.nativeElement;
    const carte = creerCarte(element, {
      zoomControl: false,
      attributionControl: false,
      // La molette fait défiler la page : la carte ne la capture pas (zoom par les boutons, le pincement, le clavier).
      scrollWheelZoom: false,
      keyboard: true,
      // Infobulles et tuiles sans fondu : une infobulle fermée disparaît tout de suite (focus suivant, lecteur d'écran).
      fadeAnimation: false,
      minZoom: 3,
      maxZoom: this.fond?.zoomMax ?? 18,
      zoomSnap: 0.5,
    });
    control.zoom({ zoomInTitle: 'Zoom avant', zoomOutTitle: 'Zoom arrière' }).addTo(carte);
    control
      .attribution({ prefix: '<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>' })
      .addTo(carte);
    if (this.fond !== null) {
      tileLayer(this.fond.urlTuiles, { attribution: attributionHtml(this.fond), maxZoom: this.fond.zoomMax }).addTo(carte);
    }
    // Vue initiale posée tout de suite : une carte sans vue diffère l'ajout de ses calques (Leaflet, `whenReady`).
    carte.setView([CENTRE_ABIDJAN.latitude, CENTRE_ABIDJAN.longitude], ZOOM_VILLE, { animate: false });
    this.calque = layerGroup().addTo(carte);
    this.carte = carte;
    this.dessiner();
    this.observateur = new ResizeObserver(() => carte.invalidateSize());
    this.observateur.observe(element);
  }

  private dessiner(): void {
    const carte = this.carte;
    const calque = this.calque;
    if (carte === null || calque === null) {
      return;
    }
    calque.clearLayers();
    for (const zone of this.zones) {
      this.dessinerZone(zone, calque);
    }
    this.cadrer(carte);
  }

  private dessinerZone(zone: ZoneCarte, calque: LayerGroup): void {
    const centre: [number, number] = [zone.centre.latitude, zone.centre.longitude];
    // Couleurs, épaisseur et opacités viennent de la feuille (jetons du thème) : seule la classe est posée ici.
    const cercle = circle(centre, { radius: zone.rayonKm * 1000, className: `cd__zone cd__zone--t${zone.teinte}` });
    const repere = marker(centre, {
      icon: divIcon({ className: `cd__repere cd__repere--t${zone.teinte}`, html: etiquette(zone.demandes), iconSize: undefined }),
      keyboard: true,
      riseOnHover: true,
    });
    const groupe: FeatureGroup = featureGroup([cercle, repere]).bindTooltip(infobulle(zone.details), {
      direction: 'top',
      offset: [0, -14],
      opacity: 1,
      className: 'cd__infobulle',
    });
    // Nom accessible et touches posés quand l'icône existe (à l'ajout du repère sur la carte, que Leaflet peut différer).
    repere.on('add', () => {
      const icone = repere.getElement();
      if (icone === undefined) {
        return;
      }
      icone.setAttribute('aria-label', zone.nom);
      icone.addEventListener('keydown', (evenement: KeyboardEvent) => {
        if (evenement.key === 'Enter' || evenement.key === ' ') {
          evenement.preventDefault();
          groupe.openTooltip(centre);
        }
      });
    });
    groupe.addTo(calque);
  }

  /** Cadre la carte sur les zones, une seule fois (sans zone, la vue initiale sur la ville reste). */
  private cadrer(carte: CarteLeaflet): void {
    if (this.cadree) {
      return;
    }
    const emprise = empriseDeZones(this.zones);
    if (emprise === null) {
      return; // la vue initiale (la ville) reste
    }
    carte.fitBounds(
      [
        [emprise.sud, emprise.ouest],
        [emprise.nord, emprise.est],
      ],
      { padding: [16, 16], maxZoom: ZOOM_MAX_CADRAGE, animate: false },
    );
    this.cadree = true;
  }
}

/** Étiquette du centre d'une zone : son nombre de demandes (texte). */
function etiquette(demandes: number): HTMLElement {
  const element = document.createElement('span');
  element.className = 'cd__etiquette';
  element.textContent = formatNombre(demandes);
  return element;
}

/** Contenu de l'infobulle : une ligne par détail, en texte (les noms viennent du serveur). */
function infobulle(details: readonly string[]): HTMLElement {
  const contenu = document.createElement('div');
  contenu.className = 'cd__details';
  details.forEach((texte, i) => {
    const ligne = document.createElement(i === 0 ? 'strong' : 'span');
    ligne.className = 'cd__detail';
    ligne.textContent = texte;
    contenu.appendChild(ligne);
  });
  return contenu;
}
