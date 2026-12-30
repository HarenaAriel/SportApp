import { Component, input } from '@angular/core';
import { MovementKind } from '../../core/models/catalog.model';

@Component({
  selector: 'app-illustration',
  template: `<img [src]="'illustrations/' + kind() + '.svg'" alt="" loading="lazy" />`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      width: var(--illustration-size, 56px);
      height: var(--illustration-size, 56px);
    }

    img {
      width: 100%;
      height: 100%;
    }
  `,
})
export class Illustration {
  readonly kind = input.required<MovementKind>();
}
