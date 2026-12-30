import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, min, required, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ProfileStore } from '../../core/data/profile.store';
import { toIsoDate } from '../../core/domain/schedule';

@Component({
  selector: 'app-measurement-form',
  imports: [FormField, FormRoot, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <form [formRoot]="measurementForm" novalidate>
      <div class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>Date</mat-label>
          <input matInput type="date" [formField]="measurementForm.date" />
          <mat-error>{{ measurementForm.date().errors()[0]?.message }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Poids</mat-label>
          <input matInput type="number" step="0.1" [formField]="measurementForm.weightKg" />
          <span matTextSuffix>kg</span>
          <mat-error>{{ measurementForm.weightKg().errors()[0]?.message }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Tour de taille (facultatif)</mat-label>
          <input matInput type="number" step="0.5" [formField]="measurementForm.waistCm" />
          <span matTextSuffix>cm</span>
          <mat-error>{{ measurementForm.waistCm().errors()[0]?.message }}</mat-error>
        </mat-form-field>
      </div>
      <button matButton="filled" type="submit">Ajouter la mesure</button>
    </form>
  `,
})
export class MeasurementForm {
  private readonly profiles = inject(ProfileStore);
  private readonly today = toIsoDate();
  private readonly model = signal(this.empty());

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
          if (await this.profiles.saveMeasurement(date, { weightKg: weightKg!, waistCm })) {
            this.measurementForm().reset(this.empty());
          }
        },
      },
    },
  );

  private empty() {
    return { date: this.today, weightKg: null as number | null, waistCm: null as number | null };
  }
}
