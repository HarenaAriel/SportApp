import type { Reminder } from '@shared/api.model';
import type { Session } from '@shared/catalog.model';
import type { Profile } from '@shared/profile.model';

const WEIGH_IN_EVERY_DAYS = 7;
const WAIST_EVERY_DAYS = 28;
const RECALCULATE_AFTER_KG = 3;
const DAY_MS = 86_400_000;

// Dates are local calendar days as 'YYYY-MM-DD'; arithmetic is done in UTC to ignore DST.
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY_MS);
const addDays = (date: string, days: number) =>
  new Date(utc(date) + days * DAY_MS).toISOString().slice(0, 10);
const weekday = (date: string) => new Date(utc(date)).getUTCDay() || 7;

const longDate = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** What the person should be told when opening their profile on `date`. */
export function buildReminders(profile: Profile, date: string): Reminder[] {
  const { goal, plan, body, measurements, sessionLogs } = profile;
  const elapsed = daysBetween(goal.startDate, date);

  if (elapsed < 0) {
    return [
      {
        id: 'upcoming',
        icon: 'event',
        title: 'Votre programme commence bientôt',
        message: `Rendez-vous ${longDate.format(utc(goal.startDate))} pour la première séance.`,
      },
    ];
  }
  if (elapsed >= plan.durationWeeks * 7) {
    return [
      {
        id: 'finished',
        icon: 'emoji_events',
        title: 'Programme terminé',
        message: 'Bravo ! Recalculez un nouveau programme depuis votre profil.',
      },
    ];
  }

  const reminders: Reminder[] = [];
  const required = plan.sessions.filter((s) => !s.optional);
  const pendingOn = (day: string): Session[] =>
    required.filter(
      (s) =>
        s.days.includes(weekday(day)) &&
        !sessionLogs.some((l) => l.done && l.date === day && l.sessionId === s.id),
    );

  const today = pendingOn(date);
  if (today.length) {
    reminders.push({
      id: 'session',
      icon: 'fitness_center',
      title: 'Séance du jour',
      message: today
        .map((s) => `${s.name}, ${s.durationMin} à ${s.durationMax} min.`)
        .join(' '),
    });
  }

  const weekStart = addDays(goal.startDate, Math.floor(elapsed / 7) * 7);
  const missed = Array.from({ length: elapsed % 7 }, (_, i) => addDays(weekStart, i)).flatMap(
    pendingOn,
  );
  if (missed.length) {
    reminders.push({
      id: 'missed',
      icon: 'history',
      title: missed.length > 1 ? `${missed.length} séances non validées` : 'Une séance non validée',
      message: `Cette semaine : ${missed.map((s) => s.name).join(', ')}.`,
    });
  }

  const sinceWeighIn = daysBetween(measurements.at(-1)?.date ?? goal.startDate, date);
  if (sinceWeighIn >= WEIGH_IN_EVERY_DAYS) {
    reminders.push({
      id: 'weigh-in',
      icon: 'monitor_weight',
      title: 'Pesée de la semaine',
      message: `Votre dernière pesée date de ${sinceWeighIn} jours. Pesez-vous le matin, à jeun.`,
    });
  }

  const lastWaist = measurements.findLast((m) => m.waistCm !== null)?.date ?? goal.startDate;
  if (goal.goalId === 'lose-fat' && daysBetween(lastWaist, date) >= WAIST_EVERY_DAYS) {
    reminders.push({
      id: 'waist',
      icon: 'straighten',
      title: 'Tour de taille',
      message: 'Mesurez-le toutes les 4 semaines, au même endroit.',
    });
  }

  const change = (measurements.at(-1)?.weightKg ?? body.weightKg) - body.weightKg;
  if (Math.abs(change) >= RECALCULATE_AFTER_KG) {
    reminders.push({
      id: 'recalculate',
      icon: 'autorenew',
      title: 'Programme à mettre à jour',
      message: 'Votre poids a changé. Recalculez votre programme depuis votre profil.',
    });
  }

  return reminders;
}

/** Reminders not yet validated on `date`. */
export function pendingReminders(profile: Profile, date: string): Reminder[] {
  const seen =
    profile.acknowledgedReminders?.date === date ? profile.acknowledgedReminders.ids : [];
  return buildReminders(profile, date).filter((r) => !seen.includes(r.id));
}
