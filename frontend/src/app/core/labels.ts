import type { BmiCategory } from '@shared/profile.model';

export const BMI_LABELS: Record<BmiCategory, string> = {
  underweight: 'Insuffisance pondérale',
  healthy: 'Poids normal',
  overweight: 'Surpoids',
  obese: 'Obésité',
};
