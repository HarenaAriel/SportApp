import type { GoalOption } from '@shared/api.model';
import type { Catalog, Exercise, Goal, GoalId, Session } from '@shared/catalog.model';
import type { BodyInfo, Experience, GoalSettings, Phase, Plan } from '@shared/profile.model';
import { bmi, BMI_LABELS, bmiCategory, MIN_HEALTHY_BMI, weightAtBmi } from './bmi.ts';
import { dailyTargets, mealIds, mealMacros, portionFactor, sumMacros } from './nutrition.ts';

/** Weekly body-weight change used to size a program. */
const WEEKLY_LOSS_RATE = 0.005;
const WEEKLY_GAIN_RATE = 0.0025;
const DELOAD_EVERY_WEEKS = 8;
const LOW_IMPACT_AGE = 60;
const MAX_WEEKS = 24;

export function isGoalAvailable(goalId: GoalId, currentBmi: number): boolean {
  return goalId !== 'lose-fat' || currentBmi >= MIN_HEALTHY_BMI;
}

export function suggestedTargetWeight(goalId: GoalId, weightKg: number, heightCm: number) {
  if (goalId === 'musculation') return null;
  if (goalId === 'build-muscle') return Math.round(weightKg + 3);
  const healthy = weightAtBmi(25, heightCm);
  return Math.round(weightKg > healthy ? Math.max(weightKg * 0.9, healthy) : weightKg);
}

/** Accepted target weights for a goal, or null when the goal has none. */
export function targetRange(
  goalId: GoalId,
  weightKg: number,
  heightCm: number,
): GoalOption['target'] {
  if (goalId === 'lose-fat') {
    const min = Math.ceil(weightAtBmi(MIN_HEALTHY_BMI, heightCm));
    return {
      min,
      max: weightKg,
      minMessage: `Visez au moins ${min} kg (IMC 18,5)`,
      maxMessage: 'Pour perdre du gras, visez au plus votre poids actuel',
    };
  }
  if (goalId === 'build-muscle') {
    return {
      min: weightKg,
      max: Math.round(weightKg * 12) / 10,
      minMessage: 'Pour prendre du muscle, visez au moins votre poids actuel',
      maxMessage: 'Visez au plus 20 % de plus que votre poids actuel',
    };
  }
  return null;
}

const roundUpToFour = (weeks: number) => Math.ceil(weeks / 4) * 4;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function durationWeeks(
  goalId: GoalId,
  weightKg: number,
  targetKg: number | null,
  experience: Experience,
): number {
  if (goalId === 'musculation') return experience === 'beginner' ? 8 : 12;

  const losing = goalId === 'lose-fat';
  const change = losing ? weightKg - (targetKg ?? weightKg) : (targetKg ?? weightKg) - weightKg;
  if (change <= 0) return losing ? 12 : 16;

  const rate = losing ? WEEKLY_LOSS_RATE : WEEKLY_GAIN_RATE;
  return clamp(roundUpToFour(change / (rate * weightKg)), losing ? 8 : 12, MAX_WEEKS);
}

export function buildPhases(weeks: number, experience: Experience): Phase[] {
  const phases: Phase[] = [];
  for (let week = 1; week <= weeks; week++) {
    let kind: Phase['kind'] = 'progression';
    if (week <= 2) kind = 'learning';
    else if (week === weeks) kind = 'review';
    else if (week % DELOAD_EVERY_WEEKS === 0 && week < weeks - 1) kind = 'deload';

    const previous = phases.at(-1);
    if (previous?.kind === kind) {
      previous.toWeek = week;
      continue;
    }
    const lightWeek = kind === 'deload' || (kind === 'learning' && experience === 'beginner');
    phases.push({ fromWeek: week, toWeek: week, kind, ...(lightWeek && { maxSets: 2 }) });
  }
  return phases;
}

export function adaptSessions(
  goal: Goal,
  exercises: Exercise[],
  experience: Experience,
  lowImpact: boolean,
): Session[] {
  const byId = new Map(exercises.map((e) => [e.id, e]));

  return goal.sessions.map((session) => {
    const used = new Set(session.exercises.map((e) => e.exerciseId));
    const adapted = session.exercises.flatMap((item) => {
      let exercise = byId.get(item.exerciseId)!;
      let reps = item.reps;
      if (lowImpact && exercise.lowImpactId) {
        // Drop the movement when its gentler alternative is already part of the session.
        if (used.has(exercise.lowImpactId)) return [];
        const replacement = byId.get(exercise.lowImpactId)!;
        // A two-legged replacement is not counted per leg or per side.
        if (exercise.kind !== replacement.kind) reps = reps.replace(/ par (jambe|côté)$/, '');
        exercise = replacement;
        used.add(exercise.id);
      }
      let sets = item.sets;
      if (session.kind === 'strength') {
        if (experience === 'beginner') sets = Math.min(sets, 3);
        else if (exercise.compound) sets = Math.min(sets + 1, 5);
      }
      return [{ ...item, exerciseId: exercise.id, sets, reps }];
    });
    return { ...session, exercises: adapted };
  });
}

export function buildPlan(body: BodyInfo, settings: GoalSettings, catalog: Catalog): Plan {
  const goal = catalog.goals.find((g) => g.id === settings.goalId)!;
  const currentBmi = bmi(body.weightKg, body.heightCm);
  const category = bmiCategory(currentBmi);
  const lowImpact = category === 'obese' || body.age >= LOW_IMPACT_AGE;
  const weeks = durationWeeks(
    goal.id,
    body.weightKg,
    settings.targetWeightKg,
    body.experience,
  );

  const targets = dailyTargets(body, settings.targetWeightKg, goal);
  const foods = new Map(catalog.foods.map((f) => [f.id, f]));
  const meals = new Map(catalog.meals.map((m) => [m.id, m]));
  const menu = goal.weeklyMenu.map((day) => {
    const total = sumMacros(mealIds(day).map((id) => mealMacros(meals.get(id)!, foods)));
    return { ...day, factor: portionFactor(targets, total) };
  });

  const notes = [`IMC ${currentBmi.toLocaleString('fr')} : ${BMI_LABELS[category].toLowerCase()}.`];
  const change = Math.abs(body.weightKg - (settings.targetWeightKg ?? body.weightKg));
  if (change > 0 && goal.id !== 'musculation') {
    const rate = goal.id === 'lose-fat' ? WEEKLY_LOSS_RATE : WEEKLY_GAIN_RATE;
    const weekly = (rate * body.weightKg).toLocaleString('fr', { maximumFractionDigits: 1 });
    notes.push(`Durée calculée pour un rythme d’environ ${weekly} kg par semaine.`);
    if (change / (rate * body.weightKg) > MAX_WEEKS) {
      notes.push(`Première étape de ${MAX_WEEKS} semaines : recalculez ensuite votre programme.`);
    }
  }
  notes.push(
    body.experience === 'beginner'
      ? 'Niveau débutant : 3 séries maximum et 2 premières semaines d’apprentissage.'
      : 'Niveau intermédiaire : une série de plus sur les mouvements principaux.',
  );
  if (lowImpact) {
    notes.push('Exercices à faible impact pour protéger les articulations.');
    notes.push('Demandez un avis médical avant de commencer.');
  }

  return {
    bmi: currentBmi,
    bmiCategory: category,
    durationWeeks: weeks,
    targets,
    phases: buildPhases(weeks, body.experience),
    sessions: adaptSessions(goal, catalog.exercises, body.experience, lowImpact),
    menu,
    notes,
  };
}
