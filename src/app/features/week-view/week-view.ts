import { Component, computed, inject, input, output } from '@angular/core';
import { fromKey, toKey, weekdays } from '../../core/dates';
import { holidayOn } from '../../core/holidays';
import { tx } from '../../core/i18n';
import { Occurrence } from '../../core/models';
import { PlannerStore } from '../../core/planner-store';
import { sprintOn } from '../../core/sprints';
import { EventChip } from '../event-chip/event-chip';
import { HighlightChange } from '../month-grid/month-grid';

/** Domingo de la semana de esa fecha (el calendario empieza en domingo). */
export function weekStart(date: string): string {
  const d = fromKey(date);
  d.setDate(d.getDate() - d.getDay());
  return toKey(d);
}

/** Los 7 días (domingo a sábado) de la semana de esa fecha. */
export function weekDays(date: string): string[] {
  const d = fromKey(weekStart(date));
  return Array.from({ length: 7 }, (_, i) => toKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)));
}

interface WeekDay {
  date: string;
  name: string;
  short: string;
  number: number;
  holiday?: string;
  isToday: boolean;
  sunday: boolean;
  sprintColor?: string;
  allDay: Occurrence[];
}

interface WeekHour {
  hour: number;
  label: string;
  isNow: boolean;
  /** Una celda por día con las actividades que empiezan en esa hora. */
  cells: Occurrence[][];
}

/** Vista semanal: los 7 días en columnas, con fila de "todo el día" y horario por horas. */
@Component({
  selector: 'app-week-view',
  imports: [EventChip],
  templateUrl: './week-view.html',
  styleUrl: './week-view.scss',
})
export class WeekView {
  /** Cualquier día de la semana a mostrar. */
  readonly date = input.required<string>();
  readonly today = input.required<string>();
  readonly filter = input<string[]>([]);

  readonly daySelected = output<string>();
  readonly highlightChange = output<HighlightChange>();

  private readonly store = inject(PlannerStore);
  protected readonly tx = tx;

  private readonly dates = computed(() => weekDays(this.date()));

  private readonly occurrences = computed(() => {
    const filter = this.filter();
    return this.dates().map((day) =>
      this.store.occurrencesOn(day).filter((o) => !filter.length || filter.includes(o.event.categoryId)),
    );
  });

  protected readonly days = computed<WeekDay[]>(() => {
    const names = weekdays();
    const sprints = this.store.sprints();
    return this.dates().map((date, i) => ({
      date,
      name: names[i],
      short: names[i].slice(0, 3),
      number: fromKey(date).getDate(),
      holiday: holidayOn(date),
      isToday: date === this.today(),
      sunday: i === 0,
      sprintColor: sprints?.settings.enabled ? sprintOn(sprints, date)?.color : undefined,
      allDay: this.occurrences()[i].filter((o) => !o.event.time),
    }));
  });

  protected readonly hasAllDay = computed(() => this.days().some((d) => d.allDay.length));

  /** Horas de 6 a 22 (o más, si hay actividades fuera de ese rango). */
  protected readonly hours = computed<WeekHour[]>(() => {
    const hourOf = (o: Occurrence) => Number(o.event.time!.slice(0, 2));
    const timed = this.occurrences().map((list) => list.filter((o) => o.event.time));
    const all = timed.flat();
    const first = Math.min(6, ...all.map(hourOf));
    const last = Math.max(22, ...all.map(hourOf));
    const now = new Date();
    const todayIndex = this.dates().indexOf(this.today());
    const rows: WeekHour[] = [];
    for (let hour = first; hour <= last; hour++) {
      rows.push({
        hour,
        label: `${hour % 12 === 0 ? 12 : hour % 12}${hour >= 12 ? 'pm' : 'am'}`,
        isNow: todayIndex >= 0 && now.getHours() === hour,
        cells: timed.map((list) => list.filter((o) => hourOf(o) === hour)),
      });
    }
    return rows;
  });

  /** Columna de hoy (para resaltarla en todas las filas). */
  protected readonly todayIndex = computed(() => this.dates().indexOf(this.today()));
}
