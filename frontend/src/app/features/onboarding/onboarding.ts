import {
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  OnInit,
} from '@angular/core';
import { form, max, min, required, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { GoalOptionsResponse } from '@shared/api.model';
import { GoalId } from '@shared/catalog.model';
import { BodyInfo, GoalSettings, Plan } from '@shared/profile.model';
import { ApiService } from '../../core/data/api.service';
import { ProfileStore } from '../../core/data/profile.store';
import { nextMonday, toIsoDate } from '../../core/domain/schedule';
import { ReminderService } from '../reminders/reminder.service';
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
  private readonly api = inject(ApiService);
  private readonly profiles = inject(ProfileStore);
  private readonly reminders = inject(ReminderService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly changeDetector = inject(ChangeDetectorRef);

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
    validate(path.goalId, ({ value }) =>
      this.option(value())?.available === false
        ? { kind: 'unavailable', message: 'Objectif non disponible' }
        : undefined,
    );
    required(path.targetWeightKg, {
      message: 'Le poids visé est requis',
      when: ({ valueOf }) => valueOf(path.goalId) !== 'musculation',
    });
    validate(path.targetWeightKg, ({ value, valueOf }) => {
      const target = value();
      const range = this.option(valueOf(path.goalId))?.target;
      if (target === null || !range) return undefined;
      if (target < range.min) return { kind: 'target', message: range.minMessage };
      if (target > range.max) return { kind: 'target', message: range.maxMessage };
      return undefined;
    });
    required(path.startDate, { message: 'La date de début est requise' });
  });

  private readonly body = computed<BodyInfo | null>(() => {
    const fields = [this.form.age, this.form.heightCm, this.form.weightKg, this.form.waistCm];
    if (!fields.every((field) => field().valid())) return null;
    const value = this.model();
    return {
      sex: value.sex,
      age: value.age!,
      heightCm: value.heightCm!,
      weightKg: value.weightKg!,
      waistCm: value.waistCm,
      activityLevel: value.activityLevel,
      experience: value.experience,
    };
  });
  protected readonly bodyValid = computed(() => this.body() !== null);

  protected readonly goal = computed<GoalSettings>(() => {
    const { goalId, targetWeightKg, startDate } = this.model();
    return {
      goalId,
      targetWeightKg: goalId === 'musculation' ? null : targetWeightKg,
      startDate,
    };
  });

  // Server answers are discarded as soon as the values they were computed from change.
  // The keys are computed signals so that an unchanged value does not reset the answer.
  private readonly bodyKey = computed(() => JSON.stringify(this.body()));
  private readonly planKey = computed(() => JSON.stringify([this.body(), this.goal()]));
  protected readonly options = linkedSignal<string, GoalOptionsResponse | null>({
    source: this.bodyKey,
    computation: () => null,
  });
  protected readonly preview = linkedSignal<string, Plan | null>({
    source: this.planKey,
    computation: () => null,
  });
  protected readonly goalValid = computed(() => this.options() !== null && this.form().valid());

  ngOnInit(): void {
    if (!this.editing() && !this.name()?.trim()) this.router.navigateByUrl('/');
  }

  protected selectGoal(goalId: GoalId): void {
    this.model.update((value) => ({
      ...value,
      goalId,
      targetWeightKg: this.option(goalId)?.suggestedTargetKg ?? null,
    }));
  }

  /** Asks which goals suit the measurements, then moves to the goal step. */
  protected async continueToGoal(stepper: MatStepper): Promise<void> {
    const body = this.body();
    if (!body) return;
    const options = await this.request(firstValueFrom(this.api.goalOptions(body)));
    if (!options) return;
    this.options.set(options);

    const { goalId, targetWeightKg } = this.model();
    if (this.option(goalId)?.available === false) this.selectGoal('build-muscle');
    else if (targetWeightKg === null) this.selectGoal(goalId);
    this.next(stepper);
  }

  protected async continueToSummary(stepper: MatStepper): Promise<void> {
    const body = this.body();
    if (!body || !this.goalValid()) return;
    const request = this.api.previewPlan({ body, goal: this.goal() });
    const plan = await this.request(firstValueFrom(request));
    if (!plan) return;
    this.preview.set(plan);
    this.next(stepper);
  }

  protected async save(): Promise<void> {
    const body = this.body();
    if (!body || !this.preview() || this.saving) return;
    this.saving = true;

    const program = { body, goal: this.goal(), date: toIsoDate() };
    try {
      if (this.editing()) {
        if (!(await this.profiles.updateProgram(program))) return;
        await this.router.navigateByUrl('/programme');
      } else {
        const profile = await this.request(
          this.profiles.create({ ...program, name: this.name()!.trim() }),
        );
        if (!profile) return;
        this.profiles.select(profile.id);
        await this.router.navigateByUrl('/programme');
        await this.reminders.notify(profile.id);
      }
    } finally {
      this.saving = false;
    }
  }

  private option(goalId: GoalId) {
    return this.options()?.goals.find((o) => o.goalId === goalId);
  }

  private next(stepper: MatStepper): void {
    // The step must be marked complete before a linear stepper lets us leave it.
    this.changeDetector.detectChanges();
    stepper.next();
  }

  /** Shows the server's message when a request fails. */
  private async request<T>(result: Promise<T>): Promise<T | null> {
    try {
      return await result;
    } catch (error) {
      const message = (error as { error?: { message?: string } }).error?.message;
      this.snackBar.open(message ?? 'Le serveur ne répond pas', 'OK');
      return null;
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
