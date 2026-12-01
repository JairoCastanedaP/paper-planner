import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { todayKey, weekdayInitials, weekdays } from '../../core/dates';
import { askNotificationPermission, notificationStatus } from '../../core/habit-reminders';
import { streakOf } from '../../core/habits';
import { tx } from '../../core/i18n';
import { newId } from '../../core/ids';
import { Habit } from '../../core/models';
import { PlannerStore } from '../../core/planner-store';

interface HabitDraft {
  id?: string;
  name: string;
  emoji: string;
  weekdays: boolean[];
  reminder: string;
  start: string;
}

const EMOJIS = ['🏋️', '🏃', '📚', '🇬🇧', '🧘', '💧', '🥗', '😴', '💊', '✍️', '🎸', '🧹'];

/** Hábitos: crearlos, editarlos (días, recordatorio) y ver su racha. */
@Component({
  selector: 'app-habit-dialog',
  imports: [FormsModule],
  templateUrl: './habit-dialog.html',
  styleUrl: './habit-dialog.scss',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class HabitDialog {
  readonly closed = output<void>();

  protected readonly store = inject(PlannerStore);
  protected readonly tx = tx;
  protected readonly emojis = EMOJIS;
  protected readonly initials = weekdayInitials;
  protected readonly dayNames = weekdays;

  protected readonly rows = computed(() =>
    this.store.habits().map((habit) => ({ habit, streak: streakOf(habit, todayKey()) })),
  );

  protected readonly editing = signal(false);
  protected draft: HabitDraft = emptyDraft();
  protected readonly permission = signal(notificationStatus());

  protected startNew(): void {
    this.draft = emptyDraft();
    this.editing.set(true);
  }

  protected edit(h: Habit): void {
    this.draft = {
      id: h.id,
      name: h.name,
      emoji: h.emoji,
      weekdays: Array.from({ length: 7 }, (_, i) => h.weekdays.includes(i)),
      reminder: h.reminder ?? '',
      start: h.start,
    };
    this.editing.set(true);
  }

  protected toggleDay(i: number): void {
    this.draft.weekdays[i] = !this.draft.weekdays[i];
  }

  protected days(h: Habit): string {
    if (h.weekdays.length === 7) return tx('Todos los días', 'Every day');
    const names = weekdays();
    return h.weekdays.map((d) => names[d].slice(0, 3)).join(' · ');
  }

  protected async save(): Promise<void> {
    const d = this.draft;
    const name = d.name.trim();
    const days = d.weekdays.flatMap((on, i) => (on ? [i] : []));
    if (!name || !days.length) return;
    const previous = this.store.habits().find((h) => h.id === d.id);
    this.store.saveHabit({
      id: d.id ?? newId(),
      name,
      emoji: d.emoji || '✅',
      weekdays: days,
      reminder: d.reminder || undefined,
      start: d.start || todayKey(),
      done: previous?.done ?? [],
    });
    this.editing.set(false);
    // Con recordatorio, se pide permiso para mostrarlo como notificación del sistema.
    if (d.reminder && this.permission() === 'default') await this.allowNotifications();
  }

  protected remove(): void {
    if (this.draft.id) this.store.deleteHabit(this.draft.id);
    this.editing.set(false);
  }

  protected async allowNotifications(): Promise<void> {
    await askNotificationPermission();
    this.permission.set(notificationStatus());
  }
}

function emptyDraft(): HabitDraft {
  return { name: '', emoji: '🏋️', weekdays: Array(7).fill(true), reminder: '', start: todayKey() };
}
