import type {
  AcknowledgeRequest,
  CreateProfileRequest,
  MeasurementRequest,
  MenuDayView,
  ProgramRequest,
  Reminder,
  SessionLogRequest,
} from '@shared/api.model';
import type { Measurement, Profile, SessionLog } from '@shared/profile.model';
import { buildMenu } from '../domain/nutrition.ts';
import { pendingReminders } from '../domain/reminders.ts';
import { NotFoundError } from '../errors.ts';
import type { ProfileRepository } from '../repositories/profile.repository.ts';
import { createPlan } from './plan.service.ts';

const withMeasurement = (measurements: Measurement[], next: Measurement) =>
  [...measurements.filter((m) => m.date !== next.date), next].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

export class ProfileService {
  private readonly profiles: ProfileRepository;

  constructor(profiles: ProfileRepository) {
    this.profiles = profiles;
  }

  list(): Promise<Profile[]> {
    return this.profiles.list();
  }

  create({ name, body, goal, date }: CreateProfileRequest): Promise<Profile> {
    return this.profiles.create(name, (catalog) => ({
      name,
      body,
      ...createPlan(body, goal, catalog),
      measurements: [{ date, weightKg: body.weightKg, waistCm: body.waistCm }],
      sessionLogs: [],
    }));
  }

  /** Recomputes the program, recording a measurement when weight or waist changed. */
  updateProgram(id: string, { body, goal, date }: ProgramRequest): Promise<Profile> {
    return this.profiles.update(id, (profile, catalog) => {
      const weight = profile.measurements.at(-1)?.weightKg;
      const waist = profile.measurements.findLast((m) => m.waistCm !== null)?.waistCm ?? null;
      const changed = body.weightKg !== weight || body.waistCm !== waist;
      return {
        ...profile,
        body,
        ...createPlan(body, goal, catalog),
        measurements: changed
          ? withMeasurement(profile.measurements, {
              date,
              weightKg: body.weightKg,
              waistCm: body.waistCm,
            })
          : profile.measurements,
      };
    });
  }

  saveMeasurement(id: string, date: string, values: MeasurementRequest): Promise<Profile> {
    return this.profiles.update(id, (profile) => ({
      ...profile,
      measurements: withMeasurement(profile.measurements, { date, ...values }),
    }));
  }

  removeMeasurement(id: string, date: string): Promise<Profile> {
    return this.profiles.update(id, (profile) => ({
      ...profile,
      measurements: profile.measurements.filter((m) => m.date !== date),
    }));
  }

  updateSession(
    id: string,
    date: string,
    sessionId: string,
    { done, loads = {} }: SessionLogRequest,
  ): Promise<Profile> {
    return this.profiles.update(id, (profile) => {
      if (!profile.plan.sessions.some((s) => s.id === sessionId)) {
        throw new NotFoundError('Séance introuvable');
      }
      const same = (l: SessionLog) => l.date === date && l.sessionId === sessionId;
      const log = profile.sessionLogs.find(same) ?? { date, sessionId, done: false, loads: {} };

      const nextLoads = { ...log.loads };
      for (const [exerciseId, kg] of Object.entries(loads)) {
        if (kg === null) delete nextLoads[exerciseId];
        else nextLoads[exerciseId] = kg;
      }
      return {
        ...profile,
        sessionLogs: [
          ...profile.sessionLogs.filter((l) => !same(l)),
          { ...log, done: done ?? log.done, loads: nextLoads },
        ],
      };
    });
  }

  async reminders(id: string, date: string): Promise<Reminder[]> {
    const { profile } = await this.profiles.get(id);
    return pendingReminders(profile, date);
  }

  acknowledgeReminders(id: string, { date, ids }: AcknowledgeRequest): Promise<Profile> {
    return this.profiles.update(id, (profile) => {
      const seen =
        profile.acknowledgedReminders?.date === date ? profile.acknowledgedReminders.ids : [];
      return {
        ...profile,
        acknowledgedReminders: { date, ids: [...new Set([...seen, ...ids])] },
      };
    });
  }

  async menu(id: string): Promise<MenuDayView[]> {
    const { profile, catalog } = await this.profiles.get(id);
    return buildMenu(profile.plan, catalog);
  }

  remove(id: string): Promise<void> {
    return this.profiles.remove(id);
  }
}
