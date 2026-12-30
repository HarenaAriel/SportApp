import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { Session } from '../../core/models';
import {
  addDays,
  phaseFor,
  programStatus,
  sessionsOn,
  setsFor,
  toIsoDate,
} from '../../core/schedule';
import { UserStore } from '../../core/user-store';

@Component({
  selector: 'app-today',
  imports: [DatePipe, RouterLink, MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './today.html',
})
export class Today {
  private readonly catalog = inject(CatalogService);
  protected readonly store = inject(UserStore);

  protected readonly today = toIsoDate(new Date());
  protected readonly date = signal(this.today);
  protected readonly user = computed(() => this.store.user()!);
  protected readonly program = computed(() => this.catalog.program(this.user().programId));
  protected readonly status = computed(() =>
    programStatus(this.user().startDate, this.program().durationWeeks, this.date()),
  );
  protected readonly phase = computed(() => phaseFor(this.program(), this.status().week));

  protected readonly sessions = computed(() =>
    this.status().state === 'active'
      ? sessionsOn(this.program(), this.date()).map((session) => this.describe(session))
      : [],
  );

  protected move(days: number): void {
    this.date.update((date) => addDays(date, days));
  }

  protected saveLoad(sessionId: string, workoutId: string, input: HTMLInputElement): void {
    const kg = input.value === '' ? null : input.valueAsNumber;
    if (kg !== null && !(kg >= 0)) return;
    this.store.setLoad(this.date(), sessionId, workoutId, kg);
  }

  private describe(session: Session) {
    const date = this.date();
    const log = this.store.log(date, session.id);
    return {
      ...session,
      done: log?.done ?? false,
      exercises: session.exercises.map((exercise) => ({
        ...exercise,
        workout: this.catalog.workout(exercise.workoutId),
        sets: setsFor(exercise, this.phase()),
        load: log?.loads[exercise.workoutId],
        lastLoad: this.store.lastLoad(exercise.workoutId, date),
      })),
    };
  }
}
