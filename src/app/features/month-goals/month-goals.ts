import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { monthInText, pad, todayKey } from '../../core/dates';
import { newId } from '../../core/ids';
import { MonthGoal, Occurrence } from '../../core/models';
import { PlannerStore, goalProgress } from '../../core/planner-store';
import { lang, locale, tx } from '../../core/i18n';
import { isDone, isScheduled } from '../../core/habits';

interface GoalDraft {
  title: string;
  target: number | null;
  categoryId: string;
  match: string;
  detail: string;
}

/** Qué hace el editor: crear un objetivo nuevo o editar uno existente. */
type Editor = { mode: 'new' } | { mode: 'edit'; id: string };

/** La franja de "NOTAS" del calendario: objetivos, contadores y total de pagos. */
@Component({
  selector: 'app-month-goals',
  imports: [FormsModule],
  templateUrl: './month-goals.html',
  styleUrl: './month-goals.scss',
})
export class MonthGoals {
  protected readonly tx = tx;
  readonly month = input.required<string>();
  readonly occurrences = input.required<Occurrence[]>();

  protected readonly store = inject(PlannerStore);
  private readonly injector = inject(Injector);
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');
  private readonly detailInput = viewChild<ElementRef<HTMLTextAreaElement>>('detailInput');
  private readonly list = viewChild<ElementRef<HTMLUListElement>>('list');

  protected readonly goals = computed(() =>
    this.store.goals().filter((g) => g.month === this.month()),
  );

