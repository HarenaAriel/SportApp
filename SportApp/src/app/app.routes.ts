import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { UserStore } from './core/user-store';

const hasProfile: CanActivateFn = () =>
  inject(UserStore).user() ? true : inject(Router).parseUrl('/profil');

export const routes: Routes = [
  {
    path: 'profil',
    title: 'Profil · SportApp',
    loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
  },
  {
    path: 'aujourdhui',
    title: 'Aujourd’hui · SportApp',
    canActivate: [hasProfile],
    loadComponent: () => import('./features/today/today').then((m) => m.Today),
  },
  {
    path: 'programme',
    title: 'Programme · SportApp',
    canActivate: [hasProfile],
    loadComponent: () => import('./features/program/program-page').then((m) => m.ProgramPage),
  },
  {
    path: 'nutrition',
    title: 'Nutrition · SportApp',
    canActivate: [hasProfile],
    loadComponent: () => import('./features/nutrition/nutrition-page').then((m) => m.NutritionPage),
  },
  {
    path: 'progres',
    title: 'Progrès · SportApp',
    canActivate: [hasProfile],
    loadComponent: () => import('./features/progress/progress').then((m) => m.Progress),
  },
  { path: '**', redirectTo: 'aujourdhui' },
];
