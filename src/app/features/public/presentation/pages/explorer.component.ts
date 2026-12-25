import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatRippleModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../../../environments/environment';
import { ThemeToggleComponent } from '../../../../core/theme/theme-toggle.component';

interface ServiceCard {
  categorie: string;
  titre: string;
  description: string;
  tarif: number;
  prestataireNom: string;
  note?: number;
  avis?: number;
  gradient?: string;
}

interface CategoryItem {
  label: string;
  emoji: string;
  bg: string;
}

@Component({
  selector: 'app-explorer',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatIconModule, MatButtonModule, MatRippleModule, MatProgressSpinnerModule, ThemeToggleComponent,
  ],
  template: `
    <!-- ═══════════════ NAVBAR ═══════════════ -->
    <nav class="k-nav" [class.k-nav--scrolled]="scrolled">
      <div class="k-wrap k-nav__inner">
        <a routerLink="/explorer" class="k-nav__brand">
          <div class="k-nav__logo-box">
            <mat-icon>location_city</mat-icon>
          </div>
          <span class="k-nav__name">Kartier</span>
        </a>

        <div class="k-nav__links">
          <a class="k-nav__link" (click)="scrollTo('services')">Services</a>
          <a class="k-nav__link" (click)="scrollTo('comment')">Comment ça marche</a>
          <a class="k-nav__link" (click)="scrollTo('prestataires')">Prestataires</a>
        </div>

        <div class="k-nav__ctas">
          <app-theme-toggle class="k-nav__theme"></app-theme-toggle>
          <a routerLink="/auth/login" class="k-nav__login">Se connecter</a>
          <a routerLink="/auth/register" class="k-nav__register">Devenir pro</a>
        </div>
      </div>
    </nav>

    <!-- ═══════════════ HERO ═══════════════ -->
    <section class="k-hero">

      <!-- Background layers -->
      <div class="k-hero__mesh"></div>
      <div class="k-hero__orb k-hero__orb--1"></div>
      <div class="k-hero__orb k-hero__orb--2"></div>
      <div class="k-hero__orb k-hero__orb--3"></div>
      <div class="k-hero__grid"></div>

      <div class="k-wrap k-hero__layout">

        <!-- Left column -->
        <div class="k-hero__left">
          <div class="k-hero__pill">
            <span class="k-pill-dot"></span>
            Abidjan · Côte d'Ivoire
          </div>

          <h1 class="k-hero__h1">
            <span class="k-hero__h1-light">Trouvez le bon</span>
            <span class="k-hero__h1-big">prestataire</span>
            <span class="k-hero__h1-light">près de chez vous.</span>
          </h1>

          <p class="k-hero__sub">
            Plombiers, électriciens, agents de ménage, jardiniers —
            des professionnels vérifiés, disponibles rapidement.
          </p>

          <!-- Search -->
          <div class="k-search">
            <div class="k-search__field">
              <mat-icon class="k-search__ico">search</mat-icon>
              <input
                class="k-search__input"
                type="text"
                [(ngModel)]="searchTerm"
                (ngModelChange)="filterServices()"
                placeholder="Que cherchez-vous ?"
              />
            </div>
            <div class="k-search__divider"></div>
            <button class="k-search__loc" disabled>
              <mat-icon>location_on</mat-icon>
              Abidjan
            </button>
            <button class="k-search__submit" (click)="scrollTo('services')">
              Rechercher
            </button>
          </div>

          <!-- Trust row -->
          <div class="k-trust">
            <div class="k-trust__avatars">
              <div class="k-trust__ava" style="background:#E07B39">A</div>
              <div class="k-trust__ava" style="background:#2563EB">K</div>
              <div class="k-trust__ava" style="background:#7C3AED">F</div>
              <div class="k-trust__ava" style="background:#059669">B</div>
              <div class="k-trust__ava" style="background:#DC2626">I</div>
            </div>
            <div class="k-trust__text">
              <strong>200+</strong> prestataires vérifiés
              <span class="k-trust__stars">★★★★★</span>
              <strong>4.8</strong>
            </div>
          </div>
        </div>

        <!-- Right column — floating UI mock -->
        <div class="k-hero__right" aria-hidden="true">
          <div class="k-mockup">

            <!-- Floating card 1 -->
            <div class="k-mock-card k-mock-card--1">
              <div class="k-mock-card__cover" style="background: linear-gradient(135deg,#1A1A2E,#3D2D5E)">
                <span class="k-mock-badge">Disponible</span>
              </div>
              <div class="k-mock-card__body">
                <div class="k-mock-row">
                  <span class="k-mock-tag">Plomberie</span>
                  <span class="k-mock-price">5 000 F/h</span>
                </div>
                <p class="k-mock-title">Réparation robinets & canalisations</p>
                <div class="k-mock-footer">
                  <div class="k-mock-ava" style="background:#E07B39">A</div>
                  <span class="k-mock-name">Ama Mensah</span>
                  <span class="k-mock-stars">★ 4.8</span>
                </div>
              </div>
            </div>

            <!-- Floating card 2 -->
            <div class="k-mock-card k-mock-card--2">
              <div class="k-mock-card__cover" style="background: linear-gradient(135deg,#1A2E1A,#1A4A2A)">
                <span class="k-mock-badge">Disponible</span>
              </div>
              <div class="k-mock-card__body">
                <div class="k-mock-row">
                  <span class="k-mock-tag">Ménage</span>
                  <span class="k-mock-price">12 000 F/h</span>
                </div>
                <p class="k-mock-title">Nettoyage complet appartement</p>
                <div class="k-mock-footer">
                  <div class="k-mock-ava" style="background:#059669">F</div>
                  <span class="k-mock-name">Fatou Koné</span>
                  <span class="k-mock-stars">★ 4.7</span>
                </div>
              </div>
            </div>

            <!-- Floating badge — rating -->
            <div class="k-float-badge k-float-badge--rating">
              <span style="font-size:18px">⭐</span>
              <div>
                <strong>4.8/5</strong>
                <small>1 200+ services</small>
              </div>
            </div>

            <!-- Floating badge — verified -->
            <div class="k-float-badge k-float-badge--check">
              <mat-icon class="k-float-badge__ico">verified</mat-icon>
              <span>Pros vérifiés</span>
            </div>

          </div>
        </div>

      </div>

      <!-- Bottom wave -->
      <div class="k-hero__wave">
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,80 C240,0 480,80 720,40 C960,0 1200,80 1440,40 L1440,80 Z" />
        </svg>
      </div>
    </section>

    <!-- ═══════════════ STATS STRIP ═══════════════ -->
    <section class="k-stats-strip">
      <div class="k-wrap k-stats-strip__inner">
        <div class="k-stat-item">
          <span class="k-stat-item__val">200+</span>
          <span class="k-stat-item__lbl">Prestataires actifs</span>
        </div>
        <div class="k-stat-item__sep"></div>
        <div class="k-stat-item">
          <span class="k-stat-item__val">1 200+</span>
          <span class="k-stat-item__lbl">Services réalisés</span>
        </div>
        <div class="k-stat-item__sep"></div>
        <div class="k-stat-item">
          <span class="k-stat-item__val">4.8★</span>
          <span class="k-stat-item__lbl">Note moyenne</span>
        </div>
        <div class="k-stat-item__sep"></div>
        <div class="k-stat-item">
          <span class="k-stat-item__val">10</span>
          <span class="k-stat-item__lbl">Quartiers couverts</span>
        </div>
      </div>
    </section>

    <!-- ═══════════════ CATÉGORIES ═══════════════ -->
    <section class="k-section k-cats-section">
      <div class="k-wrap">
        <div class="k-section__head">
          <div>
            <p class="k-eyebrow">Catégories</p>
            <h2 class="k-section__title">Quel service cherchez-vous ?</h2>
          </div>
        </div>

        <!-- Pill tabs -->
        <div class="k-tabs" role="tablist">
          <button
            *ngFor="let cat of categories"
            class="k-tab"
            role="tab"
            [class.k-tab--active]="activeCategory === cat.label"
            (click)="selectCategory(cat.label)"
            matRipple [matRippleColor]="'rgba(var(--k-vitrine-ink-rgb), 0.08)'"
          >
            <span class="k-tab__emoji">{{ cat.emoji }}</span>
            {{ cat.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- ═══════════════ SERVICES ═══════════════ -->
    <section class="k-section k-svc-section" id="services">
      <div class="k-wrap">

        <div class="k-section__head">
          <div>
            <p class="k-eyebrow">Découvrir</p>
            <h2 class="k-section__title no-mb">
              {{ activeCategory === 'Tous' ? 'Tous les services' : activeCategory }}
            </h2>
          </div>
          <span class="k-count-pill" *ngIf="!loading">
            {{ filteredServices.length }} résultat{{ filteredServices.length > 1 ? 's' : '' }}
          </span>
        </div>

        <!-- Loading -->
        <div *ngIf="loading" class="k-empty-state">
          <mat-spinner diameter="40"></mat-spinner>
          <p>Chargement des services…</p>
        </div>

        <!-- Empty -->
        <div *ngIf="!loading && filteredServices.length === 0" class="k-empty-state">
          <div class="k-empty-icon">
            <mat-icon>search_off</mat-icon>
          </div>
          <h3>Aucun résultat</h3>
          <p>Essayez une autre catégorie ou un autre terme.</p>
          <button class="k-btn-outline" (click)="selectCategory('Tous')">Voir tout</button>
        </div>

        <!-- Card grid -->
        <div class="k-card-grid" *ngIf="!loading && filteredServices.length > 0">
          <article
            class="k-card"
            *ngFor="let s of filteredServices"
            (click)="demanderService(s)"
            matRipple [matRippleColor]="'rgba(var(--k-vitrine-ink-rgb), 0.03)'"
          >
            <!-- Cover -->
            <div class="k-card__cover" [style.background]="s.gradient || defaultGradient">
              <div class="k-card__cover-dots"></div>
              <span class="k-card__avail">Disponible</span>
            </div>

            <!-- Content -->
            <div class="k-card__content">

              <!-- Meta top -->
              <div class="k-card__meta">
                <span class="k-card__cat-tag">{{ s.categorie }}</span>
                <div class="k-card__stars" *ngIf="s.note">
                  <span *ngFor="let i of [1,2,3,4,5]"
                    [class.filled]="i <= (s.note || 0)">★</span>
                  <span class="k-card__avis">({{ s.avis }})</span>
                </div>
              </div>

              <!-- Title + desc -->
              <h3 class="k-card__title">{{ s.titre }}</h3>
              <p class="k-card__desc">
                {{ s.description | slice:0:90 }}{{ s.description.length > 90 ? '…' : '' }}
              </p>

              <!-- Divider -->
              <div class="k-card__hr"></div>

              <!-- Author + price + CTA -->
              <div class="k-card__footer">
                <div class="k-card__author">
                  <div class="k-ava" [style.background]="avatarColor(s.prestataireNom)">
                    {{ s.prestataireNom.charAt(0).toUpperCase() }}
                  </div>
                  <div class="k-ava__info">
                    <span class="k-ava__name">{{ s.prestataireNom }}</span>
                    <span class="k-ava__badge">
                      <mat-icon>verified</mat-icon> Vérifié
                    </span>
                  </div>
                </div>
                <div class="k-card__right">
                  <span class="k-card__price">{{ s.tarif | number:'1.0-0' }} F</span>
                  <span class="k-card__unit">/heure</span>
                </div>
              </div>

              <button class="k-btn-card" (click)="$event.stopPropagation(); demanderService(s)">
                Demander ce service
              </button>

            </div>
          </article>
        </div>

      </div>
    </section>

    <!-- ═══════════════ HOW IT WORKS ═══════════════ -->
    <section class="k-section k-how-section" id="comment">
      <div class="k-wrap">
        <div class="k-how__head">
          <p class="k-eyebrow k-eyebrow--center">Simple et rapide</p>
          <h2 class="k-section__title k-section__title--center">Comment ça marche ?</h2>
          <p class="k-how__sub">Obtenez un prestataire qualifié en moins de 24h.</p>
        </div>

        <div class="k-steps">

          <div class="k-step">
            <div class="k-step__num-bg">01</div>
            <div class="k-step__icon k-step__icon--recherche">
              <mat-icon>search</mat-icon>
            </div>
            <h3 class="k-step__title">Recherchez</h3>
            <p class="k-step__desc">
              Décrivez votre besoin et votre quartier. Notre moteur trouve les meilleurs profils disponibles.
            </p>
          </div>

          <div class="k-step__arrow">
            <mat-icon>arrow_forward</mat-icon>
          </div>

          <div class="k-step">
            <div class="k-step__num-bg">02</div>
            <div class="k-step__icon k-step__icon--compare">
              <mat-icon>compare_arrows</mat-icon>
            </div>
            <h3 class="k-step__title">Comparez</h3>
            <p class="k-step__desc">
              Consultez les profils, les avis clients et les tarifs. Choisissez en toute confiance.
            </p>
          </div>

          <div class="k-step__arrow">
            <mat-icon>arrow_forward</mat-icon>
          </div>

          <div class="k-step">
            <div class="k-step__num-bg">03</div>
            <div class="k-step__icon k-step__icon--obtenir">
              <mat-icon>check_circle</mat-icon>
            </div>
            <h3 class="k-step__title">Obtenez</h3>
            <p class="k-step__desc">
              Le prestataire intervient chez vous. Paiement sécurisé via Mobile Money uniquement après validation.
            </p>
          </div>

        </div>
      </div>
    </section>

    <!-- ═══════════════ WHY US ═══════════════ -->
    <section class="k-section k-why-section">
      <div class="k-wrap">
        <p class="k-eyebrow k-eyebrow--center">Pourquoi Kartier</p>
        <h2 class="k-section__title k-section__title--center">La confiance avant tout</h2>

        <div class="k-features">

          <div class="k-feature">
            <div class="k-feature__icon k-feature__icon--verifie">
              <mat-icon>verified_user</mat-icon>
            </div>
            <h3 class="k-feature__title">Prestataires vérifiés</h3>
            <p class="k-feature__desc">
              Chaque prestataire passe une vérification d'identité et de compétences avant d'être accepté.
            </p>
          </div>

          <div class="k-feature">
            <div class="k-feature__icon k-feature__icon--local">
              <mat-icon>location_on</mat-icon>
            </div>
            <h3 class="k-feature__title">Hyperlocal</h3>
            <p class="k-feature__desc">
              Nous utilisons la géolocalisation pour vous connecter aux professionnels de votre quartier.
            </p>
          </div>

          <div class="k-feature">
            <div class="k-feature__icon k-feature__icon--paiement">
              <mat-icon>payments</mat-icon>
            </div>
            <h3 class="k-feature__title">Paiement sécurisé</h3>
            <p class="k-feature__desc">
              MTN MoMo et Orange Money. Votre argent est retenu jusqu'à validation du service.
            </p>
          </div>

          <div class="k-feature">
            <div class="k-feature__icon k-feature__icon--avis">
              <mat-icon>star</mat-icon>
            </div>
            <h3 class="k-feature__title">Avis authentiques</h3>
            <p class="k-feature__desc">
              Seuls les clients ayant réalisé une prestation peuvent laisser un avis. Zéro triche.
            </p>
          </div>

        </div>
      </div>
    </section>

    <!-- ═══════════════ CTA ═══════════════ -->
    <section class="k-cta" id="prestataires">
      <div class="k-cta__orb k-cta__orb--1"></div>
      <div class="k-cta__orb k-cta__orb--2"></div>
      <div class="k-cta__dots"></div>
      <div class="k-wrap k-cta__inner">
        <div class="k-cta__left">
          <p class="k-eyebrow k-eyebrow--orange">Rejoindre Kartier</p>
          <h2 class="k-cta__title">
            Développez votre activité<br>avec Kartier
          </h2>
          <p class="k-cta__sub">
            Inscrivez-vous gratuitement et commencez à recevoir des demandes de clients
            qualifiés près de chez vous dès aujourd'hui.
          </p>
          <div class="k-cta__btns">
            <a routerLink="/auth/register" class="k-btn-primary">
              Démarrer gratuitement →
            </a>
            <a routerLink="/auth/login" class="k-btn-ghost-white">
              J'ai déjà un compte
            </a>
          </div>
        </div>
        <div class="k-cta__right" aria-hidden="true">
          <div class="k-cta__stat-card">
            <span class="k-cta__stat-val">+38%</span>
            <span class="k-cta__stat-lbl">de revenus en moyenne pour nos prestataires</span>
          </div>
          <div class="k-cta__stat-card k-cta__stat-card--accent">
            <span class="k-cta__stat-val">24h</span>
            <span class="k-cta__stat-lbl">délai moyen pour obtenir votre première mission</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════ FOOTER ═══════════════ -->
    <footer class="k-footer">
      <div class="k-wrap k-footer__inner">
        <div class="k-footer__brand">
          <span class="k-footer__name">Kartier</span>
          <span class="k-footer__tagline">La marketplace de services de proximité.</span>
        </div>
        <div class="k-footer__links">
          <a routerLink="/auth/login">Connexion</a>
          <a routerLink="/auth/register">Inscription</a>
          <a href="#">Conditions</a>
          <a href="#">Confidentialité</a>
          <a href="#">Contact</a>
        </div>
        <p class="k-footer__copy">© 2026 Kartier · Abidjan, Côte d'Ivoire</p>
      </div>
    </footer>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,200;0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400&display=swap');

    :host {
      display: block;
      --ink:     var(--k-vitrine-ink);
      --accent:  var(--k-primary-500);
      --accent2: var(--k-amber-500);
      --surface: var(--k-vitrine-surface);
      --border:  rgba(var(--k-vitrine-ink-rgb), 0.09);
      --muted:   var(--k-vitrine-muted);
      --r:       14px;
      --rsm:     8px;
      --t:       0.22s cubic-bezier(0.4,0,0.2,1);
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }

    /* ── LAYOUT WRAPPER ──────────────────────────────────── */
    .k-wrap {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 48px;
    }
    @media (max-width: 768px) { .k-wrap { padding: 0 20px; } }

    /* ── NAVBAR ──────────────────────────────────────────── */
    .k-nav {
      position: sticky; top: 0; z-index: 300;
      background: transparent;
      transition: background var(--t), box-shadow var(--t);
    }
    .k-nav--scrolled {
      background: var(--k-vitrine-nav);
      backdrop-filter: blur(16px);
      box-shadow: 0 1px 0 var(--border);
    }
    .k-nav__inner {
      height: 64px;
      display: flex; align-items: center; gap: 32px;
    }
    .k-nav__brand {
      display: flex; align-items: center; gap: 9px;
      text-decoration: none; flex-shrink: 0;
    }
    .k-nav__logo-box {
      width: 34px; height: 34px; border-radius: 9px;
      background: rgb(var(--k-on-chrome-rgb));
      display: flex; align-items: center; justify-content: center;
    }
    .k-nav__logo-box mat-icon { color: var(--k-vitrine-hero); font-size: 18px !important; width: 18px !important; height: 18px !important; }
    .k-nav--scrolled .k-nav__logo-box { background: var(--k-vitrine-inverse); }
    .k-nav--scrolled .k-nav__logo-box mat-icon { color: var(--k-on-vitrine-inverse); }
    .k-nav__name {
      font-family: var(--fd);
      font-size: 19px; font-weight: 800; letter-spacing: -0.04em;
      color: rgb(var(--k-on-chrome-rgb));
    }
    .k-nav--scrolled .k-nav__name { color: var(--ink); }
    .k-nav__links {
      flex: 1; display: flex; gap: 2px;
    }
    .k-nav__link {
      padding: 6px 14px; border-radius: 8px;
      font-family: var(--fb);
      font-size: 14px; font-weight: 500;
      color: rgba(var(--k-on-chrome-rgb), 0.7); cursor: pointer;
      text-decoration: none; transition: var(--t);
    }
    .k-nav--scrolled .k-nav__link { color: var(--muted); }
    .k-nav__link:hover {
      background: rgba(var(--k-on-chrome-rgb), 0.1);
      color: rgb(var(--k-on-chrome-rgb));
    }
    .k-nav--scrolled .k-nav__link:hover {
      background: rgba(var(--k-vitrine-ink-rgb), 0.05);
      color: var(--ink);
    }
    .k-nav__ctas { display: flex; gap: 8px; flex-shrink: 0; }
    .k-nav__theme { color: rgba(var(--k-on-chrome-rgb), 0.7); align-self: center; }
    .k-nav--scrolled .k-nav__theme { color: var(--ink); }
    .k-nav__login {
      padding: 8px 18px; border-radius: var(--rsm);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.25);
      font-family: var(--fb);
      font-size: 13px; font-weight: 500; color: rgb(var(--k-on-chrome-rgb));
      text-decoration: none; transition: var(--t);
    }
    .k-nav--scrolled .k-nav__login {
      border-color: var(--border); color: var(--ink);
    }
    .k-nav__login:hover { background: rgba(var(--k-on-chrome-rgb), 0.1); }
    .k-nav--scrolled .k-nav__login:hover { background: rgba(var(--k-vitrine-ink-rgb), 0.04); }
    .k-nav__register {
      padding: 8px 18px; border-radius: var(--rsm);
      background: var(--accent); color: var(--k-on-primary);
      font-family: var(--fb);
      font-size: 13px; font-weight: 600;
      text-decoration: none; transition: var(--t);
    }
    .k-nav__register:hover { background: var(--k-primary-600); transform: translateY(-1px); }

    /* ── HERO ────────────────────────────────────────────── */
    .k-hero {
      background: var(--k-vitrine-hero);
      padding: 0 0 0;
      position: relative;
      overflow: hidden;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .k-hero__mesh {
      position: absolute; inset: 0; pointer-events: none;
      background:
        radial-gradient(ellipse 80% 60% at 20% 30%, rgba(var(--k-primary-rgb), 0.18) 0%, transparent 60%),
        radial-gradient(ellipse 60% 80% at 80% 70%, rgba(100,60,200,0.15) 0%, transparent 60%),
        radial-gradient(ellipse 100% 50% at 50% 100%, rgba(13,13,31,0.8) 0%, transparent 70%);
    }
    .k-hero__grid {
      position: absolute; inset: 0; pointer-events: none;
      background-image:
        linear-gradient(rgba(var(--k-on-chrome-rgb), 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--k-on-chrome-rgb), 0.03) 1px, transparent 1px);
      background-size: 60px 60px;
    }
    .k-hero__orb {
      position: absolute; border-radius: 50%;
      pointer-events: none; filter: blur(100px);
    }
    .k-hero__orb--1 { width: 600px; height: 600px; top: -200px; right: -100px; background: rgba(var(--k-primary-rgb), 0.12); }
    .k-hero__orb--2 { width: 400px; height: 400px; bottom: -100px; left: 10%; background: rgba(100,60,220,0.1); }
    .k-hero__orb--3 { width: 300px; height: 300px; top: 30%; left: 60%; background: rgba(255,180,80,0.07); }

    .k-hero__layout {
      position: relative; z-index: 2;
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: center;
      gap: 64px;
      flex: 1;
      padding-top: 80px;
      padding-bottom: 100px;
    }

    /* Hero left */
    .k-hero__left { display: flex; flex-direction: column; gap: 0; }
    .k-hero__pill {
      display: inline-flex; align-items: center; gap: 8px;
      background: rgba(var(--k-primary-rgb), 0.12);
      border: 1px solid rgba(var(--k-primary-rgb), 0.22);
      padding: 6px 16px; border-radius: 40px;
      font-family: var(--fb);
      font-size: 12px; font-weight: 500;
      color: var(--k-amber-on-chrome);
      letter-spacing: 0.06em; text-transform: uppercase;
      margin-bottom: 28px; width: fit-content;
    }
    .k-pill-dot {
      width: 7px; height: 7px; border-radius: 50%;
      background: var(--accent);
      animation: pulse 2s infinite;
    }
    @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(0.8)} }

    .k-hero__h1 {
      font-family: var(--fd);
      margin-bottom: 24px;
      line-height: 1;
    }
    .k-hero__h1-light {
      display: block;
      font-size: clamp(17px, 2vw, 26px);
      font-weight: 300;
      letter-spacing: 0.02em;
      color: rgba(var(--k-on-chrome-rgb), 0.5);
      line-height: 1.8;
    }
    .k-hero__h1-big {
      display: block;
      font-size: clamp(64px, 9vw, 118px);
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 0.9;
      background: linear-gradient(110deg, var(--k-primary-500), var(--k-amber-500) 40%, var(--k-highlight) 60%, var(--k-primary-500));
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 4s linear infinite;
      margin: 6px 0;
    }
    @keyframes shimmer { to { background-position: 200% center; } }
    .k-hero__sub {
      font-family: var(--fb);
      font-size: 16px; line-height: 1.75;
      font-weight: 300;
      color: rgba(var(--k-on-chrome-rgb), 0.5);
      margin-bottom: 36px; max-width: 480px;
      letter-spacing: 0.01em;
    }

    /* Search */
    .k-search {
      display: flex; align-items: center;
      background: var(--k-vitrine-search);
      backdrop-filter: blur(16px);
      border-radius: 14px;
      padding: 5px; gap: 0;
      max-width: 540px;
      margin-bottom: 28px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .k-search__field {
      display: flex; align-items: center; gap: 10px;
      padding: 12px 16px; flex: 1;
    }
    .k-search__ico { color: var(--muted); font-size: 20px !important; width: 20px !important; height: 20px !important; flex-shrink: 0; }
    .k-search__input {
      flex: 1; border: none; outline: none;
      font-family: var(--fb);
      font-size: 14px; font-weight: 400;
      color: var(--ink); background: transparent;
    }
    .k-search__input::placeholder { color: var(--k-vitrine-placeholder); }
    .k-search__divider {
      width: 1px; height: 30px;
      background: rgba(var(--k-vitrine-ink-rgb), 0.12); flex-shrink: 0;
    }
    .k-search__loc {
      display: flex; align-items: center; gap: 6px;
      padding: 12px 16px; border: none; background: transparent; cursor: default;
      font-family: var(--fb);
      font-size: 13px; font-weight: 500; color: var(--muted);
      flex-shrink: 0;
    }
    .k-search__loc mat-icon { font-size: 16px !important; width: 16px !important; height: 16px !important; color: var(--accent); }
    .k-search__submit {
      background: var(--accent); color: var(--k-on-primary); border: none;
      border-radius: 10px; padding: 12px 24px;
      font-family: var(--fb);
      font-size: 14px; font-weight: 600;
      cursor: pointer; transition: var(--t); flex-shrink: 0;
    }
    .k-search__submit:hover { background: var(--k-primary-600); }

    /* Trust row */
    .k-trust {
      display: flex; align-items: center; gap: 16px;
    }
    .k-trust__avatars { display: flex; }
    .k-trust__ava {
      width: 34px; height: 34px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-family: var(--fd);
      font-size: 13px; font-weight: 700; color: rgb(var(--k-on-chrome-rgb));
      border: 2px solid var(--k-vitrine-hero);
      margin-left: -8px;
    }
    .k-trust__ava:first-child { margin-left: 0; }
    .k-trust__text {
      font-family: var(--fb);
      font-size: 13px; color: rgba(var(--k-on-chrome-rgb), 0.55);
      display: flex; align-items: center; gap: 6px;
    }
    .k-trust__text strong { color: rgb(var(--k-on-chrome-rgb)); }
    .k-trust__stars { color: var(--k-star); letter-spacing: 1px; font-size: 12px; }

    /* Hero right — floating mockup */
    .k-hero__right {
      display: flex; align-items: center; justify-content: center;
      position: relative; height: 500px;
    }
    .k-mockup { position: relative; width: 100%; height: 100%; }

    .k-mock-card {
      position: absolute;
      width: 260px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 24px 64px rgba(0,0,0,0.35);
    }
    .k-mock-card--1 {
      top: 20px; left: 0;
      transform: rotate(-3deg);
      animation: float1 5s ease-in-out infinite;
    }
    .k-mock-card--2 {
      bottom: 20px; right: 0;
      transform: rotate(2deg);
      animation: float2 5.5s ease-in-out infinite;
    }
    @keyframes float1 { 0%,100%{transform:rotate(-3deg) translateY(0)} 50%{transform:rotate(-3deg) translateY(-12px)} }
    @keyframes float2 { 0%,100%{transform:rotate(2deg) translateY(0)} 50%{transform:rotate(2deg) translateY(-10px)} }

    .k-mock-card__cover {
      height: 100px; position: relative;
      display: flex; align-items: flex-start;
      justify-content: flex-end; padding: 10px;
    }
    .k-mock-badge {
      font-family: var(--fb);
      font-size: 10px; font-weight: 600;
      color: var(--k-disponible); background: rgba(var(--k-disponible-rgb), 0.15);
      padding: 3px 10px; border-radius: 20px;
      border: 1px solid rgba(var(--k-disponible-rgb), 0.25);
    }
    .k-mock-card__body { padding: 14px; }
    .k-mock-row {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 8px;
    }
    .k-mock-tag {
      font-family: var(--fb);
      font-size: 10px; font-weight: 600;
      background: var(--k-vitrine-tag-bg-2); color: var(--k-vitrine-tag-text);
      padding: 3px 9px; border-radius: 20px;
    }
    .k-mock-price {
      font-family: var(--fd);
      font-size: 13px; font-weight: 700; color: var(--accent);
    }
    .k-mock-title {
      font-family: var(--fd);
      font-size: 13px; font-weight: 700;
      color: var(--ink); margin-bottom: 12px; line-height: 1.3;
    }
    .k-mock-footer { display: flex; align-items: center; gap: 8px; }
    .k-mock-ava {
      width: 26px; height: 26px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-family: var(--fd);
      font-size: 11px; font-weight: 700; color: rgb(var(--k-on-chrome-rgb));
    }
    .k-mock-name { font-family: var(--fb); font-size: 11px; font-weight: 600; color: var(--ink); flex: 1; }
    .k-mock-stars { font-family: var(--fb); font-size: 11px; color: var(--accent); font-weight: 600; }

    /* Floating badges */
    .k-float-badge {
      position: absolute;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border-radius: 12px;
      padding: 10px 16px;
      display: flex; align-items: center; gap: 10px;
      box-shadow: 0 12px 40px rgba(0,0,0,0.25);
      font-family: var(--fb);
    }
    .k-float-badge--rating {
      top: 40%;
      right: -10px;
      animation: float2 6s ease-in-out infinite;
    }
    .k-float-badge--rating strong {
      display: block; font-family: var(--fd);
      font-size: 15px; font-weight: 700; color: var(--ink);
    }
    .k-float-badge--rating small {
      display: block; font-size: 11px; color: var(--muted);
    }
    .k-float-badge__ico { color: var(--k-disponible); }
    .k-float-badge--check {
      top: 55%;
      left: -10px;
      font-size: 13px; font-weight: 500;
      color: var(--ink);
      animation: float1 5s ease-in-out infinite;
    }

    /* Hero wave */
    .k-hero__wave {
      position: relative; z-index: 1; flex-shrink: 0;
      line-height: 0; margin-top: auto;
    }
    .k-hero__wave svg { width: 100%; height: 80px; display: block; }
    .k-hero__wave path { fill: var(--k-vitrine-section); }

    /* ── STATS STRIP ─────────────────────────────────────── */
    .k-stats-strip {
      background: var(--k-vitrine-section);
      border-bottom: 1px solid var(--border);
      padding: 32px 0;
    }
    .k-stats-strip__inner {
      display: flex; align-items: center;
      justify-content: center; gap: 0;
    }
    .k-stat-item {
      display: flex; flex-direction: column;
      align-items: center; padding: 0 40px;
    }
    .k-stat-item__val {
      font-family: var(--fd);
      font-size: 30px; font-weight: 700;
      letter-spacing: -0.025em; color: var(--ink);
    }
    .k-stat-item__lbl {
      font-family: var(--fb);
      font-size: 12px; color: var(--muted); margin-top: 2px;
    }
    .k-stat-item__sep {
      width: 1px; height: 40px;
      background: var(--border); flex-shrink: 0;
    }

    /* ── SECTIONS COMMON ─────────────────────────────────── */
    .k-section { padding: 80px 0; }
    .k-eyebrow {
      font-family: var(--fb);
      font-size: 11px; font-weight: 700;
      letter-spacing: 0.12em; text-transform: uppercase;
      color: var(--accent); margin-bottom: 10px;
    }
    .k-eyebrow--center { text-align: center; }
    .k-eyebrow--orange { color: var(--k-amber-on-chrome); }
    .k-section__head {
      display: flex; align-items: flex-end;
      justify-content: space-between; margin-bottom: 36px;
    }
    .k-section__title {
      font-family: var(--fd);
      font-size: clamp(24px, 3vw, 34px);
      font-weight: 700; letter-spacing: -0.02em;
      color: var(--ink); line-height: 1.15;
      margin-bottom: 36px;
    }
    .k-section__title--center { text-align: center; }
    .k-section__title.no-mb { margin-bottom: 0; }

    /* ── CATEGORIES SECTION ──────────────────────────────── */
    .k-cats-section { background: var(--k-vitrine-section); padding: 48px 0; }
    .k-tabs {
      display: flex; gap: 8px; flex-wrap: wrap;
    }
    .k-tab {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 10px 20px; border-radius: 40px;
      background: var(--surface);
      border: 1.5px solid transparent;
      font-family: var(--fb);
      font-size: 14px; font-weight: 500;
      color: var(--ink); cursor: pointer;
      transition: var(--t);
    }
    .k-tab:hover {
      background: var(--k-vitrine-hover);
      border-color: rgba(var(--k-vitrine-ink-rgb), 0.15);
      transform: translateY(-2px);
    }
    .k-tab--active {
      background: var(--k-vitrine-inverse) !important;
      border-color: var(--k-vitrine-inverse) !important;
      color: var(--k-on-vitrine-inverse) !important;
      box-shadow: 0 6px 20px rgba(var(--k-vitrine-shadow-rgb), 0.2);
    }
    .k-tab__emoji { font-size: 16px; }

    /* ── SERVICES SECTION ────────────────────────────────── */
    .k-svc-section { background: var(--surface); }
    .k-count-pill {
      font-family: var(--fb);
      font-size: 12px; font-weight: 500; color: var(--muted);
      background: var(--k-card); padding: 6px 16px;
      border-radius: 40px; border: 1px solid var(--border);
    }

    .k-empty-state {
      display: flex; flex-direction: column;
      align-items: center; gap: 16px;
      padding: 80px 0; text-align: center;
      font-family: var(--fb);
      color: var(--muted);
    }
    .k-empty-state h3 {
      font-family: var(--fd);
      font-size: 20px; font-weight: 700;
      color: var(--ink);
    }
    .k-empty-icon {
      width: 64px; height: 64px; border-radius: 18px;
      background: rgba(var(--k-vitrine-ink-rgb), 0.06);
      display: flex; align-items: center; justify-content: center;
    }
    .k-empty-icon mat-icon {
      font-size: 28px !important; width: 28px !important; height: 28px !important;
      color: var(--muted);
    }
    .k-btn-outline {
      padding: 10px 24px; border-radius: var(--rsm);
      border: 1.5px solid rgba(var(--k-vitrine-ink-rgb), 0.2);
      background: var(--k-card); cursor: pointer;
      font-family: var(--fb);
      font-size: 14px; font-weight: 500; color: var(--ink);
      transition: var(--t);
    }
    .k-btn-outline:hover { background: var(--k-vitrine-hover-2); }

    /* Card grid */
    .k-card-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }
    .k-card {
      background: var(--k-card); border-radius: 18px;
      border: 1px solid var(--border);
      overflow: hidden; cursor: pointer;
      transition: transform var(--t), box-shadow var(--t), border-color var(--t);
    }
    .k-card:hover {
      transform: translateY(-6px);
      box-shadow: 0 20px 48px rgba(var(--k-vitrine-shadow-rgb), 0.13);
      border-color: transparent;
    }
    .k-card__cover {
      height: 140px;
      position: relative;
    }
    .k-card__cover-dots {
      position: absolute; inset: 0;
      background-image: radial-gradient(circle at 1px 1px, rgba(var(--k-on-chrome-rgb), 0.08) 1px, transparent 0);
      background-size: 20px 20px;
    }
    .k-card__avail {
      position: absolute; top: 12px; right: 12px;
      font-family: var(--fb);
      font-size: 11px; font-weight: 600;
      color: var(--k-disponible); background: rgba(var(--k-disponible-rgb), 0.15);
      padding: 4px 10px; border-radius: 20px;
      border: 1px solid rgba(var(--k-disponible-rgb), 0.25);
    }
    .k-card__content { padding: 18px; }
    .k-card__meta {
      display: flex; align-items: center;
      justify-content: space-between; margin-bottom: 10px;
    }
    .k-card__cat-tag {
      font-family: var(--fb);
      font-size: 11px; font-weight: 600;
      background: var(--k-vitrine-tag-bg); color: var(--k-vitrine-tag-text);
      padding: 4px 12px; border-radius: 20px;
    }
    .k-card__stars {
      display: flex; align-items: center; gap: 1px;
      font-size: 12px; color: var(--k-vitrine-star-empty);
    }
    .k-card__stars .filled { color: var(--k-star); }
    .k-card__avis {
      font-family: var(--fb);
      font-size: 11px; color: var(--muted); margin-left: 4px;
    }
    .k-card__title {
      font-family: var(--fd);
      font-size: 15px; font-weight: 700;
      color: var(--ink); margin-bottom: 7px; line-height: 1.3;
    }
    .k-card__desc {
      font-family: var(--fb);
      font-size: 13px; color: var(--muted);
      line-height: 1.6; margin-bottom: 14px; min-height: 42px;
    }
    .k-card__hr { height: 1px; background: var(--border); margin-bottom: 14px; }
    .k-card__footer {
      display: flex; align-items: center;
      justify-content: space-between; margin-bottom: 14px;
    }
    .k-card__author { display: flex; align-items: center; gap: 10px; }
    .k-ava {
      width: 32px; height: 32px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-family: var(--fd);
      font-size: 13px; font-weight: 700; color: rgb(var(--k-on-chrome-rgb)); flex-shrink: 0;
    }
    .k-ava__info { display: flex; flex-direction: column; }
    .k-ava__name {
      font-family: var(--fb);
      font-size: 12px; font-weight: 600; color: var(--ink);
    }
    .k-ava__badge {
      display: flex; align-items: center; gap: 3px;
      font-family: var(--fb);
      font-size: 10px; color: var(--k-disponible); font-weight: 500;
    }
    .k-ava__badge mat-icon {
      font-size: 12px !important; width: 12px !important; height: 12px !important;
    }
    .k-card__right { display: flex; flex-direction: column; align-items: flex-end; }
    .k-card__price {
      font-family: var(--fd);
      font-size: 18px; font-weight: 800;
      color: var(--ink); letter-spacing: -0.03em;
    }
    .k-card__unit {
      font-family: var(--fb);
      font-size: 11px; color: var(--muted);
    }
    .k-btn-card {
      width: 100%; padding: 11px;
      background: var(--k-vitrine-inverse); color: var(--k-on-vitrine-inverse);
      border: none; border-radius: var(--rsm);
      font-family: var(--fb);
      font-size: 13px; font-weight: 600;
      cursor: pointer; transition: var(--t);
    }
    .k-btn-card:hover { background: var(--accent); color: var(--k-on-primary); }

    /* ── HOW IT WORKS ────────────────────────────────────── */
    .k-how-section { background: var(--k-vitrine-section); }
    .k-how__head { text-align: center; margin-bottom: 60px; }
    .k-how__sub {
      font-family: var(--fb);
      font-size: 15px; color: var(--muted);
      margin-top: 10px;
    }
    .k-steps {
      display: flex; align-items: flex-start;
      justify-content: center; gap: 0;
    }
    .k-step {
      flex: 1; max-width: 280px;
      display: flex; flex-direction: column;
      align-items: center; text-align: center;
      padding: 0 24px; position: relative;
    }
    .k-step__num-bg {
      position: absolute; top: -20px; left: 50%;
      transform: translateX(-50%);
      font-family: var(--fd);
      font-size: 80px; font-weight: 800;
      color: rgba(var(--k-vitrine-ink-rgb), 0.04);
      letter-spacing: -0.06em; pointer-events: none;
      z-index: 0;
    }
    .k-step__icon {
      width: 56px; height: 56px; border-radius: 16px;
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 20px; position: relative; z-index: 1;
      box-shadow: 0 12px 32px rgba(var(--k-vitrine-shadow-rgb), 0.15);
    }
    .k-step__icon mat-icon {
      color: inherit;
      font-size: 24px !important; width: 24px !important; height: 24px !important;
    }
    .k-step__icon--recherche { background: var(--k-vitrine-inverse); }
    .k-step__icon--recherche mat-icon { color: var(--k-on-vitrine-inverse); }
    .k-step__icon--compare { background: var(--k-primary-500); }
    .k-step__icon--compare mat-icon { color: var(--k-on-primary); }
    .k-step__icon--obtenir { background: var(--k-success); }
    .k-step__icon--obtenir mat-icon { color: var(--k-on-success); }
    .k-step__title {
      font-family: var(--fd);
      font-size: 18px; font-weight: 700;
      color: var(--ink); margin-bottom: 12px;
    }
    .k-step__desc {
      font-family: var(--fb);
      font-size: 14px; color: var(--muted);
      line-height: 1.65;
    }
    .k-step__arrow {
      display: flex; align-items: center;
      padding-top: 28px; color: rgba(var(--k-vitrine-ink-rgb), 0.25);
      flex-shrink: 0;
    }
    .k-step__arrow mat-icon {
      font-size: 28px !important; width: 28px !important; height: 28px !important;
    }

    /* ── WHY US ──────────────────────────────────────────── */
    .k-why-section { background: var(--surface); }
    .k-features {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
    }
    .k-feature {
      background: var(--k-card); border-radius: 16px;
      padding: 28px 24px;
      border: 1px solid var(--border);
      transition: transform var(--t), box-shadow var(--t);
    }
    .k-feature:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 32px rgba(var(--k-vitrine-shadow-rgb), 0.09);
    }
    .k-feature__icon {
      width: 48px; height: 48px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 18px;
    }
    .k-feature__icon mat-icon {
      font-size: 22px !important; width: 22px !important; height: 22px !important;
    }
    .k-feature__icon--verifie  { background: var(--k-vitrine-tuile-info);   color: var(--k-info-strong); }
    .k-feature__icon--local    { background: var(--k-vitrine-tuile-marque); color: var(--k-primary-500); }
    .k-feature__icon--paiement { background: var(--k-vitrine-tuile-succes); color: var(--k-success); }
    .k-feature__icon--avis     { background: var(--k-vitrine-tuile-violet); color: var(--k-violet-strong); }
    .k-feature__title {
      font-family: var(--fd);
      font-size: 16px; font-weight: 700;
      color: var(--ink); margin-bottom: 10px;
    }
    .k-feature__desc {
      font-family: var(--fb);
      font-size: 13px; color: var(--muted);
      line-height: 1.65;
    }

    /* ── CTA ─────────────────────────────────────────────── */
    .k-cta {
      background: var(--k-vitrine-hero);
      padding: 90px 0; position: relative; overflow: hidden;
    }
    .k-cta__orb {
      position: absolute; border-radius: 50%;
      pointer-events: none; filter: blur(100px);
    }
    .k-cta__orb--1 { width: 500px; height: 500px; top: -150px; right: -80px; background: rgba(var(--k-primary-rgb), 0.15); }
    .k-cta__orb--2 { width: 350px; height: 350px; bottom: -100px; left: -60px; background: rgba(100,60,220,0.1); }
    .k-cta__dots {
      position: absolute; inset: 0; pointer-events: none;
      background-image: radial-gradient(circle at 1px 1px, rgba(var(--k-on-chrome-rgb), 0.04) 1px, transparent 0);
      background-size: 30px 30px;
    }
    .k-cta__inner {
      position: relative; z-index: 2;
      display: grid; grid-template-columns: 1fr auto;
      align-items: center; gap: 64px;
    }
    .k-cta__left {}
    .k-cta__title {
      font-family: var(--fd);
      font-size: clamp(28px, 3.5vw, 44px);
      font-weight: 700; letter-spacing: -0.025em;
      color: rgb(var(--k-on-chrome-rgb)); margin: 12px 0 18px; line-height: 1.1;
    }
    .k-cta__sub {
      font-family: var(--fb);
      font-size: 15px; color: rgba(var(--k-on-chrome-rgb), 0.5);
      max-width: 460px; line-height: 1.7; margin-bottom: 32px;
    }
    .k-cta__btns { display: flex; gap: 12px; align-items: center; }
    .k-btn-primary {
      padding: 14px 28px; border-radius: 10px;
      background: var(--accent); color: var(--k-on-primary); border: none;
      font-family: var(--fb);
      font-size: 15px; font-weight: 600;
      text-decoration: none; cursor: pointer;
      transition: var(--t); display: inline-block;
    }
    .k-btn-primary:hover { background: var(--k-primary-600); transform: translateY(-2px); box-shadow: 0 8px 24px rgba(var(--k-primary-rgb), 0.4); }
    .k-btn-ghost-white {
      padding: 13px 24px; border-radius: 10px;
      border: 1.5px solid rgba(var(--k-on-chrome-rgb), 0.2);
      color: rgba(var(--k-on-chrome-rgb), 0.6); background: transparent;
      font-family: var(--fb);
      font-size: 15px; font-weight: 400;
      text-decoration: none; transition: var(--t);
    }
    .k-btn-ghost-white:hover { border-color: rgba(var(--k-on-chrome-rgb), 0.4); color: rgb(var(--k-on-chrome-rgb)); }
    .k-cta__right {
      display: flex; flex-direction: column; gap: 14px; flex-shrink: 0;
    }
    .k-cta__stat-card {
      background: rgba(var(--k-on-chrome-rgb), 0.07);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.1);
      border-radius: 14px; padding: 20px 28px;
      min-width: 220px;
    }
    .k-cta__stat-card--accent {
      background: rgba(var(--k-primary-rgb), 0.12);
      border-color: rgba(var(--k-primary-rgb), 0.2);
    }
    .k-cta__stat-val {
      display: block;
      font-family: var(--fd);
      font-size: 36px; font-weight: 800;
      letter-spacing: -0.04em; color: rgb(var(--k-on-chrome-rgb));
    }
    .k-cta__stat-lbl {
      display: block;
      font-family: var(--fb);
      font-size: 13px; color: rgba(var(--k-on-chrome-rgb), 0.45);
      margin-top: 4px; line-height: 1.5;
    }

    /* ── FOOTER ──────────────────────────────────────────── */
    .k-footer { background: var(--k-vitrine-footer); padding: 40px 0; }
    .k-footer__inner {
      display: flex; align-items: center;
      justify-content: space-between; flex-wrap: wrap; gap: 20px;
    }
    .k-footer__brand { display: flex; flex-direction: column; gap: 4px; }
    .k-footer__name {
      font-family: var(--fd);
      font-size: 18px; font-weight: 800;
      letter-spacing: -0.04em; color: rgb(var(--k-on-chrome-rgb));
    }
    .k-footer__tagline {
      font-family: var(--fb);
      font-size: 12px; color: rgba(var(--k-on-chrome-rgb), 0.3);
    }
    .k-footer__links { display: flex; gap: 24px; flex-wrap: wrap; }
    .k-footer__links a {
      font-family: var(--fb);
      font-size: 13px; color: rgba(var(--k-on-chrome-rgb), 0.35);
      text-decoration: none; transition: var(--t);
    }
    .k-footer__links a:hover { color: rgba(var(--k-on-chrome-rgb), 0.75); }
    .k-footer__copy {
      font-family: var(--fb);
      font-size: 12px; color: rgba(var(--k-on-chrome-rgb), 0.2);
    }

    /* ── RESPONSIVE ──────────────────────────────────────── */
    @media (max-width: 1024px) {
      .k-card-grid { grid-template-columns: repeat(2, 1fr); }
      .k-features { grid-template-columns: repeat(2, 1fr); }
      .k-hero__layout { grid-template-columns: 1fr; gap: 0; padding-top: 100px; }
      .k-hero__right { display: none; }
      .k-cta__inner { grid-template-columns: 1fr; }
      .k-cta__right { flex-direction: row; }
    }
    @media (max-width: 768px) {
      .k-nav__links { display: none; }
      .k-nav__login { display: none; }
      .k-section { padding: 56px 0; }
      .k-card-grid { grid-template-columns: 1fr; }
      .k-features { grid-template-columns: 1fr 1fr; }
      .k-steps { flex-direction: column; align-items: center; }
      .k-step__arrow { transform: rotate(90deg); padding-top: 0; padding: 8px 0; }
      .k-stat-item { padding: 0 20px; }
      .k-stat-item__val { font-size: 22px; }
      .k-cta__right { display: none; }
      .k-tabs { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px; }
      .k-hero__h1 { font-size: 38px; }
      .k-search { flex-wrap: wrap; }
      .k-search__divider, .k-search__loc { display: none; }
    }
    @media (max-width: 480px) {
      .k-features { grid-template-columns: 1fr; }
      .k-stats-strip__inner { flex-wrap: wrap; gap: 24px; }
      .k-stat-item__sep { display: none; }
      .k-cta__btns { flex-direction: column; }
    }
  `],
})
export class ExplorerComponent implements OnInit {

