import { Component, computed, inject, input, output } from '@angular/core';
import { monthGrid, monthKeyOf, months, weekdayInitials } from '../../core/dates';
import { locale, tx } from '../../core/i18n';
import { holidayOn } from '../../core/holidays';
import { Occurrence } from '../../core/models';
import { PlannerStore, goalProgress } from '../../core/planner-store';
import { markEmoji, sprintOn } from '../../core/sprints';

interface MiniDay {
  date: string;
  num: number;
  inMonth: boolean;
  holiday?: string;
  /** Colores de las categorías del día (máximo 3 puntos). */
  dots: string[];
  important: boolean;
  /** Sprint del día (con los sprints visibles): su color va como franja debajo del número. */
  sprint?: { number: number; color: string };
}

interface Note {
  icon: string;
  text: string;
  /** Progreso del objetivo (p. ej. "8/25"): va aparte para que nunca se corte. */
  count?: string;
  color?: string;
  detail?: string;
  done?: boolean;
}

interface MonthSummary {
  index: number;
  name: string;
  weeks: MiniDay[][];
  notes: Note[];
  hidden: number;
}

/** Cuántas notas se muestran por mes antes de "+n más". */
const MAX_NOTES = 5;

/** Los 12 meses del año con lo más relevante de cada uno. */
@Component({
  selector: 'app-year-view',
  templateUrl: './year-view.html',
  styleUrl: './year-view.scss',
})
export class YearView {
  readonly year = input.required<number>();
  readonly today = input.required<string>();
  /** Filtro de categorías activo (vacío = todas). */
  readonly filter = input<string[]>([]);
  readonly monthOpened = output<number>();
  readonly daySelected = output<string>();

  private readonly store = inject(PlannerStore);
  protected readonly initials = weekdayInitials;
  protected readonly tx = tx;

  protected readonly months = computed<MonthSummary[]>(() =>
    months().map((name, index) => this.summarize(this.year(), index, name)),
  );

  private summarize(year: number, index: number, name: string): MonthSummary {
    const key = monthKeyOf(year, index);
    const colors = this.store.categoryMap();
    const filter = this.filter();
    const visible = (o: Occurrence) => !filter.length || filter.includes(o.event.categoryId);
    /** Sin filtrar: los objetivos cuentan sus propias actividades. */
    const monthOccurrences: Occurrence[] = [];
    const shown: Occurrence[] = [];

    const weeks = monthGrid(year, index).map((week) =>
      week.map((date): MiniDay => {
        const inMonth = date.startsWith(key);
        const all = inMonth ? this.store.occurrencesOn(date) : [];
        monthOccurrences.push(...all);
        const occurrences = all.filter(visible);
        shown.push(...occurrences);
        const dots = [...new Set(occurrences.map((o) => colors.get(o.event.categoryId)?.color ?? '#bbb'))];
        return {
          date,
          num: Number(date.slice(8)),
          inMonth,
          holiday: inMonth ? holidayOn(date) : undefined,
          dots: dots.slice(0, 3),
          important: occurrences.some((o) => o.event.important),
        };
      }),
    );

    const notes: Note[] = [];
    const sprints = this.store.sprints();
    const sprintsOn = !!sprints?.settings.enabled;
    if (sprintsOn) {
      for (const week of weeks) {
        for (const d of week) {
          const s = d.inMonth ? sprintOn(sprints!, d.date) : null;
          if (s) d.sprint = { number: s.number, color: s.color };
        }
      }
    }

    if (filter.length) {
      const done = shown.filter((o) => o.highlighted).length;
      notes.push({ icon: '🔎', text: tx(`${shown.length} actividades · ${done} resaltadas`, `${shown.length} activities · ${done} highlighted`) });
    }

    for (const goal of this.store.goals().filter((g) => g.month === key)) {
      notes.push({
        icon: goal.done ? '✅' : '🎯',
        text: goal.title.toUpperCase(),
        count: goal.target ? `${goalProgress(goal, monthOccurrences)}/${goal.target}` : undefined,
        detail: goal.detail,
        done: goal.done,
      });
    }

    const day = (o: Occurrence) => Number(o.date.slice(8));
    for (const o of shown.filter((o) => o.event.important)) {
      notes.push({ icon: '⭐', text: `${day(o)} · ${o.event.title}`, color: colors.get(o.event.categoryId)?.color });
    }
    // Hitos, vacaciones, cierres de Q… de los sprints que caen en este mes.
    if (sprintsOn) {
      for (const mark of sprints!.marks.filter((m) => m.date.startsWith(key) || (m.end && m.date < key && m.end >= key))) {
        const sprint = sprintOn(sprints!, mark.date);
        const from = mark.date.startsWith(key) ? Number(mark.date.slice(8)) : 1;
        const until = mark.end ? `–${mark.end.startsWith(key) ? Number(mark.end.slice(8)) : '…'}` : '';
        notes.push({ icon: markEmoji(mark.kind), text: `${from}${until} · ${mark.text}`, color: sprint?.color });
      }
    }
    for (const o of shown.filter((o) => o.event.categoryId === 'birthday')) {
      notes.push({ icon: '👑', text: `${day(o)} · ${o.event.title}` });
    }

    const totals = new Map<string, number>();
    for (const o of shown) {
      if (!o.event.amount) continue;
      const cur = o.event.currency ?? 'USD';
      totals.set(cur, (totals.get(cur) ?? 0) + o.event.amount);
    }
    if (totals.size) {
      notes.push({
        icon: '💸',
        text: [...totals].map(([cur, total]) => `${total.toLocaleString(locale())} ${cur}`).join(' · '),
      });
    }

    return {
      index,
      name,
      weeks,
      notes: notes.slice(0, MAX_NOTES),
      hidden: Math.max(0, notes.length - MAX_NOTES),
    };
  }

  protected isCurrent(index: number): boolean {
    return this.today().startsWith(monthKeyOf(this.year(), index));
  }
}
