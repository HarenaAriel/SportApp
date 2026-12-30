import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-stat-tile',
  imports: [MatIconModule],
  template: `
    <mat-icon aria-hidden="true">{{ icon() }}</mat-icon>
    <span class="label">{{ label() }}</span>
    <strong>{{ value() }}</strong>
    @if (hint()) {
      <small>{{ hint() }}</small>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px;
      border-radius: var(--mat-sys-corner-medium);
      background: var(--mat-sys-surface-container-lowest);
      box-shadow: var(--app-shadow);
    }

    mat-icon {
      color: var(--mat-sys-primary);
    }

    .label,
    small {
      color: var(--mat-sys-on-surface-variant);
    }

    strong {
      font: var(--mat-sys-headline-small);
      font-weight: 700;
    }
  `,
})
export class StatTile {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input<string>();
}
