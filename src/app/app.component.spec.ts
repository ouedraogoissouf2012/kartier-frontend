import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { ThemeService } from './core/theme/theme.service';
import { provideRouter } from '@angular/router';

describe('AppComponent', () => {
  let themeInitSpy: jasmine.Spy;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const themeService = TestBed.inject(ThemeService);
    themeInitSpy = spyOn(themeService, 'init');
  });

  it('devrait être créé', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('devrait appeler ThemeService.init() au démarrage (ngOnInit)', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges(); // déclenche ngOnInit
    expect(themeInitSpy).toHaveBeenCalledTimes(1);
  });
});
