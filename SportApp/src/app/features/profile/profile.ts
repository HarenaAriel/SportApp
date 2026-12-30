import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, min, required, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { ActivityLevel, ProgramId, Sex } from '../../core/models';
import { bmi, MIN_HEALTHY_BMI } from '../../core/nutrition-calculator';
import { nextMonday, toIsoDate } from '../../core/schedule';
import { UserStore } from '../../core/user-store';

interface ProfileForm {
  name: string;
  sex: Sex;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  waistCm: number | null;
  activityLevel: ActivityLevel;
  programId: ProgramId;
  startDate: string;
}

@Component({
  selector: 'app-profile',
  imports: [
    FormField,
    FormRoot,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
  ],
  templateUrl: './profile.html',
})
export class Profile {
  private readonly store = inject(UserStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly catalog = inject(CatalogService).catalog;
  protected readonly hasProfile = computed(() => this.store.user() !== null);

  private readonly model = signal<ProfileForm>(this.initialValue());

  protected readonly profileForm = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Le prénom est requis' });
      required(path.age, { message: 'L’âge est requis' });
      min(path.age, 18, { message: 'Application réservée aux 18 ans et plus' });
      max(path.age, 80, { message: 'Au-delà de 80 ans, consultez un professionnel' });
      required(path.heightCm, { message: 'La taille est requise' });
      min(path.heightCm, 120, { message: 'Minimum 120 cm' });
      max(path.heightCm, 230, { message: 'Maximum 230 cm' });
      required(path.weightKg, { message: 'Le poids est requis' });
      min(path.weightKg, 35, { message: 'Minimum 35 kg' });
      max(path.weightKg, 300, { message: 'Maximum 300 kg' });
      required(path.targetWeightKg, { message: 'Le poids visé est requis' });
      max(path.targetWeightKg, 300, { message: 'Maximum 300 kg' });
      validate(path.targetWeightKg, ({ value, valueOf }) => {
        const target = value();
        const height = valueOf(path.heightCm);
        if (!target || !height || bmi(target, height) >= MIN_HEALTHY_BMI) return undefined;
        const minimum = Math.ceil(MIN_HEALTHY_BMI * (height / 100) ** 2);
        return { kind: 'underweight', message: `Visez au moins ${minimum} kg (IMC 18,5)` };
      });
      min(path.waistCm, 40, { message: 'Minimum 40 cm' });
      max(path.waistCm, 200, { message: 'Maximum 200 cm' });
      required(path.startDate, { message: 'La date de début est requise' });
    },
    { submission: { action: async () => this.save() } },
  );

  protected export(): void {
    const url = URL.createObjectURL(
      new Blob([this.store.exportJson()], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `sportapp-${toIsoDate(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected async import(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;
    const imported =
      (!this.hasProfile() || confirm('Remplacer toutes les données actuelles ?')) &&
      this.store.importJson(await file.text());
    input.value = '';
    if (imported) this.model.set(this.initialValue());
    this.snackBar.open(imported ? 'Données importées' : 'Aucune donnée importée', 'OK', {
      duration: 4000,
    });
  }

  protected reset(): void {
    if (!confirm('Effacer le profil, les mesures et les séances ?')) return;
    this.store.reset();
    this.profileForm().reset(this.initialValue());
  }

  private save(): void {
    const value = this.model();
    const today = toIsoDate(new Date());
    this.store.saveProfile(
      {
        ...value,
        id: this.store.user()?.id ?? crypto.randomUUID(),
        name: value.name.trim(),
        age: value.age!,
        heightCm: value.heightCm!,
        weightKg: value.weightKg!,
        targetWeightKg: value.targetWeightKg!,
      },
      today,
    );
    this.router.navigateByUrl('/aujourdhui');
  }

  private initialValue(): ProfileForm {
    const user = this.store.user();
    if (user) {
      const { id, ...profile } = user;
      return {
        ...profile,
        weightKg: this.store.currentWeightKg(),
        waistCm: this.store.currentWaistCm(),
      };
    }
    return {
      name: '',
      sex: 'male',
      age: null,
      heightCm: null,
      weightKg: null,
      targetWeightKg: null,
      waistCm: null,
      activityLevel: 'light',
      programId: 'lose-fat',
      startDate: nextMonday(toIsoDate(new Date())),
    };
  }
}
