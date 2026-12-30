import { ActivityLevel, Macros, NutritionPlan, Sex, User } from './models';

export const MIN_HEALTHY_BMI = 18.5;

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

const MIN_CALORIES: Record<Sex, number> = { female: 1200, male: 1500 };

export function bmi(weightKg: number, heightCm: number): number {
  return weightKg / (heightCm / 100) ** 2;
}

export interface DailyTargets extends Macros {
  maintenance: number;
}

/** Mifflin-St Jeor estimate, adjusted by the program's calorie and macro rules. */
export function dailyTargets(user: User, weightKg: number, plan: NutritionPlan): DailyTargets {
  const bmr =
    10 * weightKg + 6.25 * user.heightCm - 5 * user.age + (user.sex === 'male' ? 5 : -161);
  const maintenance = bmr * ACTIVITY_FACTOR[user.activityLevel];

  const underweight = bmi(weightKg, user.heightCm) < MIN_HEALTHY_BMI;
  const adjustment = underweight ? Math.max(0, plan.calorieAdjustment) : plan.calorieAdjustment;
  const calories = Math.round(Math.max(maintenance + adjustment, MIN_CALORIES[user.sex]) / 10) * 10;

  // In a deficit, base macros on the target weight so excess fat mass does not inflate them.
  const referenceKg = adjustment < 0 ? Math.min(weightKg, user.targetWeightKg) : weightKg;
  const proteinG = Math.round(plan.proteinPerKg * referenceKg);
  const fatG = Math.round(plan.fatPerKg * referenceKg);
  const carbsG = Math.max(0, Math.round((calories - 4 * proteinG - 9 * fatG) / 4));

  return { calories, proteinG, carbsG, fatG, maintenance: Math.round(maintenance / 10) * 10 };
}

/**
 * How much to scale a day's menu. Calories drive it, but protein may not exceed its target by
 * more than 10%; any calories still missing are meant to come from carbs and fats.
 */
export function portionFactor(target: Macros, menu: Macros): number {
  const ratio = Math.min(target.calories / menu.calories, (1.1 * target.proteinG) / menu.proteinG);
  return Math.min(1.6, Math.max(0.7, Math.floor(ratio * 20) / 20));
}

export function sumMacros(items: Macros[], factor = 1): Macros {
  const total = (key: keyof Macros) =>
    Math.round(items.reduce((sum, item) => sum + item[key], 0) * factor);
  return {
    calories: total('calories'),
    proteinG: total('proteinG'),
    carbsG: total('carbsG'),
    fatG: total('fatG'),
  };
}
