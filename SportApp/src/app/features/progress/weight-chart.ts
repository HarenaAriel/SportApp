import { Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Measurement } from '../../core/models/profile.model';

const WIDTH = 600;
const HEIGHT = 200;
const PADDING = 10;

@Component({
  selector: 'app-weight-chart',
  imports: [DecimalPipe],
  template: `
    @if (chart(); as c) {
      <p class="muted">De {{ c.low | number: '1.0-1' }} à {{ c.high | number: '1.0-1' }} kg</p>
      <svg [attr.viewBox]="viewBox" role="img" aria-label="Courbe d’évolution du poids">
        <polyline [attr.points]="c.line" />
        @for (point of c.points; track $index) {
          <circle [attr.cx]="point.x" [attr.cy]="point.y" r="5" />
        }
      </svg>
    } @else {
      <p class="muted">Ajoutez une deuxième mesure pour voir la courbe.</p>
    }
  `,
  styles: `
    svg {
      width: 100%;
      fill: var(--app-accent);
    }

    polyline {
      fill: none;
      stroke: var(--mat-sys-primary);
      stroke-width: 3;
      stroke-linejoin: round;
    }
  `,
})
export class WeightChart {
  /** Oldest first. */
  readonly measurements = input.required<Measurement[]>();
  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;

  protected readonly chart = computed(() => {
    const data = this.measurements();
    if (data.length < 2) return null;

    const weights = data.map((m) => m.weightKg);
    const low = Math.min(...weights);
    const range = Math.max(...weights) - low || 1;
    const times = data.map((m) => Date.parse(m.date));
    const span = times.at(-1)! - times[0] || 1;
    const points = data.map((m, i) => ({
      x: PADDING + ((times[i] - times[0]) / span) * (WIDTH - 2 * PADDING),
      y: HEIGHT - PADDING - ((m.weightKg - low) / range) * (HEIGHT - 2 * PADDING),
    }));
    return { points, line: points.map((p) => `${p.x},${p.y}`).join(' '), low, high: low + range };
  });
}
