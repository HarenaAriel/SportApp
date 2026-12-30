import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Catalog, GoalId } from '../models/catalog.model';
import { DatabaseService } from './database.service';

const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((i) => [i.id, i]));

@Injectable({ providedIn: 'root' })
export class CatalogStore {
  private readonly database = inject(DatabaseService);
  private readonly data = signal<Catalog | null>(null);

  /** Available once the application shell has finished loading. */
  readonly catalog = computed(() => this.data()!);
  readonly foods = computed(() => byId(this.catalog().foods));
  private readonly exercises = computed(() => byId(this.catalog().exercises));
  private readonly meals = computed(() => byId(this.catalog().meals));

  async load(): Promise<void> {
    this.data.set(await firstValueFrom(this.database.readCatalog()));
  }

  goal(id: GoalId) {
    return this.catalog().goals.find((g) => g.id === id)!;
  }

  exercise(id: string) {
    return this.exercises().get(id)!;
  }

  meal(id: string) {
    return this.meals().get(id)!;
  }
}
