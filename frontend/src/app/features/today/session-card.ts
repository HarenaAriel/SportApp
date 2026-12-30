import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ProfileStore } from '../../core/data/profile.store';
import { Exercise, Session, SessionExercise } from '../../core/models/catalog.model';
import { Illustration } from '../../shared/illustration/illustration';

export interface SessionView extends Session {
  done: boolean;
  exercises: (SessionExercise & {
    exercise: Exercise;
    load: number | null;
    lastLoad: number | undefined;
  })[];
}

@Component({
  selector: 'app-session-card',
  imports: [MatButtonModule, MatIconModule, Illustration],
  templateUrl: './session-card.html',
  styleUrl: './session-card.scss',
})
export class SessionCard {
  protected readonly profiles = inject(ProfileStore);

  readonly session = input.required<SessionView>();
  readonly date = input.required<string>();
  /** Future sessions can be previewed but not logged. */
  readonly locked = input.required<boolean>();
  readonly warmUp = input.required<string>();
  readonly coolDown = input.required<string>();

  protected saveLoad(exerciseId: string, input: HTMLInputElement): void {
    const kg = input.value === '' ? null : input.valueAsNumber;
    if (kg !== null && !(kg >= 0)) return;
    this.profiles.setLoad(this.date(), this.session().id, exerciseId, kg);
  }
}
