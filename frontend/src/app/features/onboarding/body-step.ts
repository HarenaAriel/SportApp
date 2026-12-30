import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { OnboardingModel } from './onboarding.model';

@Component({
  selector: 'app-body-step',
  imports: [FormField, MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './body-step.html',
})
export class BodyStep {
  readonly form = input.required<FieldTree<OnboardingModel>>();
}
