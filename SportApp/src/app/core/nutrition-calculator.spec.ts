import { NutritionPlan, User } from './models';
import { dailyTargets, portionFactor } from './nutrition-calculator';

const user: User = {
  id: '1',
  name: 'Test',
  sex: 'male',
  age: 30,
  heightCm: 175,
  weightKg: 80,
  targetWeightKg: 72,
  waistCm: null,
  activityLevel: 'light',
  programId: 'lose-fat',
  startDate: '2027-01-04',
};

const deficit: NutritionPlan = {
  summary: '',
  calorieAdjustment: -450,
  proteinPerKg: 1.8,
  fatPerKg: 0.8,
  advice: [],
  weeklyMenu: [],
};

describe('nutrition calculator', () => {
  it('applies the deficit and bases macros on the target weight', () => {
    // BMR 1748.75 × 1.375 = 2404.5
    expect(dailyTargets(user, 80, deficit)).toEqual({
      maintenance: 2400,
      calories: 1950,
      proteinG: 130,
      fatG: 58,
      carbsG: 227,
    });
  });

  it('never prescribes a deficit to an underweight person', () => {
    const targets = dailyTargets(user, 55, deficit);
    expect(targets.calories).toBe(targets.maintenance);
  });

  it('does not go below the minimum calorie floor', () => {
    const small: User = {
      ...user,
      sex: 'female',
      age: 60,
      heightCm: 150,
      activityLevel: 'sedentary',
    };
    expect(dailyTargets(small, 50, deficit).calories).toBe(1200);
  });

  it('scales portions by calories without overshooting protein', () => {
    const menu = { calories: 1600, proteinG: 120, carbsG: 180, fatG: 45 };
    const factor = (calories: number, proteinG: number) =>
      portionFactor({ calories, proteinG, carbsG: 0, fatG: 0 }, menu);

    expect(factor(1600, 120)).toBe(1);
    expect(factor(2400, 120)).toBe(1.1);
    expect(factor(4000, 300)).toBe(1.6);
    expect(factor(900, 120)).toBe(0.7);
  });
});
