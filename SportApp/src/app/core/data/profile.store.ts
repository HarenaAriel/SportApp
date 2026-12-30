import { computed, inject, Injectable, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import type { Measurement, NewProfile, Profile, SessionLog } from '../models/profile.model';
import { DatabaseService } from './database.service';

@Injectable({ providedIn: 'root' })
export class ProfileStore {
  private readonly database = inject(DatabaseService);
  private readonly snackBar = inject(MatSnackBar);

  private readonly items = signal<Profile[]>([]);
  private readonly activeId = signal<string | null>(null);
  private writes: Promise<unknown> = Promise.resolve();

  readonly profiles = this.items.asReadonly();
  readonly active = computed(() => this.items().find((p) => p.id === this.activeId()) ?? null);
  /** Oldest first. */
  readonly measurements = computed(() =>
    [...(this.active()?.measurements ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
  );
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
    this.items.set(await firstValueFrom(this.database.readProfiles()));
  }

  select(id: string | null): void {
    this.activeId.set(id);
  }

  async create(profile: NewProfile): Promise<Profile> {
    const created = await firstValueFrom(this.database.createProfile(profile));
    this.items.update((items) => [...items, created]);
    return created;
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.database.deleteProfile(id));
    this.items.update((items) => items.filter((p) => p.id !== id));
    if (this.activeId() === id) this.activeId.set(null);
  }

  saveMeasurement(measurement: Measurement): Promise<boolean> {
    return this.update((profile) => ({
      ...profile,
      measurements: [
        ...profile.measurements.filter((m) => m.date !== measurement.date),
        measurement,
      ],
    }));
  }

  removeMeasurement(date: string): Promise<boolean> {
    return this.update((profile) => ({
      ...profile,
      measurements: profile.measurements.filter((m) => m.date !== date),
    }));
  }

  sessionLog(date: string, sessionId: string): SessionLog | undefined {
    return this.active()?.sessionLogs.find((l) => l.date === date && l.sessionId === sessionId);
  }

  setDone(date: string, sessionId: string, done: boolean): Promise<boolean> {
    return this.updateLog(date, sessionId, (log) => ({ ...log, done }));
  }

  setLoad(date: string, sessionId: string, exerciseId: string, kg: number | null) {
    return this.updateLog(date, sessionId, (log) => {
      const loads = { ...log.loads };
      if (kg === null) delete loads[exerciseId];
      else loads[exerciseId] = kg;
      return { ...log, loads };
    });
  }

  lastLoad(exerciseId: string, before: string): number | undefined {
    return (this.active()?.sessionLogs ?? [])
      .filter((l) => l.date < before && exerciseId in l.loads)
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.loads[exerciseId];
  }

  /** Applies a change to the active profile at once, then saves it to the database. */
  update(change: (profile: Profile) => Profile): Promise<boolean> {
    const current = this.active();
    if (!current) return Promise.resolve(false);

    const next = change(current);
    this.items.update((items) => items.map((p) => (p.id === next.id ? next : p)));

    // Writes are sent in order so an older state can never overwrite a newer one.
    const result = this.writes.then(async () => {
      try {
        await firstValueFrom(this.database.updateProfile(next));
        return true;
      } catch {
        this.snackBar.open('Enregistrement impossible. Vérifiez que le serveur tourne.', 'OK');
        await this.load().catch(() => undefined);
        return false;
      }
    });
    this.writes = result;
    return result;
  }

  private updateLog(date: string, sessionId: string, change: (log: SessionLog) => SessionLog) {
    const log = change(
      this.sessionLog(date, sessionId) ?? { date, sessionId, done: false, loads: {} },
    );
    return this.update((profile) => ({
      ...profile,
      sessionLogs: [
        ...profile.sessionLogs.filter((l) => l.date !== date || l.sessionId !== sessionId),
        log,
      ],
    }));
  }
}
