import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Reminder } from '@shared/api.model';
import { ProfileStore } from '../../core/data/profile.store';

export interface ReminderData {
  profileId: string;
  date: string;
  reminders: Reminder[];
}

export type ReminderDialogResult = 'validated' | 'open-session';

@Component({
  selector: 'app-reminder-dialog',
  imports: [DatePipe, MatButtonModule, MatDialogModule, MatIconModule],
  templateUrl: './reminder-dialog.html',
  styleUrl: './reminder-dialog.scss',
})
export class ReminderDialog {
  private readonly ref = inject<MatDialogRef<ReminderDialog, ReminderDialogResult>>(MatDialogRef);
  private readonly profiles = inject(ProfileStore);

  protected readonly data = inject<ReminderData>(MAT_DIALOG_DATA);
  protected readonly hasSession = this.data.reminders.some((r) => r.id === 'session');
  protected readonly saving = signal(false);

  /** Saves the validation, and only then closes. */
  protected async validate(result: ReminderDialogResult): Promise<void> {
    this.saving.set(true);
    const { profileId, date, reminders } = this.data;
    const saved = await this.profiles.acknowledgeReminders(profileId, {
      date,
      ids: reminders.map((r) => r.id),
    });
    this.saving.set(false);
    if (saved) this.ref.close(result);
  }
}
