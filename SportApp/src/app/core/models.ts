export const PROGRAM_IDS = ['lose-fat', 'build-muscle', 'musculation'] as const;

export type ProgramId = (typeof PROGRAM_IDS)[number];
export type Sex = 'female' | 'male';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface User {
  id: string;
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  waistCm: number | null;
  activityLevel: ActivityLevel;
  programId: ProgramId;
  startDate: string;
}

export interface Workout {
  id: string;
  name: string;
  kind: string;
  type: 'dumbbell' | 'bodyweight' | 'cardio';
  tip: string;
}

export interface SessionExercise {
  workoutId: string;
  sets: number;
  reps: string;
  restSeconds?: number;
}

export interface Session {
  id: string;
  name: string;
  kind: 'strength' | 'cardio' | 'recovery';
  /** Recurrence: ISO weekdays, 1 = Monday. */
  days: number[];
  durationMin: number;
  durationMax: number;
  optional?: boolean;
  exercises: SessionExercise[];
}

export interface Phase {
  fromWeek: number;
  toWeek: number;
  title: string;
  advice: string;
  maxSets?: number;
}

export interface Macros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface Nutrition {
  id: string;
  food: string;
  kind: string;
  type: MealType;
  nutrition: Macros;
}

export interface MenuDay {
  breakfast: string;
  lunch: string;
  dinner: string;
  snacks: string[];
}

export interface NutritionPlan {
  summary: string;
  calorieAdjustment: number;
  proteinPerKg: number;
  fatPerKg: number;
  advice: string[];
  weeklyMenu: MenuDay[];
}

export interface Program {
  id: ProgramId;
  name: string;
  description: string;
  durationWeeks: number;
  warmUp: string;
  coolDown: string;
  phases: Phase[];
  sessions: Session[];
  nutrition: NutritionPlan;
}

export interface Catalog {
  safety: string;
  workouts: Workout[];
  nutrition: Nutrition[];
  programs: Program[];
  foodGuide: {
    groups: { name: string; foods: string }[];
    portions: { name: string; portion: string }[];
  };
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
  /** Load in kg, keyed by workout id. */
  loads: Record<string, number>;
}

export interface AppData {
  version: 1;
  user: User | null;
  measurements: Measurement[];
  sessions: SessionLog[];
}
