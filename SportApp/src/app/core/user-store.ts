import { computed, Injectable, signal } from '@angular/core';
import { AppData, Measurement, PROGRAM_IDS, SessionLog, User } from './models';

export const STORAGE_KEY = 'sportapp.v1';

const emptyData = (): AppData => ({ version: 1, user: null, measurements: [], sessions: [] });

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const isDate = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isOptionalNumber = (value: unknown) => value === null || isNumber(value);

function isUser(u: unknown): u is User {
  return (
    isObject(u) &&
    typeof u['id'] === 'string' &&
    typeof u['name'] === 'string' &&
    ['female', 'male'].includes(u['sex'] as string) &&
    ['sedentary', 'light', 'moderate', 'active'].includes(u['activityLevel'] as string) &&
    PROGRAM_IDS.includes(u['programId'] as User['programId']) &&
    ['age', 'heightCm', 'weightKg', 'targetWeightKg'].every((key) => isNumber(u[key])) &&
    isOptionalNumber(u['waistCm']) &&
    isDate(u['startDate'])
  );
}

export function isAppData(data: unknown): data is AppData {
  return (
    isObject(data) &&
    data['version'] === 1 &&
    (data['user'] === null || isUser(data['user'])) &&
    Array.isArray(data['measurements']) &&
    data['measurements'].every(
      (m) =>
        isObject(m) && isDate(m['date']) && isNumber(m['weightKg']) && isOptionalNumber(m['waistCm']),
    ) &&
    Array.isArray(data['sessions']) &&
    data['sessions'].every(
      (s) =>
        isObject(s) &&
        isDate(s['date']) &&
        typeof s['sessionId'] === 'string' &&
        typeof s['done'] === 'boolean' &&
        isObject(s['loads']) &&
        Object.values(s['loads']).every(isNumber),
    )
  );
}

function parse(text: string): AppData | null {
  try {
    const data: unknown = JSON.parse(text);
    return isAppData(data) ? data : null;
  } catch {
    return null;
  }
}

function load(): AppData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return emptyData();
  const data = parse(stored);
  if (data) return data;
  // Keep unreadable data aside so the next save does not destroy it.
  localStorage.setItem(`${STORAGE_KEY}.invalid`, stored);
  return emptyData();
}

@Injectable({ providedIn: 'root' })
export class UserStore {
  private readonly data = signal<AppData>(load());

  readonly user = computed(() => this.data().user);
  /** Oldest first. */
  readonly measurements = computed(() =>
    [...this.data().measurements].sort((a, b) => a.date.localeCompare(b.date)),
  );
  readonly sessions = computed(() => this.data().sessions);
  readonly latest = computed(() => this.measurements().at(-1));
  readonly currentWeightKg = computed(() => this.latest()?.weightKg ?? this.user()?.weightKg ?? 0);
  readonly currentWaistCm = computed(
    () =>
      this.measurements()
        .filter((m) => m.waistCm !== null)
        .at(-1)?.waistCm ?? null,
  );

  saveProfile(user: User, today: string): void {
    const changed =
      !this.latest() ||
      user.weightKg !== this.currentWeightKg() ||
      user.waistCm !== this.currentWaistCm();
    this.update((data) => ({ ...data, user }));
    if (changed) {
      this.saveMeasurement({ date: today, weightKg: user.weightKg, waistCm: user.waistCm });
    }
  }

  /** One measurement per day: saving again replaces it. */
  saveMeasurement(measurement: Measurement): void {
    this.update((data) => ({
      ...data,
      measurements: [...data.measurements.filter((m) => m.date !== measurement.date), measurement],
    }));
  }

  removeMeasurement(date: string): void {
    this.update((data) => ({
      ...data,
      measurements: data.measurements.filter((m) => m.date !== date),
    }));
  }

  log(date: string, sessionId: string): SessionLog | undefined {
    return this.sessions().find((s) => s.date === date && s.sessionId === sessionId);
  }

  setDone(date: string, sessionId: string, done: boolean): void {
    this.updateLog(date, sessionId, (log) => ({ ...log, done }));
  }

  setLoad(date: string, sessionId: string, workoutId: string, kg: number | null): void {
    this.updateLog(date, sessionId, (log) => {
      const loads = { ...log.loads };
      if (kg === null) delete loads[workoutId];
      else loads[workoutId] = kg;
      return { ...log, loads };
    });
  }

  lastLoad(workoutId: string, before: string): number | undefined {
    return this.sessions()
      .filter((s) => s.date < before && workoutId in s.loads)
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.loads[workoutId];
  }

  exportJson(): string {
    return JSON.stringify(this.data(), null, 2);
  }

  importJson(text: string): boolean {
    const data = parse(text);
    if (data) this.update(() => data);
    return data !== null;
  }

  reset(): void {
    this.update(emptyData);
  }

  private updateLog(date: string, sessionId: string, change: (log: SessionLog) => SessionLog) {
    const current = this.log(date, sessionId) ?? { date, sessionId, done: false, loads: {} };
    this.update((data) => ({
      ...data,
      sessions: [
        ...data.sessions.filter((s) => s.date !== date || s.sessionId !== sessionId),
        change(current),
      ],
    }));
  }

  private update(change: (data: AppData) => AppData): void {
    this.data.update(change);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data()));
  }
}
