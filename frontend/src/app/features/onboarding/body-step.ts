import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { bmi, BMI_LABELS, bmiCategory } from '../../core/domain/bmi';
import { OnboardingModel } from './onboarding.model';

@Component({
  selector: 'app-body-step',
  imports: [FormField, MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './body-step.html',
})
export class BodyStep {
  readonly form = input.required<FieldTree<OnboardingModel>>();

  protected readonly bmi = computed(() => {
    const height = this.form().heightCm();
    const weight = this.form().weightKg();
    if (!height.valid() || !weight.valid()) return null;
    const value = bmi(weight.value()!, height.value()!);
    return { value, label: BMI_LABELS[bmiCategory(value)] };
  });
}
