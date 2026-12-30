import { httpResource } from '@angular/common/http';
import { computed, Injectable } from '@angular/core';
import { Catalog, ProgramId } from './models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly resource = httpResource<Catalog>(() => 'data.json');

  /** Only read once the shell has confirmed the resource is loaded. */
  readonly catalog = computed(() => this.resource.value()!);

  private readonly workouts = computed(
    () => new Map(this.catalog().workouts.map((w) => [w.id, w])),
  );
  private readonly meals = computed(() => new Map(this.catalog().nutrition.map((n) => [n.id, n])));

  program(id: ProgramId) {
    return this.catalog().programs.find((p) => p.id === id)!;
  }

  workout(id: string) {
    return this.workouts().get(id)!;
  }

  meal(id: string) {
    return this.meals().get(id)!;
  }
}
