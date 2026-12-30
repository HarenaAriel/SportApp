import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ProfileStore } from '../data/profile.store';

export const activeProfileGuard: CanActivateFn = () =>
  inject(ProfileStore).active() ? true : inject(Router).parseUrl('/');
