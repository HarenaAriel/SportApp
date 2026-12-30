import { Routes } from '@angular/router';
import { activeProfileGuard } from './core/guards/active-profile.guard';

const onboarding = () =>
  import('./features/onboarding/onboarding').then((m) => m.Onboarding);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'SportApp',
    loadComponent: () => import('./features/launch/welcome').then((m) => m.Welcome),
  },
  { path: 'profil/nouveau', title: 'Nouveau profil · SportApp', loadComponent: onboarding },
  {
    path: 'profil/modifier',
    title: 'Recalculer mon programme · SportApp',
    canActivate: [activeProfileGuard],
    data: { mode: 'edit' },
    loadComponent: onboarding,
  },
  {
    path: '',
    canActivateChild: [activeProfileGuard],
    children: [
      {
        path: 'programme',
        title: 'Programme · SportApp',
        loadComponent: () => import('./features/program/program').then((m) => m.Program),
      },
      {
        path: 'aujourdhui',
        title: 'Aujourd’hui · SportApp',
        loadComponent: () => import('./features/today/today').then((m) => m.Today),
      },
      {
        path: 'nutrition',
        title: 'Nutrition · SportApp',
        loadComponent: () => import('./features/nutrition/nutrition').then((m) => m.Nutrition),
      },
      {
        path: 'progres',
        title: 'Progrès · SportApp',
        loadComponent: () => import('./features/progress/progress').then((m) => m.Progress),
      },
      {
        path: 'profil',
        title: 'Mon profil · SportApp',
        loadComponent: () => import('./features/profile/profile').then((m) => m.ProfilePage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
