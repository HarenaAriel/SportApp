import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type {
  AcknowledgeRequest,
  CreateProfileRequest,
  GoalOptionsResponse,
  MeasurementRequest,
  MenuDayView,
  PlanRequest,
  ProgramRequest,
  Reminder,
  SessionLogRequest,
} from '@shared/api.model';
import type { Catalog } from '@shared/catalog.model';
import type { BodyInfo, Plan, Profile } from '@shared/profile.model';

const id = encodeURIComponent;

/** The only place that talks to the backend. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  readCatalog(): Observable<Catalog> {
    return this.http.get<Catalog>('/api/catalog');
  }

  goalOptions(body: BodyInfo): Observable<GoalOptionsResponse> {
    return this.http.post<GoalOptionsResponse>('/api/plans/options', { body });
  }

  previewPlan(request: PlanRequest): Observable<Plan> {
    return this.http.post<Plan>('/api/plans/preview', request);
  }

  readProfiles(): Observable<Profile[]> {
    return this.http.get<Profile[]>('/api/profiles');
  }

  createProfile(request: CreateProfileRequest): Observable<Profile> {
    return this.http.post<Profile>('/api/profiles', request);
  }

  deleteProfile(profileId: string): Observable<void> {
    return this.http.delete<void>(`/api/profiles/${id(profileId)}`);
  }

  readReminders(profileId: string, date: string): Observable<Reminder[]> {
    const url = `/api/profiles/${id(profileId)}/reminders`;
    return this.http.get<Reminder[]>(url, { params: { date } });
  }

  acknowledgeReminders(profileId: string, request: AcknowledgeRequest): Observable<Profile> {
    const url = `/api/profiles/${id(profileId)}/reminders/acknowledge`;
    return this.http.post<Profile>(url, request);
  }

  readMenu(profileId: string): Observable<MenuDayView[]> {
    return this.http.get<MenuDayView[]>(`/api/profiles/${id(profileId)}/menu`);
  }

  updateProgram(profileId: string, request: ProgramRequest): Observable<Profile> {
    return this.http.put<Profile>(`/api/profiles/${id(profileId)}/program`, request);
  }

  saveMeasurement(
    profileId: string,
    date: string,
    values: MeasurementRequest,
  ): Observable<Profile> {
    return this.http.put<Profile>(`/api/profiles/${id(profileId)}/measurements/${id(date)}`, values);
  }

  removeMeasurement(profileId: string, date: string): Observable<Profile> {
    return this.http.delete<Profile>(`/api/profiles/${id(profileId)}/measurements/${id(date)}`);
  }

  updateSession(
    profileId: string,
    date: string,
    sessionId: string,
    change: SessionLogRequest,
  ): Observable<Profile> {
    const url = `/api/profiles/${id(profileId)}/sessions/${id(date)}/${id(sessionId)}`;
    return this.http.patch<Profile>(url, change);
  }
}
