import { GoalId } from '../../core/models/catalog.model';
import { ActivityLevel, Experience, Sex } from '../../core/models/profile.model';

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
