import type { GoalId, Macros, MenuDay, PhaseKind, Session } from './catalog.model';

export type Sex = 'female' | 'male';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type Experience = 'beginner' | 'intermediate';
export type BmiCategory = 'underweight' | 'healthy' | 'overweight' | 'obese';

export interface BodyInfo {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  waistCm: number | null;
  activityLevel: ActivityLevel;
  experience: Experience;
}

export interface GoalSettings {
  goalId: GoalId;
  targetWeightKg: number | null;
  startDate: string;
}

export interface Phase {
  fromWeek: number;
  toWeek: number;
  kind: PhaseKind;
  maxSets?: number;
}

export interface DailyTargets extends Macros {
  maintenance: number;
}

export interface PlanDay extends MenuDay {
  /** Portion multiplier applied to that day's meals. */
  factor: number;
}

/** The program assigned to a profile, computed when the profile is created or recalculated. */
export interface Plan {
  bmi: number;
  bmiCategory: BmiCategory;
  durationWeeks: number;
  targets: DailyTargets;
  phases: Phase[];
  sessions: Session[];
  menu: PlanDay[];
  /** Explains how the program was adapted to this person. */
  notes: string[];
}
export interface Measurement {
  date: string;
  weightKg: number;
  waistCm: number | null;
}

export interface SessionLog {
  date: string;
  sessionId: string;
  done: boolean;
  /** Load in kg, keyed by exercise id. */
  loads: Record<string, number>;
}

export interface Profile {
  id: string;
  name: string;
  createdAt: string;
  body: BodyInfo;
  goal: GoalSettings;
  plan: Plan;
  measurements: Measurement[];
  sessionLogs: SessionLog[];
  /** Reminders validated on the given day, so they are not shown again that day. */
  acknowledgedReminders?: { date: string; ids: string[] };
}
