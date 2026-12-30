import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Catalog, GoalId } from '@shared/catalog.model';
import { ApiService } from './api.service';

const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((i) => [i.id, i]));

@Injectable({ providedIn: 'root' })
export class CatalogStore {
  private readonly api = inject(ApiService);
  private readonly data = signal<Catalog | null>(null);

  /** Available once the application shell has finished loading. */
  readonly catalog = computed(() => this.data()!);
  private readonly exercises = computed(() => byId(this.catalog().exercises));

  async load(): Promise<void> {
    this.data.set(await firstValueFrom(this.api.readCatalog()));
  }

  goal(id: GoalId) {
    return this.catalog().goals.find((g) => g.id === id)!;
  }

  exercise(id: string) {
    return this.exercises().get(id)!;
  }
}
