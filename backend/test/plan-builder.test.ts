import data from '../../../../Data.json';
import type { Catalog } from '../models/catalog.model';
import type { BodyInfo } from '../models/profile.model';
import { mealIds } from './nutrition';
import { buildPhases, buildPlan, durationWeeks } from './plan-builder';

const catalog = data.catalog as unknown as Catalog;
const body: BodyInfo = {
  sex: 'male',
  age: 30,
  heightCm: 175,
  weightKg: 80,
  waistCm: null,
  activityLevel: 'light',
  experience: 'beginner',
};
const settings = { goalId: 'lose-fat', targetWeightKg: 72, startDate: '2027-01-04' } as const;

describe('catalog in Data.json', () => {
  it('only references existing exercises, meals and foods, with nutrients', () => {
    const exercises = new Set(catalog.exercises.map((e) => e.id));
    const meals = new Set(catalog.meals.map((m) => m.id));
    const foods = new Set(catalog.foods.filter((f) => f.per100g).map((f) => f.id));

    for (const goal of catalog.goals) {
      for (const item of goal.sessions.flatMap((s) => s.exercises)) {
        expect(exercises).toContain(item.exerciseId);
      }
      for (const id of goal.weeklyMenu.flatMap(mealIds)) expect(meals).toContain(id);
    }
    for (const item of catalog.meals.flatMap((m) => m.items)) expect(foods).toContain(item.foodId);
  });
});

describe('plan builder', () => {
  it('sizes the program on a safe weekly rate', () => {
    // 8 kg at 0.4 kg per week
    expect(durationWeeks('lose-fat', 80, 72, 'beginner')).toBe(20);
    expect(durationWeeks('lose-fat', 120, 80, 'beginner')).toBe(24);
    expect(durationWeeks('lose-fat', 70, 70, 'beginner')).toBe(12);
    expect(durationWeeks('musculation', 70, null, 'intermediate')).toBe(12);
  });

  it('covers every week with exactly one phase', () => {
    for (const weeks of [8, 12, 16, 24]) {
      const phases = buildPhases(weeks, 'beginner');
      for (let week = 1; week <= weeks; week++) {
        expect(phases.filter((p) => week >= p.fromWeek && week <= p.toWeek)).toHaveLength(1);
      }
    }
  });

  it('builds a complete plan for every goal', () => {
    for (const goal of catalog.goals) {
      const plan = buildPlan(body, { ...settings, goalId: goal.id }, catalog);
      expect(plan.menu).toHaveLength(7);
      expect(plan.sessions.length).toBeGreaterThan(0);
      expect(plan.targets.calories).toBeGreaterThanOrEqual(1500);
    }
  });

  it('protects joints and caps beginner volume', () => {
    const plan = buildPlan({ ...body, weightKg: 100 }, settings, catalog);
    const items = plan.sessions.flatMap((s) => s.exercises);
    const ids = items.map((i) => i.exerciseId);

    expect(plan.bmiCategory).toBe('obese');
    expect(ids).not.toContain('reverse-lunge');
    expect(ids).not.toContain('push-up');
    expect(ids).toContain('incline-push-up');
    expect(items.find((i) => i.exerciseId === 'goblet-squat')?.reps).not.toContain('jambe');
    expect(Math.max(...items.map((i) => i.sets))).toBeLessThanOrEqual(3);
    for (const session of plan.sessions) {
      expect(new Set(session.exercises.map((e) => e.exerciseId)).size).toBe(
        session.exercises.length,
      );
    }
  });

  it('never prescribes a deficit to an underweight person', () => {
    const plan = buildPlan({ ...body, weightKg: 54 }, { ...settings, targetWeightKg: 54 }, catalog);
    expect(plan.targets.calories).toBe(plan.targets.maintenance);
  });
});
