import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { Catalog } from '../models/catalog.model';
import type { NewProfile, Profile } from '../models/profile.model';

/** The only access layer to Data.json, through the local API. */
@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private readonly http = inject(HttpClient);

  readCatalog(): Observable<Catalog> {
    return this.http.get<Catalog>('/api/catalog');
  }

  readProfiles(): Observable<Profile[]> {
    return this.http.get<Profile[]>('/api/profiles');
  }

  createProfile(profile: NewProfile): Observable<Profile> {
    return this.http.post<Profile>('/api/profiles', profile);
  }

  updateProfile(profile: Profile): Observable<Profile> {
    return this.http.put<Profile>(`/api/profiles/${encodeURIComponent(profile.id)}`, profile);
  }

  deleteProfile(id: string): Observable<void> {
    return this.http.delete<void>(`/api/profiles/${encodeURIComponent(id)}`);
  }
}
