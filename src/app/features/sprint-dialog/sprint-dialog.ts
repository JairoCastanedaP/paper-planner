import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { fromKey, months, todayKey, weekdayShort } from '../../core/dates';
import { isEn, tx } from '../../core/i18n';
import { newId } from '../../core/ids';
import { SprintMark, SprintMarkKind } from '../../core/models';
import { PlannerStore } from '../../core/planner-store';
import {
  SPRINT_COLORS,
  SPRINT_MARK_KINDS,
  dayOfSprint,
  markEmoji,
  marksInSprint,
  sprintByNumber,
  sprintEnd,
  sprintNumberOn,
} from '../../core/sprints';

/** 'mié 18 nov' / 'Wed, Nov 18' */
function shortDate(key: string): string {
  const d = fromKey(key);
  const month = months()[d.getMonth()].slice(0, 3);
  return isEn() ? `${weekdayShort(d.getDay())}, ${month} ${d.getDate()}` : `${weekdayShort(d.getDay())} ${d.getDate()} ${month.toLowerCase()}`;
}

/** Sprints: configurarlos, mostrarlos u ocultarlos, y las notas, hitos y color de cada uno. */
@Component({
  selector: 'app-sprint-dialog',
  imports: [FormsModule],
  templateUrl: './sprint-dialog.html',
  styleUrl: './sprint-dialog.scss',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class SprintDialog implements OnInit {
  /** Sprint que se abre (por defecto, el de hoy). */
  readonly initial = input<number | null>(null);
  readonly closed = output<void>();

  protected readonly store = inject(PlannerStore);
  protected readonly tx = tx;
  protected readonly colors = SPRINT_COLORS;
  protected readonly kinds = SPRINT_MARK_KINDS;
  protected readonly emoji = markEmoji;
  protected readonly short = shortDate;

  /** Formulario de configuración (la primera vez o al reajustar). */
  protected readonly configuring = signal(false);
  protected setup = { length: 14, number: 1, start: todayKey() };

  protected readonly number = signal(1);
  protected readonly sprint = computed(() => {
    const data = this.store.sprints();
    return data ? sprintByNumber(data, this.number()) : null;
  });
  protected readonly info = computed(() => this.store.sprints()?.info.find((i) => i.number === this.number()));
  protected readonly marks = computed(() => {
    const data = this.store.sprints();
    const sprint = this.sprint();
    return data && sprint ? marksInSprint(data, sprint) : [];
  });

  /** "Día 10 de 14" / "Empieza en 3 días" / "Terminó hace 5 días". */
  protected readonly status = computed(() => {
    const sprint = this.sprint();
    const length = this.store.sprints()?.settings.length ?? 0;
    if (!sprint) return '';
    const today = todayKey();
    if (today < sprint.start) {
      const days = dayOfSprint(sprint, today) * -1 + 1;
      return tx(`Empieza en ${days} ${days === 1 ? 'día' : 'días'}`, `Starts in ${days} ${days === 1 ? 'day' : 'days'}`);
    }
    if (today > sprint.end) return tx('Ya terminó', 'Finished');
    const day = dayOfSprint(sprint, today);
    const left = length - day;
    return tx(
      `Día ${day} de ${length} · ${left === 0 ? 'último día' : `quedan ${left} ${left === 1 ? 'día' : 'días'}`}`,
      `Day ${day} of ${length} · ${left === 0 ? 'last day' : `${left} ${left === 1 ? 'day' : 'days'} left`}`,
    );
  });

  /** Último día según lo que se está escribiendo en la configuración. */
  protected setupEnd(): string {
    return this.setup.start && this.setup.length >= 1 ? shortDate(sprintEnd(this.setup.start, this.setup.length)) : '';
  }

  protected draft: { kind: SprintMarkKind; text: string; date: string; end: string } = this.emptyDraft();
  protected notes = '';

  ngOnInit(): void {
    const data = this.store.sprints();
    if (!data) {
      this.configuring.set(true);
      return;
    }
    this.go(this.initial() ?? sprintNumberOn(data.settings, todayKey()) ?? data.settings.anchorNumber);
  }

  protected go(n: number): void {
    if (n < 1) return;
    this.number.set(n);
    this.notes = this.info()?.notes ?? '';
    this.draft = this.emptyDraft();
  }

  private emptyDraft() {
    return { kind: 'milestone' as SprintMarkKind, text: '', date: this.sprint()?.start ?? todayKey(), end: '' };
  }

  protected startConfiguring(): void {
    const data = this.store.sprints();
    if (data) {
      const s = data.settings;
      this.setup = { length: s.length, number: this.number(), start: sprintByNumber(data, this.number()).start };
    }
    this.configuring.set(true);
  }

  protected saveSetup(): void {
    const { length, number, start } = this.setup;
    if (!start || !(length >= 1) || !(number >= 1)) return;
    const enabled = this.store.sprints()?.settings.enabled ?? true;
    this.store.saveSprintSettings({ enabled, length: Math.round(length), anchorNumber: Math.round(number), anchorStart: start });
    this.configuring.set(false);
    this.go(Math.round(number));
  }

  protected setVisible(on: boolean): void {
    this.store.setSprintsVisible(on);
  }

  protected saveNotes(): void {
    this.store.saveSprintInfo({ number: this.number(), notes: this.notes.trim() || undefined, color: this.info()?.color });
  }

  protected setColor(color: string | undefined): void {
    this.store.saveSprintInfo({ number: this.number(), notes: this.info()?.notes, color });
  }

  protected addMark(): void {
    const d = this.draft;
    const text = d.text.trim();
    if (!text || !d.date) return;
    const mark: SprintMark = { id: newId(), kind: d.kind, text, date: d.date };
    if (d.end && d.end > d.date) mark.end = d.end;
    this.store.saveSprintMark(mark);
    this.draft = this.emptyDraft();
  }

  protected removeMark(id: string): void {
    this.store.deleteSprintMark(id);
  }

  protected markDates(m: SprintMark): string {
    return m.end ? `${shortDate(m.date)} – ${shortDate(m.end)}` : shortDate(m.date);
  }
}
