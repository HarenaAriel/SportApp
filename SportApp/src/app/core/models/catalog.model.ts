export type GoalId = 'lose-fat' | 'build-muscle' | 'musculation';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type Equipment = 'dumbbell' | 'bodyweight' | 'cardio';
export type PhaseKind = 'learning' | 'progression' | 'deload' | 'review';

export type MovementKind =
  | 'squat'
  | 'lunge'
  | 'hinge'
  | 'bridge'
  | 'calf'
  | 'row'
  | 'press'
  | 'fly'
  | 'overhead'
  | 'raise'
  | 'curl'
  | 'extension'
  | 'pushup'
  | 'plank'
  | 'core'
  | 'back'
  | 'walk';

export interface Exercise {
  id: string;
  /** Identifier in free-exercise-db, when the exercise comes from it. */
  sourceId: string | null;
  name: string;
  kind: MovementKind;
  equipment: Equipment;
  muscles: string;
  compound?: boolean;
  /** Gentler alternative used when joints need protecting. */
  lowImpactId?: string;
  instructions: string[];
}

export interface Macros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface Food {
  id: string;
  name: string;
  /** USDA FoodData Central identifier. */
  fdcId: number;
  per100g: Macros;
}

export interface Meal {
  id: string;
  name: string;
  type: MealType;
  items: { foodId: string; grams: number }[];
}

export interface SessionExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSeconds?: number;
}

export interface Session {
  id: string;
  name: string;
  kind: 'strength' | 'cardio' | 'recovery';
  /** ISO weekdays, 1 = Monday. */
  days: number[];
  durationMin: number;
  durationMax: number;
  optional?: boolean;
  exercises: SessionExercise[];
}

export interface MenuDay {
  breakfast: string;
  lunch: string;
  dinner: string;
  snacks: string[];
}

export interface Goal {
  id: GoalId;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  calorieAdjustment: number;
  proteinPerKg: number;
  fatPerKg: number;
  nutritionSummary: string;
  advice: string[];
  warmUp: string;
  coolDown: string;
  phaseAdvice: Record<PhaseKind, string>;
  sessions: Session[];
  weeklyMenu: MenuDay[];
}

export interface Catalog {
  safety: string;
  sources: { label: string; url: string }[];
  exercises: Exercise[];
  foods: Food[];
  meals: Meal[];
  goals: Goal[];
  foodGuide: { groups: { name: string; icon: string; foods: string }[] };
}
