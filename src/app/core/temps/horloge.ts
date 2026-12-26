import { InjectionToken } from '@angular/core';

/** Instant présent. Injecté plutôt que lu directement (`new Date()`) : les règles qui dépendent du temps se testent. */
export type Horloge = () => Date;

export const HORLOGE = new InjectionToken<Horloge>('Horloge', {
  providedIn: 'root',
  factory: () => () => new Date(),
});
