import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _key = 'theme';
  private readonly _dark$ = new BehaviorSubject<boolean>(false);

  readonly isDark$ = this._dark$.asObservable();

  init(): void {
    const saved = localStorage.getItem(this._key);
    if (saved === 'dark') {
      this._apply(true);
    }
  }

  toggleTheme(): void {
    this._apply(!this._dark$.value);
  }

  isDark(): boolean {
    return this._dark$.value;
  }

  private _apply(dark: boolean): void {
    this._dark$.next(dark);
    localStorage.setItem(this._key, dark ? 'dark' : 'light');
    if (dark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
}
