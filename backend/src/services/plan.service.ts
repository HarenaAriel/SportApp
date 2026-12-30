import type { GoalOptionsResponse } from '@shared/api.model';
import type { Catalog } from '@shared/catalog.model';
import type { BodyInfo, GoalSettings, Plan } from '@shared/profile.model';
import { bmi, bmiCategory } from '../domain/bmi.ts';
import {
  buildPlan,
  isGoalAvailable,
  suggestedTargetWeight,
  targetRange,
} from '../domain/plan-builder.ts';
import { ValidationError } from '../errors.ts';

export function goalOptions(body: BodyInfo, catalog: Catalog): GoalOptionsResponse {
  const { weightKg, heightCm } = body;
  const current = bmi(weightKg, heightCm);
  return {
    bmi: current,
    bmiCategory: bmiCategory(current),
    goals: catalog.goals.map(({ id }) => ({
      goalId: id,
      available: isGoalAvailable(id, current),
      suggestedTargetKg: suggestedTargetWeight(id, weightKg, heightCm),
      target: targetRange(id, weightKg, heightCm),
    })),
  };
}

/** Checks the goal against the person's measurements, then computes the program. */
export function createPlan(
  body: BodyInfo,
  settings: GoalSettings,
  catalog: Catalog,
): { goal: GoalSettings; plan: Plan } {
  const { goalId, targetWeightKg } = settings;
  if (!isGoalAvailable(goalId, bmi(body.weightKg, body.heightCm))) {
    throw new ValidationError('Cet objectif n’est pas proposé pour votre IMC');
  }

  const range = targetRange(goalId, body.weightKg, body.heightCm);
  if (range) {
    if (targetWeightKg === null) throw new ValidationError('Le poids visé est requis');
    if (targetWeightKg < range.min) throw new ValidationError(range.minMessage);
    if (targetWeightKg > range.max) throw new ValidationError(range.maxMessage);
  }

  const goal = { ...settings, targetWeightKg: range ? targetWeightKg : null };
  return { goal, plan: buildPlan(body, goal, catalog) };
}
