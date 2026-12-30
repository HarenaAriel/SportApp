import { TestBed } from '@angular/core/testing';
import { User } from './models';
import { STORAGE_KEY, UserStore } from './user-store';

const user: User = {
  id: '1',
  name: 'Test',
  sex: 'female',
  age: 30,
  heightCm: 165,
  weightKg: 70,
  targetWeightKg: 62,
  waistCm: 80,
  activityLevel: 'light',
  programId: 'lose-fat',
  startDate: '2027-01-04',
};

describe('UserStore', () => {
  beforeEach(() => localStorage.clear());

  const createStore = () => TestBed.inject(UserStore);

  it('persists data and restores it from an export', () => {
    const store = createStore();
    store.saveProfile(user, '2027-01-04');
    store.setLoad('2027-01-04', 'lf-full-a', 'db-squat', 10);
    const exported = store.exportJson();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('db-squat');

    store.reset();
    expect(store.importJson(exported)).toBe(true);
    expect(store.user()).toEqual(user);
    expect(store.lastLoad('db-squat', '2027-01-11')).toBe(10);
  });

  it('rejects invalid imports without losing data', () => {
    const store = createStore();
    store.saveProfile(user, '2027-01-04');

    for (const text of ['not json', '{}', '{"version":1,"user":{},"measurements":[],"sessions":[]}']) {
      expect(store.importJson(text)).toBe(false);
    }
    expect(store.user()).toEqual(user);
  });

  it('keeps unreadable stored data aside', () => {
    localStorage.setItem(STORAGE_KEY, 'broken');
    expect(createStore().user()).toBeNull();
    expect(localStorage.getItem(`${STORAGE_KEY}.invalid`)).toBe('broken');
  });

  it('records a measurement only when the profile weight or waist changes', () => {
    const store = createStore();
    store.saveProfile(user, '2027-01-04');
    store.saveProfile({ ...user, name: 'Renamed' }, '2027-01-05');
    expect(store.measurements()).toHaveLength(1);

    store.saveProfile({ ...user, weightKg: 69 }, '2027-01-11');
    expect(store.measurements().map((m) => m.weightKg)).toEqual([70, 69]);
    expect(store.currentWeightKg()).toBe(69);
  });
});
