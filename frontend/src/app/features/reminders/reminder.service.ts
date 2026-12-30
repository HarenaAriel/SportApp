import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/data/api.service';
import { toIsoDate } from '../../core/domain/schedule';
import { ReminderData, ReminderDialog, ReminderDialogResult } from './reminder-dialog';

@Injectable({ providedIn: 'root' })
export class ReminderService {
  private readonly api = inject(ApiService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  /** Shows the profile's pending reminders, which stay open until validated. */
  async notify(profileId: string): Promise<void> {
    const date = toIsoDate();
    // Reminders are a convenience: failing to read them must not block the app.
    const reminders = await firstValueFrom(this.api.readReminders(profileId, date)).catch(() => []);
    if (!reminders.length) return;

    const ref = this.dialog.open<ReminderDialog, ReminderData, ReminderDialogResult>(
      ReminderDialog,
      {
        data: { profileId, date, reminders },
        width: '480px',
        maxWidth: '95vw',
        disableClose: true,
        closeOnNavigation: false,
        role: 'alertdialog',
      },
    );
    if ((await firstValueFrom(ref.afterClosed())) === 'open-session') {
      await this.router.navigateByUrl('/aujourdhui');
    }
  }
}
