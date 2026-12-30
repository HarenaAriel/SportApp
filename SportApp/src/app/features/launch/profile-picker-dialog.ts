import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CatalogStore } from '../../core/data/catalog.store';
import { ProfileStore } from '../../core/data/profile.store';
import { Profile } from '../../core/models/profile.model';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';

export type LaunchChoice = { type: 'open'; id: string } | { type: 'create'; name: string };

@Component({
  selector: 'app-profile-picker-dialog',
  imports: [
    FormField,
    FormRoot,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  templateUrl: './profile-picker-dialog.html',
  styleUrl: './profile-picker-dialog.scss',
})
export class ProfilePickerDialog {
  private readonly ref = inject<MatDialogRef<ProfilePickerDialog, LaunchChoice>>(MatDialogRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly catalog = inject(CatalogStore);
  private readonly store = inject(ProfileStore);

  protected readonly profiles = computed(() =>
    this.store.profiles().map((profile) => ({
      profile,
      goal: this.catalog.goal(profile.goal.goalId).name,
    })),
  );

  private readonly model = signal({ name: '' });
  protected readonly createForm = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Saisissez un nom d’utilisateur' });
      maxLength(path.name, 40, { message: '40 caractères au maximum' });
      validate(path.name, ({ value }) =>
        this.isTaken(value()) ? { kind: 'taken', message: 'Ce nom est déjà utilisé' } : undefined,
      );
    },
    {
      submission: {
        action: async () => this.ref.close({ type: 'create', name: this.model().name.trim() }),
      },
    },
  );

  protected open(profile: Profile): void {
    this.ref.close({ type: 'open', id: profile.id });
  }

  protected async remove(profile: Profile): Promise<void> {
    const confirmed = await confirm(this.dialog, {
      title: `Supprimer ${profile.name} ?`,
      message: 'Son programme, ses mesures et ses séances seront définitivement effacés.',
      confirmLabel: 'Supprimer',
    });
    if (!confirmed) return;
    try {
      await this.store.remove(profile.id);
    } catch {
      this.snackBar.open('Suppression impossible', 'OK');
    }
  }

  private isTaken(name: string): boolean {
    return this.store
      .profiles()
      .some(
        (p) => p.name.localeCompare(name.trim(), 'fr', { sensitivity: 'base' }) === 0,
      );
  }
}
