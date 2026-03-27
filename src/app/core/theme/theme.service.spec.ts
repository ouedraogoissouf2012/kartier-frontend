import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    service = TestBed.inject(ThemeService);
  });

  it('devrait être créé', () => {
    expect(service).toBeTruthy();
  });

  it('isDark() retourne false par défaut', () => {
    expect(service.isDark()).toBe(false);
  });

  it('isDark$ émet false par défaut', (done) => {
    service.isDark$.subscribe(v => {
      expect(v).toBe(false);
      done();
    });
  });

  it('toggleTheme() passe en dark et applique [data-theme=dark]', () => {
    service.toggleTheme();
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('toggleTheme() deux fois repasse en light', () => {
    service.toggleTheme();
    service.toggleTheme();
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('toggleTheme() persiste dark dans localStorage', () => {
    service.toggleTheme();
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('toggleTheme() persiste light dans localStorage', () => {
    service.toggleTheme();
    service.toggleTheme();
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('init() restaure dark depuis localStorage', () => {
    localStorage.setItem('theme', 'dark');
    service.init();
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('init() ne change rien si localStorage est vide', () => {
    service.init();
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('isDark$ émet les changements', (done) => {
    const values: boolean[] = [];
    service.isDark$.subscribe(v => values.push(v));
    service.toggleTheme();
    service.toggleTheme();
    setTimeout(() => {
      expect(values).toEqual([false, true, false]);
      done();
    }, 0);
  });
});