  protected readonly previousMonth = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  });

  protected readonly nextMonth = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    const d = new Date(y, m, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  });

  /** 'noviembre' / 'November' para un mes YYYY-MM. */
  protected monthName(key: string): string {
    return monthInText(Number(key.slice(5)) - 1);
  }

  /** Objetivos sin cumplir de este mes. */
  protected readonly pending = computed(() => this.goals().filter((g) => !g.done));

  /** Ofrecer pasar los pendientes al mes siguiente: solo en el mes actual o en meses pasados. */
  protected readonly canMovePending = computed(
    () => this.pending().length > 0 && this.month() <= todayKey().slice(0, 7),
  );

  /** Mes elegido en "Otro mes…" del editor. */
  protected moveTarget = '';

  protected readonly canCopyPrevious = computed(
    () =>
      this.goals().length === 0 &&
      this.store.goals().some((g) => g.month === this.previousMonth()),
  );

  /**
   * Resumen del mes: cuánto del mes ha pasado frente a cuánto se ha avanzado en los objetivos
   * (y en los hábitos, si hay). Un objetivo con meta cuenta su avance parcial (7/25 = 28 %).
   */
  protected readonly summary = computed(() => {
    const month = this.month();
    const today = todayKey();
    const [y, m] = month.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const current = today.slice(0, 7);
    const status: 'past' | 'current' | 'future' = month < current ? 'past' : month > current ? 'future' : 'current';
    const elapsedDays = status === 'past' ? daysInMonth : status === 'future' ? 0 : Number(today.slice(8));
    const elapsed = Math.round((elapsedDays / daysInMonth) * 100);

    const goals = this.goals();
    const occurrences = this.occurrences();
    const shares = goals.map((g) =>
      g.done ? 1 : g.target ? Math.min(1, goalProgress(g, occurrences) / g.target) : 0,
    );
    const goalsPct = shares.length ? Math.round((shares.reduce((a, b) => a + b, 0) / shares.length) * 100) : null;
    const doneCount = goals.filter((g) => g.done || (g.target && goalProgress(g, occurrences) >= g.target)).length;

    // Hábitos: días cumplidos sobre los que tocaban, del 1 hasta hoy (o todo el mes si ya pasó).
    const lastDay = `${month}-${pad(elapsedDays)}`;
    let due = 0;
    let kept = 0;
    for (const h of this.store.habits()) {
      for (let d = 1; d <= elapsedDays; d++) {
        const date = `${month}-${pad(d)}`;
        if (date > lastDay || !isScheduled(h, date)) continue;
        due++;
        if (isDone(h, date)) kept++;
      }
    }
    const habitsPct = due ? Math.round((kept / due) * 100) : null;

    // ¿Vamos al ritmo? Se compara el avance de los objetivos con lo transcurrido del mes.
    const pace =
      status !== 'current' || goalsPct === null
        ? null
        : goalsPct >= elapsed
          ? 'ahead'
          : goalsPct >= elapsed - 15
            ? 'onTrack'
            : 'behind';
    return { status, elapsed, elapsedDays, daysInMonth, goalsPct, doneCount, total: goals.length, habitsPct, kept, due, pace };
  });

  /** Total comprometido en el mes, separado por moneda. */
  protected readonly totals = computed(() => {
    const sums = new Map<string, number>();
    for (const o of this.occurrences()) {
      const { amount, currency } = o.event;
      if (!amount) continue;
      const cur = currency ?? 'USD';
      sums.set(cur, (sums.get(cur) ?? 0) + amount);
    }
    return [...sums].map(([cur, total]) => `${total.toLocaleString(locale())} ${cur}`);
  });

  protected readonly editor = signal<Editor | null>(null);
  protected readonly editingGoal = computed(() => {
    const e = this.editor();
    return e?.mode === 'edit' ? (this.goals().find((g) => g.id === e.id) ?? null) : null;
  });
  protected draft: GoalDraft = toDraft();

  constructor() {
    // Reacomoda al cambiar los objetivos (o su progreso) y cuando cambia el ancho de la franja.
    afterRenderEffect(() => {
      this.goals();
      this.occurrences();
      lang();
      this.pack();
    });
    const observer = new ResizeObserver(() => this.pack());
    afterRenderEffect(() => {
      const el = this.list()?.nativeElement;
      observer.disconnect();
      if (el) observer.observe(el);
    });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  /**
   * Acomoda los objetivos por ancho para llenar cada línea antes de empezar otra
   * ("primero el que quepa", del más ancho al más angosto). Solo cambia el `order` visual;
   * el orden en el que se leen y recorren con el teclado sigue siendo el original.
   */
  private pack(): void {
    const ul = this.list()?.nativeElement;
    if (!ul) return;
    const items = [...ul.children] as HTMLElement[];
    const available = ul.clientWidth;
    const gap = parseFloat(getComputedStyle(ul).columnGap) || 0;
    const sized = items
      .map((el) => ({ el, width: el.getBoundingClientRect().width }))
      .sort((a, b) => b.width - a.width);
    const rows: { left: number; items: HTMLElement[] }[] = [];
    for (const { el, width } of sized) {
      const row = rows.find((r) => r.left >= width + gap);
      if (row) {
        row.left -= width + gap;
        row.items.push(el);
      } else {
        rows.push({ left: available - width, items: [el] });
      }
    }
    let order = 0;
    for (const row of rows) for (const el of row.items) el.style.order = String(order++);
  }

  protected progress(goal: MonthGoal): number {
    return goalProgress(goal, this.occurrences());
  }

  protected percent(goal: MonthGoal): number {
    return goal.target ? Math.min(100, (this.progress(goal) / goal.target) * 100) : 0;
  }

  protected goalColor(goal: MonthGoal): string | null {
    return goal.categoryId ? (this.store.categoryMap().get(goal.categoryId)?.color ?? null) : null;
  }

  protected isEditing(goal: MonthGoal): boolean {
    const e = this.editor();
    return e?.mode === 'edit' && e.id === goal.id;
  }

  protected toggleDone(goal: MonthGoal): void {
    this.store.saveGoal({ ...goal, done: !goal.done });
  }

  /** Clic en el nombre: abre el editor (o lo cierra si ya estaba abierto). */
  protected openEditor(goal: MonthGoal): void {
    if (this.isEditing(goal)) {
      this.editor.set(null);
      return;
    }
    this.draft = toDraft(goal);
    this.editor.set({ mode: 'edit', id: goal.id });
    // Se enfoca el detalle: es lo que más se agrega después de crear el objetivo.
    afterNextRender(() => this.detailInput()?.nativeElement.focus(), { injector: this.injector });
  }

  protected startAdding(): void {
    this.draft = toDraft();
    this.editor.set({ mode: 'new' });
    afterNextRender(() => this.titleInput()?.nativeElement.focus(), { injector: this.injector });
  }

  protected save(): void {
    const d = this.draft;
    const title = d.title.trim();
    if (!title) return;
    const target = d.target && d.target > 0 ? Number(d.target) : undefined;
    const editing = this.editingGoal();
    this.store.saveGoal({
      id: editing?.id ?? newId(),
      month: editing?.month ?? this.month(),
      title,
      target,
      categoryId: target ? d.categoryId || undefined : undefined,
      match: target ? d.match.trim() || undefined : undefined,
      detail: d.detail.trim() || undefined,
      done: editing?.done ?? false,
    });
    this.editor.set(null);
  }

  protected remove(goal: MonthGoal): void {
    // Sin confirmación: el aviso inferior permite deshacer.
    if (this.isEditing(goal)) this.editor.set(null);
    this.store.deleteGoal(goal.id);
  }

  /** Guarda lo que se esté editando y pasa el objetivo a otro mes. */
  protected moveEditing(toMonth: string): void {
    const goal = this.editingGoal();
    if (!goal || !toMonth || toMonth === this.month()) return;
    this.save();
    this.store.moveGoals([goal.id], toMonth);
    this.moveTarget = '';
  }

  /** Mes elegido en "Copiar a otro mes…" del editor. */
  protected copyTarget = '';

  /** ¿Ese mes ya tiene un objetivo con el mismo nombre? (para no duplicarlo dos veces). */
  protected alreadyIn(month: string): boolean {
    const title = this.editingGoal()?.title.trim().toLowerCase();
    return !!title && this.store.goals().some((g) => g.month === month && g.title.trim().toLowerCase() === title);
  }

  /** Guarda lo que se esté editando y deja una copia del objetivo en otro mes. */
  protected copyEditing(toMonth: string): void {
    const goal = this.editingGoal();
    this.copyTarget = '';
    if (!goal || !toMonth || toMonth === this.month() || this.alreadyIn(toMonth)) return;
    this.save();
    this.store.copyGoalTo(goal.id, toMonth);
  }

  /** Pasa todos los objetivos sin cumplir al mes siguiente. */
  protected movePending(): void {
    this.store.moveGoals(
      this.pending().map((g) => g.id),
      this.nextMonth(),
    );
  }

  protected copyPrevious(): void {
    this.store.copyGoals(this.previousMonth(), this.month());
  }
}

function toDraft(goal?: MonthGoal): GoalDraft {
  return {
    title: goal?.title ?? '',
    target: goal?.target ?? null,
    categoryId: goal?.categoryId ?? '',
    match: goal?.match ?? '',
    detail: goal?.detail ?? '',
  };
}
