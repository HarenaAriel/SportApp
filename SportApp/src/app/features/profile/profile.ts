import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { CatalogStore } from '../../core/data/catalog.store';
import { ProfileStore } from '../../core/data/profile.store';
import { BMI_LABELS } from '../../core/domain/bmi';
import { confirm } from '../../shared/confirm-dialog/confirm-dialog';

const ACTIVITY_LABELS = {
  sedentary: 'Sédentaire',
  light: 'Légère',
  moderate: 'Modérée',
  active: 'Élevée',
};

@Component({
  selector: 'app-profile-page',
  imports: [DatePipe, DecimalPipe, RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class ProfilePage {
  private readonly catalog = inject(CatalogStore);
  private readonly profiles = inject(ProfileStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly safety = this.catalog.catalog().safety;
  protected readonly profile = computed(() => this.profiles.active()!);

  protected readonly details = computed(() => {
    const { body, goal, plan } = this.profile();
    return [
      { label: 'Objectif', value: this.catalog.goal(goal.goalId).name },
      { label: 'Sexe', value: body.sex === 'male' ? 'Homme' : 'Femme' },
      { label: 'Âge', value: `${body.age} ans` },
      { label: 'Taille', value: `${body.heightCm} cm` },
      { label: 'Poids au dernier calcul', value: `${body.weightKg.toLocaleString('fr')} kg` },
      { label: 'IMC', value: `${plan.bmi.toLocaleString('fr')} (${BMI_LABELS[plan.bmiCategory]})` },
      { label: 'Activité', value: ACTIVITY_LABELS[body.activityLevel] },
      { label: 'Niveau', value: body.experience === 'beginner' ? 'Débutant' : 'Intermédiaire' },
    ];
  });

  protected async remove(): Promise<void> {
    const { id, name } = this.profile();
    const confirmed = await confirm(this.dialog, {
      title: `Supprimer ${name} ?`,
      message: 'Son programme, ses mesures et ses séances seront définitivement effacés.',
      confirmLabel: 'Supprimer',
    });
    if (!confirmed) return;
    try {
      await this.router.navigateByUrl('/');
      await this.profiles.remove(id);
    } catch {
      this.snackBar.open('Suppression impossible', 'OK');
    }
  }
}
