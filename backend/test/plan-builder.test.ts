import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, test } from 'node:test';
import type { Catalog } from '@shared/catalog.model';
import type { BodyInfo, GoalSettings } from '@shared/profile.model';
import { mealIds } from '../src/domain/nutrition.ts';
import { buildPhases, buildPlan, durationWeeks } from '../src/domain/plan-builder.ts';

const data = JSON.parse(await readFile(new URL('../../Data.json', import.meta.url), 'utf8'));
const catalog = data.catalog as Catalog;

const body: BodyInfo = {
  sex: 'male',
  age: 30,
  heightCm: 175,
  weightKg: 80,
  waistCm: null,
  activityLevel: 'light',
  experience: 'beginner',
};
const settings: GoalSettings = { goalId: 'lose-fat', targetWeightKg: 72, startDate: '2027-01-04' };

describe('catalog in Data.json', () => {
  test('only references existing exercises, meals and foods, with nutrients', () => {
    const exercises = new Set(catalog.exercises.map((e) => e.id));
    const meals = new Set(catalog.meals.map((m) => m.id));
    const foods = new Set(catalog.foods.filter((f) => f.per100g).map((f) => f.id));

    for (const goal of catalog.goals) {
      for (const item of goal.sessions.flatMap((s) => s.exercises)) {
        assert.ok(exercises.has(item.exerciseId), item.exerciseId);
      }
      for (const id of goal.weeklyMenu.flatMap(mealIds)) assert.ok(meals.has(id), id);
    }
    for (const item of catalog.meals.flatMap((m) => m.items)) {
      assert.ok(foods.has(item.foodId), item.foodId);
    }
  });
});

describe('plan builder', () => {
  test('sizes the program on a safe weekly rate', () => {
    // 8 kg at 0.4 kg per week
    assert.equal(durationWeeks('lose-fat', 80, 72, 'beginner'), 20);
    assert.equal(durationWeeks('lose-fat', 120, 80, 'beginner'), 24);
    assert.equal(durationWeeks('lose-fat', 70, 70, 'beginner'), 12);
    assert.equal(durationWeeks('musculation', 70, null, 'intermediate'), 12);
  });

  test('covers every week with exactly one phase', () => {
    for (const weeks of [8, 12, 16, 24]) {
      const phases = buildPhases(weeks, 'beginner');
      for (let week = 1; week <= weeks; week++) {
        const matching = phases.filter((p) => week >= p.fromWeek && week <= p.toWeek);
        assert.equal(matching.length, 1, `week ${week} of ${weeks}`);
      }
    }
  });

  test('protects joints and caps beginner volume', () => {
    const plan = buildPlan({ ...body, weightKg: 100 }, settings, catalog);
    const items = plan.sessions.flatMap((s) => s.exercises);
    const ids = items.map((i) => i.exerciseId);

    assert.equal(plan.bmiCategory, 'obese');
    assert.ok(!ids.includes('reverse-lunge') && !ids.includes('push-up'));
    assert.ok(ids.includes('incline-push-up'));
    assert.doesNotMatch(items.find((i) => i.exerciseId === 'goblet-squat')!.reps, /jambe/);
    assert.ok(Math.max(...items.map((i) => i.sets)) <= 3);
    for (const session of plan.sessions) {
      const unique = new Set(session.exercises.map((e) => e.exerciseId));
      assert.equal(unique.size, session.exercises.length);
    }
  });

  test('never prescribes a deficit to an underweight person', () => {
    const plan = buildPlan({ ...body, weightKg: 54 }, { ...settings, targetWeightKg: 54 }, catalog);
    assert.equal(plan.targets.calories, plan.targets.maintenance);
  });
});
