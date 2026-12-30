import { computed, inject, Injectable, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom, Observable } from 'rxjs';
import type {
  AcknowledgeRequest,
  CreateProfileRequest,
  MeasurementRequest,
  ProgramRequest,
} from '@shared/api.model';
import type { Profile, SessionLog } from '@shared/profile.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ProfileStore {
  private readonly api = inject(ApiService);
  private readonly snackBar = inject(MatSnackBar);

  private readonly items = signal<Profile[]>([]);
  private readonly activeId = signal<string | null>(null);
  private writes: Promise<unknown> = Promise.resolve();

  readonly profiles = this.items.asReadonly();
  readonly active = computed(() => this.items().find((p) => p.id === this.activeId()) ?? null);
  /** Oldest first. */
  readonly measurements = computed(() => this.active()?.measurements ?? []);
  readonly currentWeightKg = computed(
    () => this.measurements().at(-1)?.weightKg ?? this.active()?.body.weightKg ?? 0,
  );
  readonly currentWaistCm = computed(
    () =>
      this.measurements()
        .filter((m) => m.waistCm !== null)
        .at(-1)?.waistCm ?? null,
  );

  async load(): Promise<void> {
    this.items.set(await firstValueFrom(this.api.readProfiles()));
  }

  select(id: string | null): void {
    this.activeId.set(id);
  }

  async create(request: CreateProfileRequest): Promise<Profile> {
    const created = await firstValueFrom(this.api.createProfile(request));
    this.items.update((items) => [...items, created]);
    return created;
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.api.deleteProfile(id));
    this.items.update((items) => items.filter((p) => p.id !== id));
    if (this.activeId() === id) this.activeId.set(null);
  }

  acknowledgeReminders(profileId: string, request: AcknowledgeRequest): Promise<boolean> {
    return this.save((id) => this.api.acknowledgeReminders(id, request), profileId);
  }

  updateProgram(request: ProgramRequest): Promise<boolean> {
    return this.save((id) => this.api.updateProgram(id, request));
  }

  saveMeasurement(date: string, values: MeasurementRequest): Promise<boolean> {
    return this.save((id) => this.api.saveMeasurement(id, date, values));
  }

  removeMeasurement(date: string): Promise<boolean> {
    return this.save((id) => this.api.removeMeasurement(id, date));
  }

  sessionLog(date: string, sessionId: string): SessionLog | undefined {
    return this.active()?.sessionLogs.find((l) => l.date === date && l.sessionId === sessionId);
  }

  setDone(date: string, sessionId: string, done: boolean): Promise<boolean> {
    return this.save((id) => this.api.updateSession(id, date, sessionId, { done }));
  }

  setLoad(date: string, sessionId: string, exerciseId: string, kg: number | null) {
    return this.save((id) =>
      this.api.updateSession(id, date, sessionId, { loads: { [exerciseId]: kg } }),
    );
  }

  lastLoad(exerciseId: string, before: string): number | undefined {
    return (this.active()?.sessionLogs ?? [])
      .filter((l) => l.date < before && exerciseId in l.loads)
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.loads[exerciseId];
  }

  /** Sends a change for a profile and keeps the version the server returns. */
  private save(
    request: (profileId: string) => Observable<Profile>,
    id = this.activeId(),
  ): Promise<boolean> {
    if (!id) return Promise.resolve(false);

    // Requests are sent in order so an older response never replaces a newer one.
    const result = this.writes.then(async () => {
      try {
        const saved = await firstValueFrom(request(id));
        this.items.update((items) => items.map((p) => (p.id === saved.id ? saved : p)));
        return true;
      } catch {
        this.snackBar.open('Enregistrement impossible. Vérifiez que le serveur tourne.', 'OK');
        return false;
      }
    });
    this.writes = result;
    return result;
  }
}
