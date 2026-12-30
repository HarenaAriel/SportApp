import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { CatalogStore } from '../../core/data/catalog.store';
import { ProfileStore } from '../../core/data/profile.store';
import { mealMacros, sumMacros } from '../../core/domain/nutrition';
import { toIsoDate, WEEKDAYS, weekdayOf } from '../../core/domain/schedule';
import { MacroDonut } from '../../shared/macro-donut/macro-donut';

const MEAL_LABELS = {
  breakfast: 'Petit-déjeuner',
  lunch: 'Déjeuner',
  dinner: 'Dîner',
  snack: 'Collation',
};

/** Below this gap, the difference with the calorie target is not worth a top-up. */
const TOP_UP_THRESHOLD = 100;

@Component({
  selector: 'app-nutrition',
  imports: [DecimalPipe, MatIconModule, MatTabsModule, MacroDonut],
  templateUrl: './nutrition.html',
  styleUrl: './nutrition.scss',
})
export class Nutrition {
  private readonly catalog = inject(CatalogStore);
  private readonly profiles = inject(ProfileStore);

  protected readonly foodGuide = this.catalog.catalog().foodGuide;
  protected readonly todayIndex = weekdayOf(toIsoDate()) - 1;
  private readonly profile = computed(() => this.profiles.active()!);
  protected readonly goal = computed(() => this.catalog.goal(this.profile().goal.goalId));
  protected readonly targets = computed(() => this.profile().plan.targets);

  protected readonly menu = computed(() =>
    this.profile().plan.menu.map((day, index) => {
      const foods = this.catalog.foods();
      const meals = [day.breakfast, day.lunch, day.dinner, ...day.snacks].map((id) => {
        const meal = this.catalog.meal(id);
        return {
          label: MEAL_LABELS[meal.type],
          name: meal.name,
          macros: mealMacros(meal, foods, day.factor),
          ingredients: meal.items.map((item) => ({
            name: foods.get(item.foodId)!.name,
            grams: Math.round((item.grams * day.factor) / 5) * 5,
          })),
        };
      });
      const total = sumMacros(meals.map((m) => m.macros));
      const gap = Math.round((this.targets().calories - total.calories) / 10) * 10;
      return {
        label: WEEKDAYS[index],
        meals,
        total,
        topUpCalories: gap >= TOP_UP_THRESHOLD ? gap : 0,
      };
    }),
  );
}