  scrolled = false;
  searchTerm = '';
  activeCategory = 'Tous';
  loading = true;

  private allServices: ServiceCard[] = [];
  filteredServices: ServiceCard[] = [];

  readonly defaultGradient = 'linear-gradient(135deg, #1A1A2E, #2D2D5E)';

  readonly categories: CategoryItem[] = [
    { label: 'Tous',         emoji: '⊞',  bg: '#F0F0F8' },
    { label: 'Plomberie',    emoji: '🔧', bg: '#EEF2FF' },
    { label: 'Électricité',  emoji: '⚡', bg: '#FFFBEA' },
    { label: 'Ménage',       emoji: '🧹', bg: '#F0FFF6' },
    { label: 'Jardinage',    emoji: '🌿', bg: '#F0FFF0' },
    { label: 'Informatique', emoji: '💻', bg: '#F5F0FF' },
    { label: 'Peinture',     emoji: '🎨', bg: '#FFF5F0' },
    { label: 'Maçonnerie',   emoji: '🧱', bg: '#FFF8F0' },
  ];

  private readonly mockServices: ServiceCard[] = [
    {
      categorie: 'Plomberie',
      titre: 'Réparation robinets & canalisations',
      description: 'Intervention rapide pour tous problèmes de plomberie à domicile. Fuite, débouchage, installation.',
      tarif: 5000, prestataireNom: 'Ama Mensah', note: 4.8, avis: 34,
      gradient: 'linear-gradient(135deg, #1A1A2E, #2D2D5E)',
    },
    {
      categorie: 'Électricité',
      titre: 'Installation & dépannage électrique',
      description: 'Technicien certifié pour tous travaux électriques résidentiels et petits commerces.',
      tarif: 8000, prestataireNom: 'Kouadio Olivier', note: 4.9, avis: 51,
      gradient: 'linear-gradient(135deg, #1A2E1A, #2D5E2D)',
    },
    {
      categorie: 'Ménage',
      titre: 'Nettoyage complet appartement',
      description: 'Service de ménage professionnel avec fourniture de produits. Résultat garanti.',
      tarif: 12000, prestataireNom: 'Fatou Koné', note: 4.7, avis: 28,
      gradient: 'linear-gradient(135deg, #2E1A2E, #5E2D4A)',
    },
    {
      categorie: 'Jardinage',
      titre: 'Entretien jardin & espaces verts',
      description: 'Taille, désherbage, arrosage et aménagement paysager pour jardins résidentiels.',
      tarif: 7500, prestataireNom: 'Brice Amoussou', note: 4.6, avis: 19,
      gradient: 'linear-gradient(135deg, #1A2E1A, #1A4A1A)',
    },
    {
      categorie: 'Informatique',
      titre: 'Dépannage PC & installation logiciels',
      description: 'Technicien informatique disponible pour particuliers et petites entreprises.',
      tarif: 10000, prestataireNom: 'Ibrahima Diallo', note: 4.9, avis: 63,
      gradient: 'linear-gradient(135deg, #1A1A2E, #4A1A5E)',
    },
    {
      categorie: 'Peinture',
      titre: 'Peinture intérieure & ravalement',
      description: 'Travaux de peinture soignés, délais respectés, matériaux fournis sur devis.',
      tarif: 15000, prestataireNom: 'Michel Afouda', note: 4.8, avis: 42,
      gradient: 'linear-gradient(135deg, #2E1A1A, #5E2D1A)',
    },
  ];

