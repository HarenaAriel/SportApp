import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { CatalogStore } from '../../core/data/catalog.store';
import { BMI_LABELS } from '../../core/domain/bmi';
import { WEEKDAYS } from '../../core/domain/schedule';
import { GoalSettings, Plan } from '../../core/models/profile.model';
import { MacroDonut } from '../../shared/macro-donut/macro-donut';
import { StatTile } from '../../shared/stat-tile/stat-tile';

@Component({
  selector: 'app-plan-summary',
  imports: [DecimalPipe, MacroDonut, StatTile],
  templateUrl: './plan-summary.html',
  styleUrl: './plan-summary.scss',
})
export class PlanSummary {
  private readonly catalog = inject(CatalogStore);

  readonly plan = input.required<Plan>();
  readonly settings = input.required<GoalSettings>();

  protected readonly goal = computed(() => this.catalog.goal(this.settings().goalId));
  protected readonly bmiLabel = computed(() => BMI_LABELS[this.plan().bmiCategory]);
  protected readonly week = computed(() =>
    this.plan()
      .sessions.flatMap((s) => s.days.map((day) => ({ day, session: s })))
      .sort((a, b) => a.day - b.day)
      .map(({ day, session }) => ({ label: WEEKDAYS[day - 1], session })),
  );
}
