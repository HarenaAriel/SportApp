import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { CatalogStore } from '../../core/data/catalog.store';
import { ProfileStore } from '../../core/data/profile.store';
import { BMI_LABELS } from '../../core/labels';
import {
  phaseFor,
  programStatus,
  setsFor,
  toIsoDate,
  WEEKDAYS,
  weekdayOf,
} from '../../core/domain/schedule';
import { PhaseKind } from '@shared/catalog.model';
import { Illustration } from '../../shared/illustration/illustration';
import { StatTile } from '../../shared/stat-tile/stat-tile';
import { DayDialog, DayDialogData, DaySession } from './day-dialog';

const PHASE_TITLES: Record<PhaseKind, string> = {
  learning: 'Apprentissage',
  progression: 'Progression',
  deload: 'Décharge',
  review: 'Bilan',
};

@Component({
  selector: 'app-program',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    Illustration,
    StatTile,
  ],
  templateUrl: './program.html',
  styleUrl: './program.scss',
})
export class Program {
  private readonly catalog = inject(CatalogStore);
  private readonly dialog = inject(MatDialog);
  protected readonly profiles = inject(ProfileStore);

  protected readonly sources = this.catalog.catalog().sources;
  protected readonly todayIndex = weekdayOf(toIsoDate());
  protected readonly profile = computed(() => this.profiles.active()!);
  protected readonly plan = computed(() => this.profile().plan);
  protected readonly goal = computed(() => this.catalog.goal(this.profile().goal.goalId));
  protected readonly bmiLabel = computed(() => BMI_LABELS[this.plan().bmiCategory]);
  protected readonly status = computed(() =>
    programStatus(this.profile().goal.startDate, this.plan().durationWeeks, toIsoDate()),
  );
  protected readonly progress = computed(() => {
    const { state, week } = this.status();
    if (state === 'upcoming') return 0;
    return state === 'finished' ? 100 : ((week - 1) / this.plan().durationWeeks) * 100;
  });

  protected readonly week = computed(() =>
    WEEKDAYS.map((label, index) => ({
      label,
      day: index + 1,
      sessions: this.plan()
        .sessions.filter((s) => s.days.includes(index + 1))
        .map(
          (session): DaySession => ({
            ...session,
            exercises: session.exercises.map((item) => ({
              ...item,
              exercise: this.catalog.exercise(item.exerciseId),
            })),
          }),
        ),
    })),
  );

  protected readonly phases = computed(() => {
    const current =
      this.status().state === 'active'
        ? phaseFor(this.plan().phases, this.status().week)
        : undefined;
    return this.plan().phases.map((phase) => ({
      ...phase,
      title: PHASE_TITLES[phase.kind],
      advice: this.goal().phaseAdvice[phase.kind],
      current: phase === current,
    }));
  });

  protected openDay(label: string, sessions: DaySession[]): void {
    const { week } = this.status();
    const phase = phaseFor(this.plan().phases, week);
    this.dialog.open<DayDialog, DayDialogData>(DayDialog, {
      data: {
        label,
        // Show what to do this week, as the lighter phases have fewer sets.
        sessions: sessions.map((session) => ({
          ...session,
          exercises: session.exercises.map((e) => ({ ...e, sets: setsFor(e, phase) })),
        })),
        warmUp: this.goal().warmUp,
        coolDown: this.goal().coolDown,
        setsNote: phase?.maxSets
          ? `Semaine ${week} : volume allégé, ${phase.maxSets} séries au maximum.`
          : null,
      },
      width: '640px',
      maxWidth: '95vw',
    });
  }
}
