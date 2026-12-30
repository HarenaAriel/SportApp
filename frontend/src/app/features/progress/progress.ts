import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { ProfileStore } from '../../core/data/profile.store';
import { addDays, programStatus, toIsoDate } from '../../core/domain/schedule';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';
import { StatTile } from '../../shared/stat-tile/stat-tile';
import { MeasurementForm } from './measurement-form';
import { WeightChart } from './weight-chart';

/** Weight change since the plan was computed after which it should be refreshed. */
const RECALCULATE_AFTER_KG = 3;

@Component({
  selector: 'app-progress',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    StatTile,
    MeasurementForm,
    WeightChart,
  ],
  templateUrl: './progress.html',
  styleUrl: './progress.scss',
})
export class Progress {
  private readonly dialog = inject(MatDialog);
  protected readonly profiles = inject(ProfileStore);
  private readonly profile = computed(() => this.profiles.active()!);

  protected readonly summary = computed(() => {
    const measurements = this.profiles.measurements();
    const waists = measurements.filter((m) => m.waistCm !== null);
    const current = this.profiles.currentWeightKg();
    const change = current - (measurements[0]?.weightKg ?? current);
    const waistChange = waists.length > 1 ? waists.at(-1)!.waistCm! - waists[0].waistCm! : null;
    const signed = (value: number, unit: string) =>
      `${value > 0 ? '+' : ''}${value.toLocaleString('fr', { maximumFractionDigits: 1 })} ${unit}`;

    return {
      current,
      weightHint: `${signed(change, 'kg')} depuis le début`,
      target: this.profile().goal.targetWeightKg,
      waist: this.profiles.currentWaistCm(),
      waistHint: waistChange === null ? 'Mesurez toutes les 4 semaines' : signed(waistChange, 'cm'),
    };
  });

  protected readonly shouldRecalculate = computed(
    () =>
      Math.abs(this.profiles.currentWeightKg() - this.profile().body.weightKg) >=
      RECALCULATE_AFTER_KG,
  );

  /** Required sessions completed during the current program week. */
  protected readonly weekReview = computed(() => {
    const { goal, plan, sessionLogs } = this.profile();
    const status = programStatus(goal.startDate, plan.durationWeeks, toIsoDate());
    if (status.state !== 'active') return null;

    const from = addDays(goal.startDate, (status.week - 1) * 7);
    const to = addDays(from, 6);
    const done = sessionLogs.filter((l) => l.done && l.date >= from && l.date <= to);

    const count = (label: string, strength: boolean) => {
      const sessions = plan.sessions.filter(
        (s) => !s.optional && (s.kind === 'strength') === strength,
      );
      const planned = sessions.reduce((total, s) => total + s.days.length, 0);
      const completed = done.filter((l) => sessions.some((s) => s.id === l.sessionId)).length;
      return { label, planned, completed, percent: planned ? (completed / planned) * 100 : 0 };
    };

    return {
      week: status.week,
      rows: [count('Musculation', true), count('Marches', false)].filter((r) => r.planned),
    };
  });

  protected readonly history = computed(() => [...this.profiles.measurements()].reverse());

  protected async remove(date: string): Promise<void> {
    const confirmed = await confirm(this.dialog, {
      title: 'Supprimer la mesure ?',
      message: 'Cette mesure sera effacée de votre historique.',
      confirmLabel: 'Supprimer',
    });
    if (confirmed) await this.profiles.removeMeasurement(date);
  }
}
