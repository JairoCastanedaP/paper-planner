import { fromKey, toKey } from './dates';
import { Habit } from './models';

/** ¿Al hábito le toca ese día? (según sus días de la semana y desde que empezó). */
export function isScheduled(habit: Habit, date: string): boolean {
  return date >= habit.start && habit.weekdays.includes(fromKey(date).getDay());
}

export const isDone = (habit: Habit, date: string) => habit.done.includes(date);

function previousDay(key: string): string {
  const d = fromKey(key);
  d.setDate(d.getDate() - 1);
  return toKey(d);
}

export interface Streak {
  /** Días seguidos cumplidos (contando solo los días en que tocaba). */
  current: number;
  /** La mejor racha que ha tenido. */
  best: number;
  /** Hoy toca y todavía no está hecho: si no se hace, se pierde la racha. */
  atRisk: boolean;
}

/**
 * Racha hasta hoy. Si hoy toca y aún no se hizo, la racha sigue viva (cuenta hasta ayer)
 * pero queda "en riesgo". Los días en que no toca no la rompen.
 */
export function streakOf(habit: Habit, today: string): Streak {
  const done = new Set(habit.done);
  const scheduledToday = isScheduled(habit, today);
  let day = scheduledToday && !done.has(today) ? previousDay(today) : today;
  let current = 0;
  while (day >= habit.start) {
    if (isScheduled(habit, day)) {
      if (!done.has(day)) break;
      current++;
    }
    day = previousDay(day);
  }

  // Mejor racha: se recorren los días desde el inicio hasta hoy.
  let best = 0;
  let run = 0;
  for (let d = fromKey(habit.start); toKey(d) <= today; d.setDate(d.getDate() + 1)) {
    const key = toKey(d);
    if (!isScheduled(habit, key)) continue;
    if (done.has(key)) best = Math.max(best, ++run);
    else if (key !== today) run = 0;
  }
  return { current, best: Math.max(best, current), atRisk: scheduledToday && !done.has(today) };
}
