import type { BodyInfo, BmiCategory, GoalSettings } from './profile.model';
import type { GoalId, Macros, MealType } from './catalog.model';

/** `date` is the caller's local day, used to date the measurement. */
export interface ProgramRequest {
  body: BodyInfo;
  goal: GoalSettings;
  date: string;
}

export interface CreateProfileRequest extends ProgramRequest {
  name: string;
}

export interface PlanRequest {
  body: BodyInfo;
  goal: GoalSettings;
}

export interface MeasurementRequest {
  weightKg: number;
  waistCm: number | null;
}

/** Only the given fields change; a `null` load removes it. */
export interface SessionLogRequest {
  done?: boolean;
  loads?: Record<string, number | null>;
}

export type ReminderId =
  | 'upcoming'
  | 'session'
  | 'missed'
  | 'weigh-in'
  | 'waist'
  | 'recalculate'
  | 'finished';

export interface Reminder {
  id: ReminderId;
  icon: string;
  title: string;
  message: string;
}

export interface AcknowledgeRequest {
  date: string;
  ids: ReminderId[];
}

export interface GoalOption {
  goalId: GoalId;
  available: boolean;
  suggestedTargetKg: number | null;
  /** Accepted target weights, absent for goals without one. */
  target: { min: number; max: number; minMessage: string; maxMessage: string } | null;
}

export interface GoalOptionsResponse {
  bmi: number;
  bmiCategory: BmiCategory;
  goals: GoalOption[];
}

export interface MenuMeal {
  type: MealType;
  name: string;
  macros: Macros;
  ingredients: { name: string; grams: number }[];
}

export interface MenuDayView {
  meals: MenuMeal[];
  total: Macros;
  /** Calories to add as carbs and fats when the menu alone falls short. */
  topUpCalories: number;
}
