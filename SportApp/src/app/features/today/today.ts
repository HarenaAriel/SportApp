import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { CatalogStore } from '../../core/data/catalog.store';
import { ProfileStore } from '../../core/data/profile.store';
import {
  addDays,
  phaseFor,
  programStatus,
  sessionsOn,
  setsFor,
  toIsoDate,
} from '../../core/domain/schedule';
import { SessionCard, SessionView } from './session-card';

@Component({
  selector: 'app-today',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, SessionCard],
  templateUrl: './today.html',
  styleUrl: './today.scss',
})
export class Today {
  private readonly catalog = inject(CatalogStore);
  protected readonly profiles = inject(ProfileStore);

  protected readonly today = toIsoDate();
  protected readonly date = signal(this.today);
  protected readonly profile = computed(() => this.profiles.active()!);
  protected readonly goal = computed(() => this.catalog.goal(this.profile().goal.goalId));
  protected readonly status = computed(() =>
    programStatus(this.profile().goal.startDate, this.profile().plan.durationWeeks, this.date()),
  );
  private readonly phase = computed(() => phaseFor(this.profile().plan.phases, this.status().week));
  protected readonly advice = computed(() => {
    const phase = this.phase();
    return phase ? this.goal().phaseAdvice[phase.kind] : '';
  });

  protected readonly sessions = computed<SessionView[]>(() => {
    if (this.status().state !== 'active') return [];
    const date = this.date();
    return sessionsOn(this.profile().plan.sessions, date).map((session) => {
      const log = this.profiles.sessionLog(date, session.id);
      return {
        ...session,
        done: log?.done ?? false,
        exercises: session.exercises.map((item) => ({
          ...item,
          sets: setsFor(item, this.phase()),
          exercise: this.catalog.exercise(item.exerciseId),
          load: log?.loads[item.exerciseId] ?? null,
          lastLoad: this.profiles.lastLoad(item.exerciseId, date),
        })),
      };
    });
  });

  protected move(days: number): void {
    this.date.update((date) => addDays(date, days));
  }
}
