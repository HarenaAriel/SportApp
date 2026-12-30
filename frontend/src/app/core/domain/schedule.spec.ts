import { nextMonday, programStatus } from './schedule';

describe('schedule', () => {
  it('finds the next Monday across a year boundary', () => {
    expect(nextMonday('2026-12-30')).toBe('2027-01-04');
    expect(nextMonday('2027-01-04')).toBe('2027-01-04');
  });

  it('reports the program week and its limits', () => {
    const status = (date: string) => programStatus('2027-01-04', 12, date);
    expect(status('2027-01-03').state).toBe('upcoming');
    expect(status('2027-01-11')).toEqual({ state: 'active', week: 2 });
    expect(status('2027-03-29').state).toBe('finished');
  });
});
