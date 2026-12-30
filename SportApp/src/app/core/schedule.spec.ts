import catalogJson from '../../../public/data.json';
import { Catalog, PROGRAM_IDS } from './models';
import { sumMacros } from './nutrition-calculator';
import { nextMonday, phaseFor, programStatus, sessionsOn, setsFor, weekdayOf } from './schedule';

const catalog = catalogJson as unknown as Catalog;

describe('schedule', () => {
  it('finds the next Monday across a year boundary', () => {
    expect(nextMonday('2026-12-30')).toBe('2027-01-04');
    expect(nextMonday('2027-01-04')).toBe('2027-01-04');
  });

  it('reports the program week and its limits', () => {
    const status = (date: string) => programStatus('2027-01-04', 12, date);
    expect(status('2027-01-03').state).toBe('upcoming');
    expect(status('2027-01-11')).toEqual({ state: 'active', week: 2 });
    expect(status('2027-03-28')).toEqual({ state: 'active', week: 12 });
    expect(status('2027-03-29').state).toBe('finished');
  });

  it('caps sets during learning weeks only', () => {
    const program = catalog.programs[0];
    const exercise = program.sessions[0].exercises[0];
    expect(setsFor(exercise, phaseFor(program, 1))).toBe(2);
    expect(setsFor(exercise, phaseFor(program, 3))).toBe(3);
  });
});

describe('data.json', () => {
  it('has one program per goal', () => {
    expect(catalog.programs.map((p) => p.id)).toEqual([...PROGRAM_IDS]);
  });

  it('only references existing workouts and meals', () => {
    const workouts = new Set(catalog.workouts.map((w) => w.id));
    const meals = new Map(catalog.nutrition.map((n) => [n.id, n]));
    for (const program of catalog.programs) {
      for (const session of program.sessions) {
        for (const e of session.exercises) expect(workouts, e.workoutId).toContain(e.workoutId);
      }
      expect(program.nutrition.weeklyMenu).toHaveLength(7);
      for (const { breakfast, lunch, dinner, snacks } of program.nutrition.weeklyMenu) {
        expect(meals.get(breakfast)?.type, breakfast).toBe('breakfast');
        expect(meals.get(lunch)?.type, lunch).toBe('lunch');
        expect(meals.get(dinner)?.type, dinner).toBe('dinner');
        for (const id of snacks) expect(meals.get(id)?.type, id).toBe('snack');
      }
    }
  });

  it('covers every week of each program with exactly one phase', () => {
    for (const program of catalog.programs) {
      for (let week = 1; week <= program.durationWeeks; week++) {
        const phases = program.phases.filter((p) => week >= p.fromWeek && week <= p.toWeek);
        expect(phases, `${program.id} week ${week}`).toHaveLength(1);
      }
    }
  });

  it('has calories consistent with macros', () => {
    for (const { id, nutrition } of catalog.nutrition) {
      const { proteinG, carbsG, fatG, calories } = sumMacros([nutrition]);
      const computed = 4 * proteinG + 4 * carbsG + 9 * fatG;
      expect(Math.abs(computed - calories), id).toBeLessThan(calories * 0.05);
    }
  });

  it('matches the PDF weekly plan for fat loss', () => {
    const program = catalog.programs[0];
    const week = Array.from({ length: 7 }, (_, i) => `2027-01-${String(4 + i).padStart(2, '0')}`);
    expect(week.map(weekdayOf)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(week.map((date) => sessionsOn(program, date)[0]?.kind ?? 'rest')).toEqual([
      'strength',
      'cardio',
      'strength',
      'recovery',
      'strength',
      'cardio',
      'rest',
    ]);
  });
});
