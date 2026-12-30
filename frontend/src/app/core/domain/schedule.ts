import type { Session, SessionExercise } from '../models/catalog.model';
import type { Phase } from '../models/profile.model';

// Dates are local calendar days as 'YYYY-MM-DD'; arithmetic is done in UTC to ignore DST.
const DAY_MS = 86_400_000;

export const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export function toIsoDate(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function addDays(iso: string, days: number): string {
  return new Date(utc(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY_MS);
}

/** 1 = Monday … 7 = Sunday. */
export function weekdayOf(iso: string): number {
  return new Date(utc(iso)).getUTCDay() || 7;
}

/** The given day if it is a Monday, otherwise the following Monday. */
export function nextMonday(iso: string): string {
  return addDays(iso, (8 - weekdayOf(iso)) % 7);
}

export interface ProgramStatus {
  state: 'upcoming' | 'active' | 'finished';
  week: number;
}

export function programStatus(startDate: string, weeks: number, date: string): ProgramStatus {
  const elapsed = daysBetween(startDate, date);
  if (elapsed < 0) return { state: 'upcoming', week: 1 };
  const week = Math.floor(elapsed / 7) + 1;
  return week > weeks ? { state: 'finished', week: weeks } : { state: 'active', week };
}

export function sessionsOn(sessions: Session[], date: string): Session[] {
  const day = weekdayOf(date);
  return sessions.filter((s) => s.days.includes(day));
}

export function phaseFor(phases: Phase[], week: number): Phase | undefined {
  return phases.find((p) => week >= p.fromWeek && week <= p.toWeek);
}

export function setsFor(exercise: SessionExercise, phase: Phase | undefined): number {
  return Math.min(exercise.sets, phase?.maxSets ?? exercise.sets);
}
