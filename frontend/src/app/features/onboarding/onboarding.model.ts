import { GoalId } from '@shared/catalog.model';
import { ActivityLevel, Experience, Sex } from '@shared/profile.model';

export interface OnboardingModel {
  sex: Sex;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  waistCm: number | null;
  activityLevel: ActivityLevel;
  experience: Experience;
  goalId: GoalId;
  targetWeightKg: number | null;
  startDate: string;
}
