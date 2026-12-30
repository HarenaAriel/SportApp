import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Profile } from '@shared/profile.model';
import { buildReminders, pendingReminders } from '../src/domain/reminders.ts';

// Program starting on Monday 2027-01-04 with sessions on Monday and Wednesday.
const session = (id: string, day: number) => ({ id, name: id, days: [day], exercises: [] });
const profile = {
  body: { weightKg: 80 },
  goal: { goalId: 'lose-fat', startDate: '2027-01-04' },
  plan: { durationWeeks: 12, sessions: [session('monday', 1), session('wednesday', 3)] },
  measurements: [{ date: '2027-01-04', weightKg: 80, waistCm: 90 }],
  sessionLogs: [],
} as unknown as Profile;

const ids = (p: Profile, date: string) => buildReminders(p, date).map((r) => r.id);

test('reminds of the program dates, sessions and measurements', () => {
  assert.deepEqual(ids(profile, '2027-01-03'), ['upcoming']);
  assert.deepEqual(ids(profile, '2027-01-06'), ['session', 'missed']);
  assert.deepEqual(ids(profile, '2027-01-12'), ['missed', 'weigh-in']);
  assert.deepEqual(ids(profile, '2027-03-29'), ['finished']);

  const logs = [{ date: '2027-01-04', sessionId: 'monday', done: true, loads: {} }];
  assert.deepEqual(ids({ ...profile, sessionLogs: logs }, '2027-01-04'), []);
});

test('hides what was validated, until the next day', () => {
  const validated: Profile = {
    ...profile,
    acknowledgedReminders: { date: '2027-01-06', ids: ['session'] },
  };
  const pending = (date: string) => pendingReminders(validated, date).map((r) => r.id);

  assert.deepEqual(pending('2027-01-06'), ['missed']);
  assert.deepEqual(pending('2027-01-11'), ['session', 'weigh-in']);
});
