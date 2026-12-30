import { Component, computed, input } from '@angular/core';
import { Macros } from '../../core/models/catalog.model';

/** Calories split between protein, carbohydrates and fat. */
@Component({
  selector: 'app-macro-donut',
  template: `
    <div class="ring" [style.background]="gradient()" aria-hidden="true">
      <div>
        <strong>{{ macros().calories }}</strong>
        <span>kcal / jour</span>
      </div>
    </div>
    <ul>
      <li><i class="protein"></i>Protéines <strong>{{ macros().proteinG }} g</strong></li>
      <li><i class="carbs"></i>Glucides <strong>{{ macros().carbsG }} g</strong></li>
      <li><i class="fat"></i>Lipides <strong>{{ macros().fatG }} g</strong></li>
    </ul>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 24px;
    }

    .ring {
      display: grid;
      place-items: center;
      width: 160px;
      height: 160px;
      border-radius: 50%;

      div {
        display: grid;
        place-content: center;
        text-align: center;
        width: 120px;
        height: 120px;
        border-radius: 50%;
        background: var(--mat-sys-surface-container-lowest);
      }

      strong {
        font: var(--mat-sys-headline-medium);
        font-weight: 700;
      }
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 0;

      strong {
        margin-left: auto;
        padding-left: 16px;
      }
    }

    i {
      width: 12px;
      height: 12px;
      border-radius: 4px;
    }

    .protein {
      background: var(--app-protein);
    }

    .carbs {
      background: var(--app-carbs);
    }

    .fat {
      background: var(--app-fat);
    }
  `,
})
export class MacroDonut {
  readonly macros = input.required<Macros>();

  protected readonly gradient = computed(() => {
    const { proteinG, carbsG, fatG } = this.macros();
    const total = 4 * proteinG + 4 * carbsG + 9 * fatG || 1;
    const protein = (400 * proteinG) / total;
    const carbs = protein + (400 * carbsG) / total;
    return `conic-gradient(var(--app-protein) 0 ${protein}%, var(--app-carbs) ${protein}% ${carbs}%, var(--app-fat) ${carbs}% 100%)`;
  });
}
