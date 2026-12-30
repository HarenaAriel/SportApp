import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MatStepper } from '@angular/material/stepper';
import { CatalogStore } from '../../core/data/catalog.store';
import { Onboarding } from './onboarding';

describe('Onboarding', () => {
  it('keeps the goal options after applying their suggested target', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CatalogStore, useValue: { catalog: () => ({ goals: [] }) } },
      ],
    });
    const fixture = TestBed.createComponent(Onboarding);
    fixture.componentRef.setInput('name', 'Test');
    const component = fixture.componentInstance;
    component['model'].update((value) => ({ ...value, age: 30, heightCm: 170, weightKg: 90 }));

    const done = component['continueToGoal']({ next: () => undefined } as MatStepper);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/plans/options')
      .flush({
        bmi: 31.1,
        bmiCategory: 'obese',
        goals: [{ goalId: 'lose-fat', available: true, suggestedTargetKg: 81, target: null }],
      });
    await done;

    expect(component['model']().targetWeightKg).toBe(81);
    expect(component['options']()).not.toBeNull();
  });
});
