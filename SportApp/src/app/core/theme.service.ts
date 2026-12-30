import { DOCUMENT, inject, Injectable, signal } from '@angular/core';

const KEY = 'sportapp.theme';

/** Light or dark appearance, a device preference rather than profile data. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;
  readonly dark = signal(
    (localStorage.getItem(KEY) ??
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark',
  );

  constructor() {
    this.apply();
  }

  toggle(): void {
    this.dark.update((dark) => !dark);
    localStorage.setItem(KEY, this.dark() ? 'dark' : 'light');
    this.apply();
  }

  private apply(): void {
    this.root.classList.toggle('dark', this.dark());
  }
}
