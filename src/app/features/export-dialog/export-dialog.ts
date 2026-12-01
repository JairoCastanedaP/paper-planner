import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { monthInText, pad } from '../../core/dates';
import { tx } from '../../core/i18n';
import { daysBetween, downloadText, sprintIcsLines, toCsv, toIcs } from '../../core/export';
import { Occurrence } from '../../core/models';
import { PlannerStore } from '../../core/planner-store';

type Format = 'ics' | 'csv';
type Range = 'month' | 'year' | 'all';

/** Exportar el calendario a Google Calendar / Outlook (.ics) o a Excel (.csv). */
@Component({
  selector: 'app-export-dialog',
  imports: [FormsModule],
  templateUrl: './export-dialog.html',
  styleUrl: './export-dialog.scss',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class ExportDialog {
  protected readonly tx = tx;
  /** Mes que se está viendo (YYYY-MM). */
  readonly month = input.required<string>();
  /** Categorías del filtro activo (vacío = todas). */
  readonly filter = input<string[]>([]);
  readonly closed = output<void>();

  protected readonly store = inject(PlannerStore);
  protected readonly format = signal<Format>('ics');
  protected readonly range = signal<Range>('month');
  protected readonly onlyFiltered = signal(true);
  /** Incluir los sprints (y sus hitos, vacaciones…) si el usuario los maneja. */
  protected readonly withSprints = signal(true);
  protected readonly hasSprints = computed(() => !!this.store.sprints());

  protected readonly monthName = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    return tx(`${monthInText(m - 1)} de ${y}`, `${monthInText(m - 1)} ${y}`);
  });
  protected readonly yearName = computed(() => this.month().slice(0, 4));
  protected readonly filterNames = computed(() =>
    this.filter()
      .map((id) => this.store.categoryMap().get(id)?.name)
      .filter(Boolean)
      .join(', '),
  );

  /** "Todas (con repeticiones)" solo tiene sentido en el formato de calendario. */
  protected readonly effectiveRange = computed<Range>(() =>
    this.format() === 'csv' && this.range() === 'all' ? 'year' : this.range(),
  );

  private readonly categoryOk = computed(() => {
    const ids = this.onlyFiltered() ? this.filter() : [];
    return (categoryId: string) => !ids.length || ids.includes(categoryId);
  });

  /** Días que cubre la exportación. "Todas": de un año atrás a un año adelante (para los sprints). */
  private period(): [string, string] {
    const range = this.effectiveRange();
    const [y, m] = this.month().split('-').map(Number);
    if (range === 'month') return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}`];
    if (range === 'year') return [`${y}-01-01`, `${y}-12-31`];
    const now = new Date();
    return [`${now.getFullYear() - 1}-01-01`, `${now.getFullYear() + 1}-12-31`];
  }

  private readonly occurrences = computed<Occurrence[]>(() => {
    const range = this.effectiveRange();
    if (range === 'all') return [];
    const [from, to] = this.period();
    const ok = this.categoryOk();
    return daysBetween(from, to).flatMap((date) => this.store.occurrencesOn(date).filter((o) => ok(o.event.categoryId)));
  });

  private readonly series = computed(() => {
    const ok = this.categoryOk();
    return this.store.events().filter((ev) => ok(ev.categoryId));
  });

  protected readonly count = computed(() =>
    this.effectiveRange() === 'all' ? this.series().length : this.occurrences().length,
  );

  protected setFormat(f: Format): void {
    this.format.set(f);
    if (f === 'csv' && this.range() === 'all') this.range.set('year');
  }

  protected exportFile(): void {
    const range = this.effectiveRange();
    const categories = this.store.categoryMap();
    const suffix = range === 'month' ? this.month() : range === 'year' ? this.yearName() : 'todo';
    const name = `paper-planner-${suffix}`;
    const sprints = this.withSprints() ? this.store.sprints() : null;
    if (this.format() === 'csv') {
      downloadText(toCsv(this.occurrences(), categories, sprints), `${name}.csv`, 'text/csv;charset=utf-8');
    } else {
      const source = range === 'all' ? { series: this.series() } : { occurrences: this.occurrences() };
      const [from, to] = this.period();
      const extra = sprints ? sprintIcsLines(sprints, from, to) : [];
      downloadText(toIcs(source, categories, extra), `${name}.ics`, 'text/calendar;charset=utf-8');
    }
    this.closed.emit();
  }
}
