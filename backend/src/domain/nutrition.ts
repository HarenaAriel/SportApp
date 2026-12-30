import type { MenuDayView } from '@shared/api.model';
import type { Catalog, Food, Goal, Macros, Meal, MenuDay } from '@shared/catalog.model';
import type { ActivityLevel, BodyInfo, DailyTargets, Plan, Sex } from '@shared/profile.model';
import { bmi, MIN_HEALTHY_BMI, weightAtBmi } from './bmi.ts';

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};
const MIN_CALORIES: Record<Sex, number> = { female: 1200, male: 1500 };
/** Above this BMI, extra body weight should not inflate protein and fat needs. */
const MACRO_REFERENCE_MAX_BMI = 27;

/** Mifflin-St Jeor estimate, adjusted by the goal's calorie and macro rules. */
export function dailyTargets(
  body: BodyInfo,
  targetWeightKg: number | null,
  goal: Pick<Goal, 'calorieAdjustment' | 'proteinPerKg' | 'fatPerKg'>,
): DailyTargets {
  const { weightKg, heightCm, age, sex } = body;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
  const maintenance = bmr * ACTIVITY_FACTOR[body.activityLevel];

  let adjustment = goal.calorieAdjustment;
  if (adjustment < 0) {
    // No deficit when underweight, and never more than a quarter of maintenance.
    adjustment =
      bmi(weightKg, heightCm) < MIN_HEALTHY_BMI ? 0 : Math.max(adjustment, -maintenance / 4);
  }
  const calories = Math.round(Math.max(maintenance + adjustment, MIN_CALORIES[sex]) / 10) * 10;

  const referenceKg = Math.min(
    weightKg,
    weightAtBmi(MACRO_REFERENCE_MAX_BMI, heightCm),
    adjustment < 0 ? (targetWeightKg ?? weightKg) : weightKg,
  );
  const proteinG = Math.round(goal.proteinPerKg * referenceKg);
  const fatG = Math.round(goal.fatPerKg * referenceKg);
  const carbsG = Math.max(0, Math.round((calories - 4 * proteinG - 9 * fatG) / 4));

  return { calories, proteinG, carbsG, fatG, maintenance: Math.round(maintenance / 10) * 10 };
}

export function sumMacros(items: Macros[]): Macros {
  const total = (key: keyof Macros) => Math.round(items.reduce((sum, m) => sum + m[key], 0));
  return {
    calories: total('calories'),
    proteinG: total('proteinG'),
    carbsG: total('carbsG'),
    fatG: total('fatG'),
  };
}

export function mealMacros(meal: Meal, foods: ReadonlyMap<string, Food>, factor = 1): Macros {
  return sumMacros(
    meal.items.map(({ foodId, grams }) => {
      const per100g = foods.get(foodId)!.per100g;
      const ratio = (grams * factor) / 100;
      return {
        calories: per100g.calories * ratio,
        proteinG: per100g.proteinG * ratio,
        carbsG: per100g.carbsG * ratio,
        fatG: per100g.fatG * ratio,
      };
    }),
  );
}

export function mealIds(day: MenuDay): string[] {
  return [day.breakfast, day.lunch, day.dinner, ...day.snacks];
}

/**
 * How much to scale a day's menu. Calories drive it, but protein may not exceed its target by
 * more than 10%; any calories still missing are meant to come from carbs and fats.
 */
export function portionFactor(target: Macros, menu: Macros): number {
  const ratio = Math.min(target.calories / menu.calories, (1.1 * target.proteinG) / menu.proteinG);
  return Math.min(1.6, Math.max(0.7, Math.floor(ratio * 20) / 20));
}

/** Below this gap, the difference with the calorie target is not worth a top-up. */
const TOP_UP_THRESHOLD = 100;

/** The plan's week with each meal's ingredients and nutrients scaled to the person. */
export function buildMenu(plan: Plan, catalog: Catalog): MenuDayView[] {
  const foods = new Map(catalog.foods.map((f) => [f.id, f]));
  const meals = new Map(catalog.meals.map((m) => [m.id, m]));

  return plan.menu.map((day) => {
    const dayMeals = mealIds(day).map((id) => {
      const meal = meals.get(id)!;
      return {
        type: meal.type,
        name: meal.name,
        macros: mealMacros(meal, foods, day.factor),
        ingredients: meal.items.map((item) => ({
          name: foods.get(item.foodId)!.name,
          grams: Math.round((item.grams * day.factor) / 5) * 5,
        })),
      };
    });
    const total = sumMacros(dayMeals.map((m) => m.macros));
    const gap = Math.round((plan.targets.calories - total.calories) / 10) * 10;
    return { meals: dayMeals, total, topUpCalories: gap >= TOP_UP_THRESHOLD ? gap : 0 };
  });
}
