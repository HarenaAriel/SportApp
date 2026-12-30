import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, min, required, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CatalogService } from '../../core/catalog.service';
import { addDays, programStatus, toIsoDate } from '../../core/schedule';
import { UserStore } from '../../core/user-store';

const CHART_WIDTH = 600;
const CHART_HEIGHT = 200;
const CHART_PADDING = 8;

@Component({
  selector: 'app-progress',
  imports: [
    DatePipe,
    DecimalPipe,
    FormField,
    FormRoot,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './progress.html',
})
export class Progress {
  private readonly catalog = inject(CatalogService);
  protected readonly store = inject(UserStore);
  protected readonly today = toIsoDate(new Date());
  protected readonly viewBox = `0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`;

  private readonly model = signal(this.emptyMeasurement());
  protected readonly measurementForm = form(
    this.model,
    (path) => {
      required(path.date, { message: 'Date requise' });
      validate(path.date, ({ value }) =>
        value() > this.today
          ? { kind: 'future', message: 'La date est dans le futur' }
          : undefined,
      );
      required(path.weightKg, { message: 'Poids requis' });
      min(path.weightKg, 35, { message: 'Minimum 35 kg' });
      max(path.weightKg, 300, { message: 'Maximum 300 kg' });
      min(path.waistCm, 40, { message: 'Minimum 40 cm' });
      max(path.waistCm, 200, { message: 'Maximum 200 cm' });
    },
    {
      submission: {
        action: async () => {
          const { date, weightKg, waistCm } = this.model();
          this.store.saveMeasurement({ date, weightKg: weightKg!, waistCm });
          this.measurementForm().reset(this.emptyMeasurement());
        },
      },
    },
  );

  protected readonly summary = computed(() => {
    const measurements = this.store.measurements();
    const waists = measurements.filter((m) => m.waistCm !== null);
    const start = measurements[0]?.weightKg;
    const current = this.store.currentWeightKg();
    return {
      start: start ?? current,
      current,
      target: this.store.user()!.targetWeightKg,
      change: current - (start ?? current),
      waist: this.store.currentWaistCm(),
      waistChange: waists.length > 1 ? waists.at(-1)!.waistCm! - waists[0].waistCm! : null,
    };
  });

  protected readonly history = computed(() => [...this.store.measurements()].reverse());

  protected readonly chart = computed(() => {
    const data = this.store.measurements();
    if (data.length < 2) return null;
    const weights = data.map((m) => m.weightKg);
    const low = Math.min(...weights);
    const range = Math.max(...weights) - low || 1;
    const times = data.map((m) => Date.parse(m.date));
    const span = times.at(-1)! - times[0];
    const points = data.map((m, i) => ({
      x: CHART_PADDING + ((times[i] - times[0]) / span) * (CHART_WIDTH - 2 * CHART_PADDING),
      y:
        CHART_HEIGHT -
        CHART_PADDING -
        ((m.weightKg - low) / range) * (CHART_HEIGHT - 2 * CHART_PADDING),
    }));
    return {
      points,
      line: points.map((p) => `${p.x},${p.y}`).join(' '),
      low,
      high: low + range,
    };
  });

  /** Required sessions completed during the current program week. */
  protected readonly weekReview = computed(() => {
    const user = this.store.user()!;
    const program = this.catalog.program(user.programId);
    const status = programStatus(user.startDate, program.durationWeeks, this.today);
    if (status.state !== 'active') return null;

    const from = addDays(user.startDate, (status.week - 1) * 7);
    const to = addDays(from, 6);
    const done = this.store.sessions().filter((s) => s.done && s.date >= from && s.date <= to);

    const count = (strength: boolean) => {
      const sessions = program.sessions.filter(
        (s) => !s.optional && (s.kind === 'strength') === strength,
      );
      return {
        planned: sessions.reduce((total, s) => total + s.days.length, 0),
        done: done.filter((log) => sessions.some((s) => s.id === log.sessionId)).length,
      };
    };
    return { week: status.week, strength: count(true), walking: count(false) };
  });

  protected remove(date: string): void {
    if (confirm('Supprimer cette mesure ?')) this.store.removeMeasurement(date);
  }

  private emptyMeasurement() {
    return {
      date: this.today,
      weightKg: null as number | null,
      waistCm: null as number | null,
    };
  }
}
