import type { NewProfile, Profile } from '../../src/app/core/models/profile.model.ts';
import { HttpError } from './http-error.ts';

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const isString = (value: unknown) => typeof value === 'string';
const isDate = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isOptionalNumber = (value: unknown) => value === null || isNumber(value);
const isListOf = (value: unknown, check: (item: Json) => boolean) =>
  Array.isArray(value) && value.every((item) => isObject(item) && check(item));
const hasNumbers = (value: Json, keys: string[]) => keys.every((key) => isNumber(value[key]));

function isBody(value: unknown): boolean {
  return (
    isObject(value) &&
    ['female', 'male'].includes(value['sex'] as string) &&
    ['sedentary', 'light', 'moderate', 'active'].includes(value['activityLevel'] as string) &&
    ['beginner', 'intermediate'].includes(value['experience'] as string) &&
    hasNumbers(value, ['age', 'heightCm', 'weightKg']) &&
    isOptionalNumber(value['waistCm'])
  );
}

function isGoalSettings(value: unknown): boolean {
  return (
    isObject(value) &&
    ['lose-fat', 'build-muscle', 'musculation'].includes(value['goalId'] as string) &&
    isOptionalNumber(value['targetWeightKg']) &&
    isDate(value['startDate'])
  );
}

function isPlan(value: unknown): boolean {
  return (
    isObject(value) &&
    hasNumbers(value, ['bmi', 'durationWeeks']) &&
    isString(value['bmiCategory']) &&
    isObject(value['targets']) &&
    hasNumbers(value['targets'], ['calories', 'proteinG', 'carbsG', 'fatG', 'maintenance']) &&
    isListOf(value['phases'], (p) => hasNumbers(p, ['fromWeek', 'toWeek']) && isString(p['kind'])) &&
    isListOf(value['sessions'], (s) => isString(s['id']) && Array.isArray(s['exercises'])) &&
    isListOf(value['menu'], (d) => isNumber(d['factor']) && Array.isArray(d['snacks'])) &&
    Array.isArray(value['notes']) &&
    value['notes'].every(isString)
  );
}

export function parseNewProfile(value: unknown): NewProfile {
  const valid =
    isObject(value) &&
    typeof value['name'] === 'string' &&
    value['name'].trim().length > 0 &&
    value['name'].length <= 40 &&
    isBody(value['body']) &&
    isGoalSettings(value['goal']) &&
    isPlan(value['plan']) &&
    isListOf(
      value['measurements'],
      (m) => isDate(m['date']) && isNumber(m['weightKg']) && isOptionalNumber(m['waistCm']),
    ) &&
    isListOf(
      value['sessionLogs'],
      (l) =>
        isDate(l['date']) &&
        isString(l['sessionId']) &&
        typeof l['done'] === 'boolean' &&
        isObject(l['loads']) &&
        Object.values(l['loads']).every(isNumber),
    );
  if (!valid) throw new HttpError(400, 'Profil invalide');

  const { name, body, goal, plan, measurements, sessionLogs } = value as unknown as NewProfile;
  return { name: name.trim(), body, goal, plan, measurements, sessionLogs };
}

export function parseProfile(value: unknown): Profile {
  const profile = parseNewProfile(value);
  const { id, createdAt } = value as Json;
  if (typeof id !== 'string' || typeof createdAt !== 'string') {
    throw new HttpError(400, 'Profil invalide');
  }
  return { ...profile, id, createdAt };
}
