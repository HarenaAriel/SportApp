import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { CatalogService } from '../../core/catalog.service';
import { dailyTargets, portionFactor, sumMacros } from '../../core/nutrition-calculator';
import { toIsoDate, WEEKDAYS, weekdayOf } from '../../core/schedule';
import { UserStore } from '../../core/user-store';

@Component({
  selector: 'app-nutrition-page',
  imports: [DecimalPipe, MatCardModule, MatTabsModule],
  templateUrl: './nutrition-page.html',
})
export class NutritionPage {
  private readonly catalogService = inject(CatalogService);
  private readonly store = inject(UserStore);

  protected readonly catalog = this.catalogService.catalog;
  protected readonly todayIndex = weekdayOf(toIsoDate(new Date())) - 1;
  protected readonly program = computed(() =>
    this.catalogService.program(this.store.user()!.programId),
  );
  protected readonly targets = computed(() =>
    dailyTargets(this.store.user()!, this.store.currentWeightKg(), this.program().nutrition),
  );

  protected readonly menu = computed(() =>
    this.program().nutrition.weeklyMenu.map((day, index) => {
      const meals = [
        { label: 'Petit-déjeuner', id: day.breakfast },
        { label: 'Déjeuner', id: day.lunch },
        { label: 'Dîner', id: day.dinner },
        ...day.snacks.map((id) => ({ label: 'Collation', id })),
      ].map(({ label, id }) => ({ label, meal: this.catalogService.meal(id) }));
      const values = meals.map((m) => m.meal.nutrition);
      const factor = portionFactor(this.targets(), sumMacros(values));
      const total = sumMacros(values, factor);
      return {
        label: WEEKDAYS[index],
        factor,
        total,
        topUpCalories: Math.round((this.targets().calories - total.calories) / 10) * 10,
        meals: meals.map(({ label, meal }) => ({
          label,
          food: meal.food,
          macros: sumMacros([meal.nutrition], factor),
        })),
      };
    }),
  );
}
