import { Component, computed, inject, input, output } from '@angular/core';
import { fromKey, pad, weekdayInitials } from '../../core/dates';
import { isDone, isScheduled, streakOf } from '../../core/habits';
import { tx } from '../../core/i18n';
import { Habit } from '../../core/models';
import { PlannerStore } from '../../core/planner-store';

type DayState = 'done' | 'missed' | 'today' | 'pending' | 'off';

interface TrackerDay {
  date: string;
  n: number;
  initial: string;
  state: DayState;
  canToggle: boolean;
}

/** Hoja de hábitos del mes: una fila por hábito con una casilla por día y su racha. */
@Component({
  selector: 'app-habit-tracker',
  templateUrl: './habit-tracker.html',
  styleUrl: './habit-tracker.scss',
})
export class HabitTracker {
  /** Mes que se está viendo (YYYY-MM). */
  readonly month = input.required<string>();
  readonly today = input.required<string>();
  readonly manage = output<void>();

  protected readonly store = inject(PlannerStore);
  protected readonly tx = tx;

  private readonly dates = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    const count = new Date(y, m, 0).getDate();
    return Array.from({ length: count }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`);
  });

  protected readonly rows = computed(() => {
    const today = this.today();
    const initials = weekdayInitials();
    return this.store.habits().map((habit) => ({
      habit,
      streak: streakOf(habit, today),
      days: this.dates().map<TrackerDay>((date) => {
        const scheduled = isScheduled(habit, date);
        const done = isDone(habit, date);
        const state: DayState = done
          ? 'done'
          : !scheduled
            ? 'off'
            : date === today
              ? 'today'
              : date < today
                ? 'missed'
                : 'pending';
        return {
          date,
          n: Number(date.slice(8)),
          initial: initials[fromKey(date).getDay()],
          state,
          canToggle: date <= today && (scheduled || done),
        };
      }),
    }));
  });

  protected toggle(habit: Habit, day: TrackerDay): void {
    if (day.canToggle) this.store.toggleHabit(habit.id, day.date);
  }

  protected label(habit: Habit, day: TrackerDay): string {
    const states: Record<DayState, [string, string]> = {
      done: ['cumplido', 'done'],
      missed: ['no cumplido', 'missed'],
      today: ['hoy, pendiente', 'today, pending'],
      pending: ['por venir', 'upcoming'],
      off: ['no toca', 'not scheduled'],
    };
    const [es, en] = states[day.state];
    return `${habit.name} · ${day.n} · ${tx(es, en)}`;
  }
}
