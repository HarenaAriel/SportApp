import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MealType } from '@shared/catalog.model';
import { ApiService } from '../../core/data/api.service';
import { CatalogStore } from '../../core/data/catalog.store';
import { ProfileStore } from '../../core/data/profile.store';
import { toIsoDate, WEEKDAYS, weekdayOf } from '../../core/domain/schedule';
import { MacroDonut } from '../../shared/macro-donut/macro-donut';

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Petit-déjeuner',
  lunch: 'Déjeuner',
  dinner: 'Dîner',
  snack: 'Collation',
};

@Component({
  selector: 'app-nutrition',
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MacroDonut,
  ],
  templateUrl: './nutrition.html',
  styleUrl: './nutrition.scss',
})
export class Nutrition {
  private readonly api = inject(ApiService);
  private readonly catalog = inject(CatalogStore);
  private readonly profiles = inject(ProfileStore);

  protected readonly foodGuide = this.catalog.catalog().foodGuide;
  protected readonly mealLabels = MEAL_LABELS;
  protected readonly weekdays = WEEKDAYS;
  protected readonly todayIndex = weekdayOf(toIsoDate()) - 1;
  private readonly profile = computed(() => this.profiles.active()!);
  protected readonly goal = computed(() => this.catalog.goal(this.profile().goal.goalId));
  protected readonly targets = computed(() => this.profile().plan.targets);

  protected readonly menu = rxResource({
    params: () => this.profile().id,
    stream: ({ params }) => this.api.readMenu(params),
  });
}
