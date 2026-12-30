import { inject, Injectable } from '@angular/core';
import { buildPlan } from '../domain/plan-builder';
import type { BodyInfo, GoalSettings, Measurement, SessionLog } from '../models/profile.model';
import { CatalogStore } from './catalog.store';
import { ProfileStore } from './profile.store';

const LEGACY_KEY = 'sportapp.v1';

interface LegacyData {
  user: (Omit<BodyInfo, 'experience'> & {
    name: string;
    programId: GoalSettings['goalId'];
    targetWeightKg: number;
    startDate: string;
  }) | null;
  measurements: Measurement[];
  sessions: SessionLog[];
}

/** Moves the profile saved in the browser by the first version into the database. */
@Injectable({ providedIn: 'root' })
export class LegacyProfileImporter {
  private readonly catalog = inject(CatalogStore);
  private readonly profiles = inject(ProfileStore);

  async run(): Promise<void> {
    const stored = localStorage.getItem(LEGACY_KEY);
    if (!stored) return;
    try {
      const { user, measurements, sessions } = JSON.parse(stored) as LegacyData;
      if (user) {
        const body: BodyInfo = {
          sex: user.sex,
          age: user.age,
          heightCm: user.heightCm,
          weightKg: user.weightKg,
          waistCm: user.waistCm,
          activityLevel: user.activityLevel,
          experience: 'beginner',
        };
        const goal: GoalSettings = {
          goalId: user.programId,
          targetWeightKg: user.programId === 'musculation' ? null : user.targetWeightKg,
          startDate: user.startDate,
        };
        await this.profiles.create({
          name: user.name,
          body,
          goal,
          plan: buildPlan(body, goal, this.catalog.catalog()),
          measurements,
          sessionLogs: sessions,
        });
      }
      localStorage.removeItem(LEGACY_KEY);
    } catch (error) {
      // Keep the old data in place so nothing is lost; it is retried at the next launch.
      console.error('Import of the previous profile failed', error);
    }
  }
}
