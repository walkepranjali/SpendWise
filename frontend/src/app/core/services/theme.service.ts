import { Injectable, signal, effect } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  isDark = signal<boolean>(localStorage.getItem('spendwise_theme') === 'dark');

  constructor() {
    effect(() => {
      const dark = this.isDark();
      if (dark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('spendwise_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('spendwise_theme', 'light');
      }
    });
  }

  toggleTheme(): void {
    this.isDark.update(prev => !prev);
  }
}
