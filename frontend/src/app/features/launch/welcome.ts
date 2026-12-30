import { Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProfileStore } from '../../core/data/profile.store';
import { ReminderService } from '../reminders/reminder.service';
import { LaunchChoice, ProfilePickerDialog } from './profile-picker-dialog';

@Component({
  selector: 'app-welcome',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="page">
      <section class="hero">
        <h1>Votre programme sur mesure</h1>
        <p>Entraînement et nutrition adaptés à votre corps et à votre objectif.</p>
        <p>
          <button matButton="tonal" (click)="choose()">
            <mat-icon>group</mat-icon> Choisir un profil
          </button>
        </p>
      </section>
    </div>
  `,
})
export class Welcome implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileStore);
  private readonly reminders = inject(ReminderService);

  ngOnInit(): void {
    this.profiles.select(null);
    this.choose();
  }

  protected async choose(): Promise<void> {
    const ref = this.dialog.open<ProfilePickerDialog, void, LaunchChoice>(ProfilePickerDialog, {
      width: '760px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
    });
    const choice = await firstValueFrom(ref.afterClosed());

    if (choice?.type === 'open') {
      this.profiles.select(choice.id);
      await this.router.navigateByUrl('/programme');
      await this.reminders.notify(choice.id);
    } else if (choice?.type === 'create') {
      await this.router.navigate(['/profil/nouveau'], { queryParams: { name: choice.name } });
    }
  }
}
