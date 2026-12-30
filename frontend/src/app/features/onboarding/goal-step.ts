import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { GoalOptionsResponse } from '@shared/api.model';
import { GoalId } from '@shared/catalog.model';
import { CatalogStore } from '../../core/data/catalog.store';
import { BMI_LABELS } from '../../core/labels';
import { OnboardingModel } from './onboarding.model';

@Component({
  selector: 'app-goal-step',
  imports: [DecimalPipe, FormField, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './goal-step.html',
  styleUrl: './goal-step.scss',
})
export class GoalStep {
  private readonly catalog = inject(CatalogStore);

  readonly form = input.required<FieldTree<OnboardingModel>>();
  readonly options = input.required<GoalOptionsResponse>();
  readonly goalSelected = output<GoalId>();

  protected readonly bmiLabel = computed(() => BMI_LABELS[this.options().bmiCategory]);
  protected readonly goals = computed(() =>
    this.catalog.catalog().goals.map((goal) => ({
      ...goal,
      available: this.options().goals.some((o) => o.goalId === goal.id && o.available),
    })),
  );
}
