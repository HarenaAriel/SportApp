import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CatalogService } from './core/catalog.service';
import { UserStore } from './core/user-store';

@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatToolbarModule,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  protected readonly catalog = inject(CatalogService).resource;
  protected readonly store = inject(UserStore);
  protected readonly links = [
    { path: '/aujourdhui', label: 'Aujourd’hui', icon: 'today' },
    { path: '/programme', label: 'Programme', icon: 'fitness_center' },
    { path: '/nutrition', label: 'Nutrition', icon: 'restaurant' },
    { path: '/progres', label: 'Progrès', icon: 'monitoring' },
    { path: '/profil', label: 'Profil', icon: 'person' },
  ];
}
