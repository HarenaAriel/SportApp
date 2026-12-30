import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Exercise, Session, SessionExercise } from '@shared/catalog.model';
import { Illustration } from '../../shared/illustration/illustration';

export interface DaySession extends Session {
  exercises: (SessionExercise & { exercise: Exercise })[];
}

export interface DayDialogData {
  label: string;
  sessions: DaySession[];
  warmUp: string;
  coolDown: string;
  /** Reminder of the current phase's lighter volume, when there is one. */
  setsNote: string | null;
}

@Component({
  selector: 'app-day-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, Illustration],
  templateUrl: './day-dialog.html',
  styleUrl: './day-dialog.scss',
})
export class DayDialog {
  protected readonly data = inject<DayDialogData>(MAT_DIALOG_DATA);
}
