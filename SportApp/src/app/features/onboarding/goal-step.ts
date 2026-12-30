import { Component, computed, inject, input, output } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CatalogStore } from '../../core/data/catalog.store';
import { bmi } from '../../core/domain/bmi';
import { isGoalAvailable } from '../../core/domain/plan-builder';
import { GoalId } from '../../core/models/catalog.model';
import { OnboardingModel } from './onboarding.model';

@Component({
  selector: 'app-goal-step',
  imports: [FormField, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './goal-step.html',
  styleUrl: './goal-step.scss',
})
export class GoalStep {
  private readonly catalog = inject(CatalogStore);

  readonly form = input.required<FieldTree<OnboardingModel>>();
  readonly goalSelected = output<GoalId>();

  protected readonly goals = computed(() => {
    const height = this.form().heightCm().value();
    const weight = this.form().weightKg().value();
    const current = height && weight ? bmi(weight, height) : null;
    return this.catalog.catalog().goals.map((goal) => ({
      ...goal,
      available: current === null || isGoalAvailable(goal.id, current),
    }));
  });
}
