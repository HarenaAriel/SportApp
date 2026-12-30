import type { BmiCategory } from '../models/profile.model';

export const MIN_HEALTHY_BMI = 18.5;

export const BMI_LABELS: Record<BmiCategory, string> = {
  underweight: 'Insuffisance pondérale',
  healthy: 'Poids normal',
  overweight: 'Surpoids',
  obese: 'Obésité',
};

export function bmi(weightKg: number, heightCm: number): number {
  return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}

export function weightAtBmi(value: number, heightCm: number): number {
  return value * (heightCm / 100) ** 2;
}

export function bmiCategory(value: number): BmiCategory {
  if (value < MIN_HEALTHY_BMI) return 'underweight';
  if (value < 25) return 'healthy';
  return value < 30 ? 'overweight' : 'obese';
}
