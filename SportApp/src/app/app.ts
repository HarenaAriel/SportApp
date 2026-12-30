import { Component, inject, resource } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CatalogStore } from './core/data/catalog.store';
import { LegacyProfileImporter } from './core/data/legacy-profile.importer';
import { ProfileStore } from './core/data/profile.store';
import { ThemeService } from './core/theme.service';

@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly catalog = inject(CatalogStore);
  private readonly importer = inject(LegacyProfileImporter);
  private readonly router = inject(Router);
  protected readonly profiles = inject(ProfileStore);
  protected readonly theme = inject(ThemeService);

  protected readonly data = resource({
    loader: async () => {
      await Promise.all([this.catalog.load(), this.profiles.load()]);
      await this.importer.run();
      return true;
    },
  });

  protected readonly links = [
    { path: '/programme', label: 'Programme', icon: 'calendar_month' },
    { path: '/aujourdhui', label: 'Aujourd’hui', icon: 'today' },
    { path: '/nutrition', label: 'Nutrition', icon: 'restaurant' },
    { path: '/progres', label: 'Progrès', icon: 'insights' },
  ];

  protected switchProfile(): void {
    this.router.navigateByUrl('/');
  }
}
