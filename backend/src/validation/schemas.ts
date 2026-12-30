import { z } from 'zod';

export const isoDate = z.iso.date();

const body = z.object({
  sex: z.enum(['female', 'male']),
  age: z.number().min(18).max(80),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(300),
  waistCm: z.number().min(40).max(200).nullable(),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active']),
  experience: z.enum(['beginner', 'intermediate']),
});

const goal = z.object({
  goalId: z.enum(['lose-fat', 'build-muscle', 'musculation']),
  targetWeightKg: z.number().min(35).max(360).nullable(),
  startDate: isoDate,
});

export const goalOptionsSchema = z.object({ body });
export const planSchema = z.object({ body, goal });
export const programSchema = z.object({ body, goal, date: isoDate });
export const createProfileSchema = programSchema.extend({
  name: z.string().trim().min(1).max(40),
});

export const measurementSchema = z.object({
  weightKg: z.number().min(35).max(300),
  waistCm: z.number().min(40).max(200).nullable(),
});

export const acknowledgeSchema = z.object({
  date: isoDate,
  ids: z
    .array(
      z.enum(['upcoming', 'session', 'missed', 'weigh-in', 'waist', 'recalculate', 'finished']),
    )
    .max(10),
});

export const sessionLogSchema = z.object({
  done: z.boolean().optional(),
  loads: z.record(z.string().max(60), z.number().min(0).max(500).nullable()).optional(),
});