  private readonly avatarColors = [
    '#E07B39','#2563EB','#7C3AED','#059669','#DC2626','#D97706','#0891B2',
  ];

  constructor(private http: HttpClient, private router: Router) {}

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 20;
  }

  ngOnInit(): void {
    this.http.get<ServiceCard[]>(`${environment.apiUrl}/services`).subscribe({
      next: (data) => {
        this.allServices = data?.length ? data : this.mockServices;
        this.filteredServices = this.allServices;
        this.loading = false;
      },
      error: () => {
        this.allServices = this.mockServices;
        this.filteredServices = this.mockServices;
        this.loading = false;
      },
    });
  }

  selectCategory(label: string): void {
    this.activeCategory = label;
    this.filterServices();
    setTimeout(() => this.scrollTo('services'), 50);
  }

  filterServices(): void {
    let res = this.allServices;
    if (this.activeCategory !== 'Tous') {
      res = res.filter(s => s.categorie === this.activeCategory);
    }
    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      res = res.filter(s =>
        s.titre?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q) ||
        s.categorie?.toLowerCase().includes(q)
      );
    }
    this.filteredServices = res;
  }

  scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  demanderService(_s: ServiceCard): void {
    this.router.navigate(['/auth/login']);
  }

  avatarColor(name: string): string {
    const idx = (name?.charCodeAt(0) ?? 0) % this.avatarColors.length;
    return this.avatarColors[idx];
  }
}
