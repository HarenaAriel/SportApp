import { Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { CatalogService } from '../../core/catalog.service';
import { phaseFor, programStatus, toIsoDate, WEEKDAYS } from '../../core/schedule';
import { UserStore } from '../../core/user-store';

@Component({
  selector: 'app-program-page',
  imports: [MatCardModule, MatExpansionModule],
  templateUrl: './program-page.html',
})
export class ProgramPage {
  private readonly catalog = inject(CatalogService);
  private readonly store = inject(UserStore);

  protected readonly program = computed(() =>
    this.catalog.program(this.store.user()!.programId),
  );
  private readonly status = computed(() =>
    programStatus(
      this.store.user()!.startDate,
      this.program().durationWeeks,
      toIsoDate(new Date()),
    ),
  );
  protected readonly currentPhase = computed(() =>
    this.status().state === 'active' ? phaseFor(this.program(), this.status().week) : undefined,
  );

  protected readonly week = computed(() =>
    WEEKDAYS.map((label, index) => ({
      label,
      sessions: this.program()
        .sessions.filter((s) => s.days.includes(index + 1))
        .map((session) => ({
          ...session,
          exercises: session.exercises.map((e) => ({
            ...e,
            name: this.catalog.workout(e.workoutId).name,
          })),
        })),
    })),
  );
}
