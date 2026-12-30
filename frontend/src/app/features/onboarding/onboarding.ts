import { Component, computed, inject, input, linkedSignal, OnInit } from '@angular/core';
import { form, max, min, required, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatStepperModule } from '@angular/material/stepper';
import { Router, RouterLink } from '@angular/router';
import { CatalogStore } from '../../core/data/catalog.store';
import { ProfileStore } from '../../core/data/profile.store';
import { bmi } from '../../core/domain/bmi';
import {
  buildPlan,
  isGoalAvailable,
  suggestedTargetWeight,
  targetWeightError,
} from '../../core/domain/plan-builder';
import { nextMonday, toIsoDate } from '../../core/domain/schedule';
import { GoalId } from '../../core/models/catalog.model';
import { BodyInfo, GoalSettings } from '../../core/models/profile.model';
import { BodyStep } from './body-step';
import { GoalStep } from './goal-step';
import { OnboardingModel } from './onboarding.model';
import { PlanSummary } from './plan-summary';

@Component({
  selector: 'app-onboarding',
  imports: [
    BodyStep,
    GoalStep,
    PlanSummary,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatStepperModule,
  ],
  templateUrl: './onboarding.html',
})
export class Onboarding implements OnInit {
  private readonly catalog = inject(CatalogStore);
  private readonly profiles = inject(ProfileStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  /** Name typed in the launch dialog, from the query string. */
  readonly name = input<string>();
  readonly mode = input<'edit'>();

  protected readonly editing = computed(() => this.mode() === 'edit');
  protected readonly title = computed(() =>
    this.editing()
      ? `Recalculer le programme de ${this.profiles.active()?.name}`
      : `Bienvenue ${this.name()}, faisons connaissance`,
  );
  protected saving = false;

  private readonly model = linkedSignal(() => this.initialModel());

  protected readonly form = form(this.model, (path) => {
    required(path.age, { message: 'L’âge est requis' });
    min(path.age, 18, { message: 'Application réservée aux 18 ans et plus' });
    max(path.age, 80, { message: 'Au-delà de 80 ans, consultez un professionnel' });
    required(path.heightCm, { message: 'La taille est requise' });
    min(path.heightCm, 120, { message: 'Minimum 120 cm' });
    max(path.heightCm, 230, { message: 'Maximum 230 cm' });
    required(path.weightKg, { message: 'Le poids est requis' });
    min(path.weightKg, 35, { message: 'Minimum 35 kg' });
    max(path.weightKg, 300, { message: 'Maximum 300 kg' });
    min(path.waistCm, 40, { message: 'Minimum 40 cm' });
    max(path.waistCm, 200, { message: 'Maximum 200 cm' });
    validate(path.goalId, ({ value, valueOf }) => {
      const height = valueOf(path.heightCm);
      const weight = valueOf(path.weightKg);
      return height && weight && !isGoalAvailable(value(), bmi(weight, height))
        ? { kind: 'unavailable', message: 'Objectif non disponible' }
        : undefined;
    });
    required(path.targetWeightKg, {
      message: 'Le poids visé est requis',
      when: ({ valueOf }) => valueOf(path.goalId) !== 'musculation',
    });
    validate(path.targetWeightKg, ({ value, valueOf }) => {
      const target = value();
      const height = valueOf(path.heightCm);
      const weight = valueOf(path.weightKg);
      if (!target || !height || !weight) return undefined;
      const message = targetWeightError(valueOf(path.goalId), weight, height, target);
      return message ? { kind: 'target', message } : undefined;
    });
    required(path.startDate, { message: 'La date de début est requise' });
  });

  protected readonly bodyValid = computed(() =>
    [this.form.age, this.form.heightCm, this.form.weightKg, this.form.waistCm].every((field) =>
      field().valid(),
    ),
  );
  protected readonly goalValid = computed(() => this.bodyValid() && this.form().valid());

  protected readonly result = computed(() => {
    if (!this.goalValid()) return null;
    const value = this.model();
    const body: BodyInfo = {
      sex: value.sex,
      age: value.age!,
      heightCm: value.heightCm!,
      weightKg: value.weightKg!,
      waistCm: value.waistCm,
      activityLevel: value.activityLevel,
      experience: value.experience,
    };
    const goal: GoalSettings = {
      goalId: value.goalId,
      targetWeightKg: value.goalId === 'musculation' ? null : value.targetWeightKg,
      startDate: value.startDate,
    };
    return { body, goal, plan: buildPlan(body, goal, this.catalog.catalog()) };
  });

  ngOnInit(): void {
    if (!this.editing() && !this.name()?.trim()) this.router.navigateByUrl('/');
  }

  protected selectGoal(goalId: GoalId): void {
    const { heightCm, weightKg } = this.model();
    this.model.update((value) => ({
      ...value,
      goalId,
      targetWeightKg: suggestedTargetWeight(goalId, weightKg!, heightCm!),
    }));
  }

  /** Proposes a goal and target weight that suit the measurements just entered. */
  protected prepareGoal(): void {
    const { goalId, targetWeightKg, heightCm, weightKg } = this.model();
    if (!heightCm || !weightKg) return;
    if (!isGoalAvailable(goalId, bmi(weightKg, heightCm))) this.selectGoal('build-muscle');
    else if (targetWeightKg === null) this.selectGoal(goalId);
  }

  protected async save(): Promise<void> {
    const result = this.result();
    if (!result || this.saving) return;
    this.saving = true;

    const { body, goal, plan } = result;
    const measurement = { date: toIsoDate(), weightKg: body.weightKg, waistCm: body.waistCm };
    try {
      if (this.editing()) {
        const changed =
          body.weightKg !== this.profiles.currentWeightKg() ||
          body.waistCm !== this.profiles.currentWaistCm();
        if (!(await this.profiles.update((p) => ({ ...p, body, goal, plan })))) return;
        if (changed) await this.profiles.saveMeasurement(measurement);
      } else {
        const profile = await this.profiles.create({
          name: this.name()!.trim(),
          body,
          goal,
          plan,
          measurements: [measurement],
          sessionLogs: [],
        });
        this.profiles.select(profile.id);
      }
      await this.router.navigateByUrl('/programme');
    } catch (error) {
      const message = (error as { error?: { message?: string } }).error?.message;
      this.snackBar.open(message ?? 'Enregistrement impossible', 'OK');
    } finally {
      this.saving = false;
    }
  }

  private initialModel(): OnboardingModel {
    const profile = this.editing() ? this.profiles.active() : null;
    if (profile) {
      return {
        ...profile.body,
        ...profile.goal,
        weightKg: this.profiles.currentWeightKg(),
        waistCm: this.profiles.currentWaistCm(),
      };
    }
    return {
      sex: 'male',
      age: null,
      heightCm: null,
      weightKg: null,
      waistCm: null,
      activityLevel: 'light',
      experience: 'beginner',
      goalId: 'lose-fat',
      targetWeightKg: null,
      startDate: nextMonday(toIsoDate()),
    };
  }
}
