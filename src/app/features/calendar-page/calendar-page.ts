import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { hasCurrentConsent } from '../../core/account';
import { AuthService } from '../../core/auth';
import { fromKey, monthGrid, monthInText, monthKeyOf, months, toKey, todayKey, weekdayAndDay } from '../../core/dates';
import { Lang, isEn, lang, setLang, tx } from '../../core/i18n';
import { Occurrence } from '../../core/models';
import { PlannerStore, goalProgress } from '../../core/planner-store';
import { PreferencesService } from '../../core/preferences';
import { ThemeService } from '../../core/themes';
import { quoteOfDay } from '../../core/quotes';
import { ReminderService } from '../../core/reminders';
import { TourService } from '../../core/tour';
import { AccountDialog } from '../account-dialog/account-dialog';
import { CategoryManager } from '../category-manager/category-manager';
import { ConsentDialog } from '../consent-dialog/consent-dialog';
import { DayPanel } from '../day-panel/day-panel';
import { DayView } from '../day-view/day-view';
import { ExportDialog } from '../export-dialog/export-dialog';
import { SprintDialog } from '../sprint-dialog/sprint-dialog';
import { HabitDialog } from '../habit-dialog/habit-dialog';
import { HabitTracker } from '../habit-tracker/habit-tracker';
import { HabitReminderService } from '../../core/habit-reminders';
import { FilterBar } from '../filter-bar/filter-bar';
import { MonthGoals } from '../month-goals/month-goals';
import { HighlightChange, MonthGrid } from '../month-grid/month-grid';
import { ReminderModal } from '../reminder-modal/reminder-modal';
import { SearchPanel } from '../search-panel/search-panel';
import { ThemePicker } from '../theme-picker/theme-picker';
import { TourOverlay } from '../tour-overlay/tour-overlay';
import { UndoToast } from '../undo-toast/undo-toast';
import { YearView } from '../year-view/year-view';
import { WeekView, weekDays } from '../week-view/week-view';

type View = 'month' | 'year' | 'week' | 'day';

@Component({
  selector: 'app-calendar-page',
  imports: [
    MonthGrid,
    ExportDialog,
    SprintDialog,
    HabitDialog,
    HabitTracker,
    MonthGoals,
    DayPanel,
    DayView,
    YearView,
    WeekView,
    FilterBar,
    ThemePicker,
    ReminderModal,
    CategoryManager,
    SearchPanel,
    UndoToast,
    TourOverlay,
    AccountDialog,
    ConsentDialog,
  ],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.scss',
  host: {
    '(document:keydown.arrowleft)': 'onArrow($event, -1)',
    '(document:keydown.arrowright)': 'onArrow($event, 1)',
    '(document:keydown)': 'onShortcut($event)',
    '(window:scroll)': 'onScroll()',
    '(document:click)': 'menuOpen.set(false)',
    '(document:keydown.escape)': 'menuOpen.set(false)',
  },
})
export class CalendarPage {
  protected readonly store = inject(PlannerStore);
  private readonly router = inject(Router);
  private readonly reminders = inject(ReminderService);
  protected readonly tour = inject(TourService);
  protected readonly auth = inject(AuthService);
  private readonly stickyHeader = viewChild.required<ElementRef<HTMLElement>>('sticky');

  protected readonly view = signal<View>('month');
  protected readonly today = signal(todayKey());
  protected readonly year = signal(new Date().getFullYear());
  protected readonly month = signal(new Date().getMonth());
  /** Día de la vista de día. */
  protected readonly day = signal(todayKey());
  protected readonly selectedDate = signal<string | null>(null);
  protected readonly themesOpen = signal(false);
  protected readonly accountOpen = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly prefs = inject(PreferencesService);
  /** Cuántos elementos lleva cada guirnalda lateral, según su tipo (tema Colombiano). */
  protected readonly bulbSlots = Array.from({ length: 22 });
  protected readonly flagSlots = Array.from({ length: 18 });
  protected readonly itemSlots = Array.from({ length: 14 });
  /** Para la ambientación por mes de temas como "Colombiano". */
  protected readonly theme = inject(ThemeService);
  /** La cuenta aún no aceptó la versión vigente de la política y los términos. */
  protected readonly needsConsent = signal(false);
  protected readonly categoriesOpen = signal(false);
  protected readonly exportOpen = signal(false);
  protected readonly habitsOpen = signal(false);

  /** Imprime (o guarda en PDF) el mes como hoja de papel. Desde otra vista, pasa al mes. */
  protected printMonth(): void {
    if (this.view() !== 'month') {
      if (this.view() === 'day' || this.view() === 'week') {
        const d = fromKey(this.day());
        this.year.set(d.getFullYear());
        this.month.set(d.getMonth());
      }
      this.view.set('month');
    }
    this.menuOpen.set(false);
    this.selectedDate.set(null);
    // Se deja pintar el mes antes de abrir la ventana de impresión.
    setTimeout(() => window.print(), 400);
  }
  private readonly habitReminders = inject(HabitReminderService);
  /** Ventana de sprints abierta (con el sprint a mostrar; null = el de hoy). */
  protected readonly sprintOpen = signal<{ number: number | null } | null>(null);

  /** Menú → Sprints: la primera vez pide configurarlos; después los muestra u oculta. */
  protected toggleSprints(): void {
    if (!this.store.sprints()) this.sprintOpen.set({ number: null });
    else this.store.setSprintsVisible(!this.store.sprintsVisible());
  }
  protected readonly searchOpen = signal(false);
  /** Categorías filtradas (vacío = todas). */
  protected readonly filter = signal<string[]>([]);
  /** Al bajar, el encabezado se compacta y queda fijo arriba. */
  protected readonly compact = signal(false);

  protected readonly tx = tx;
  protected readonly lang = lang;

  protected switchLang(): void {
    setLang(lang() === 'es' ? 'en' : ('es' satisfies Lang));
  }

  protected readonly monthKey = computed(() => monthKeyOf(this.year(), this.month()));
  /** Mes que se ofrece exportar: el visible (en la vista de día, el de ese día). */
  protected readonly exportMonth = computed(() =>
    this.view() === 'day' || this.view() === 'week' ? this.day().slice(0, 7) : this.monthKey(),
  );

  protected readonly kicker = computed(() => {
    switch (this.view()) {
      case 'month':
        return `Paper Planner ${this.year()}`;
      case 'year':
        return tx('Paper Planner · Vista anual', 'Paper Planner · Year view');
      case 'day': {
        const d = fromKey(this.day());
        return `${months()[d.getMonth()]} ${d.getFullYear()} · ${tx('Vista del día', 'Day view')}`;
      }
      case 'week': {
        const d = fromKey(this.day());
        return `${months()[d.getMonth()]} ${d.getFullYear()} · ${tx('Vista semanal', 'Week view')}`;
      }
    }
  });

  /** '16 – 22 nov' / 'Nov 16 – 22' (o '29 nov – 5 dic' si la semana cambia de mes). */
  private readonly weekTitle = computed(() => {
    const days = weekDays(this.day());
    const a = fromKey(days[0]);
    const b = fromKey(days[6]);
    const mon = (d: Date) => (isEn() ? months()[d.getMonth()].slice(0, 3) : months()[d.getMonth()].slice(0, 3).toLowerCase());
    if (a.getMonth() === b.getMonth()) {
      return isEn() ? `${mon(a)} ${a.getDate()} – ${b.getDate()}` : `${a.getDate()} – ${b.getDate()} ${mon(a)}`;
    }
    return isEn()
      ? `${mon(a)} ${a.getDate()} – ${mon(b)} ${b.getDate()}`
      : `${a.getDate()} ${mon(a)} – ${b.getDate()} ${mon(b)}`;
  });

  /** Textos más largos posibles de cada vista: reservan el ancho del título. */
  protected readonly longest = computed(() => {
    switch (this.view()) {
      case 'month':
        return { kicker: `Paper Planner ${this.year()}`, title: tx('Septiembre', 'September') };
      case 'year':
        return { kicker: tx('Paper Planner · Vista anual', 'Paper Planner · Year view'), title: String(this.year()) };
      case 'day':
        return {
          kicker: `${tx('Septiembre', 'September')} ${fromKey(this.day()).getFullYear()} · ${tx('Vista del día', 'Day view')}`,
          title: tx('Miércoles 30', 'Wednesday 30'),
        };
      case 'week':
        return {
          kicker: `${tx('Septiembre', 'September')} ${fromKey(this.day()).getFullYear()} · ${tx('Vista semanal', 'Week view')}`,
          title: tx('28 sep – 4 oct', 'Sep 28 – Oct 4'),
        };
    }
  });

  protected readonly title = computed(() => {
    switch (this.view()) {
      case 'month':
        return months()[this.month()];
      case 'year':
        return String(this.year());
      case 'day':
        return weekdayAndDay(this.day());
      case 'week':
        return this.weekTitle();
    }
  });

  protected readonly periodName = computed(() =>
    tx(
      { month: 'mes', year: 'año', week: 'semana', day: 'día' }[this.view()],
      { month: 'month', year: 'year', week: 'week', day: 'day' }[this.view()],
    ),
  );

  protected readonly weeks = computed(() => monthGrid(this.year(), this.month()));

  private readonly occurrencesByDay = computed(() => {
    const map = new Map<string, Occurrence[]>();
    for (const week of this.weeks()) {
      for (const day of week) map.set(day, this.store.occurrencesOn(day));
    }
    return map;
  });

  private readonly passesFilter = computed(() => {
    const filter = this.filter();
    return (o: Occurrence) => !filter.length || filter.includes(o.event.categoryId);
  });

  /** Lo que se ve en el mes, con el filtro aplicado. */
  protected readonly visibleByDay = computed(() => {
    const pass = this.passesFilter();
    const map = new Map<string, Occurrence[]>();
    for (const [day, occurrences] of this.occurrencesByDay()) map.set(day, occurrences.filter(pass));
    return map;
  });

  /** Solo los días del mes visible (sin filtro), para metas y totales. */
  protected readonly monthOccurrences = computed(() =>
    [...this.occurrencesByDay()]
      .filter(([day]) => day.startsWith(this.monthKey()))
      .flatMap(([, occurrences]) => occurrences),
  );

  /** Con filtro: cuántas actividades hay en el periodo visible y cuántas se resaltaron. */
  protected readonly filterSummary = computed(() => {
    if (!this.filter().length) return '';
    const pass = this.passesFilter();
    let found: Occurrence[];
    let where: string;
    switch (this.view()) {
      case 'month':
        found = this.monthOccurrences().filter(pass);
        where = tx(`en ${monthInText(this.month())}`, `in ${monthInText(this.month())}`);
        break;
      case 'day':
        found = this.store.occurrencesOn(this.day()).filter(pass);
        where = tx('este día', 'this day');
        break;
      case 'week':
        found = weekDays(this.day()).flatMap((d) => this.store.occurrencesOn(d).filter(pass));
        where = tx('esta semana', 'this week');
        break;
      case 'year': {
        found = [];
        const year = this.year();
        for (let d = new Date(year, 0, 1); d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
          found.push(...this.store.occurrencesOn(toKey(d)).filter(pass));
        }
        where = tx(`en ${year}`, `in ${year}`);
        break;
      }
    }
    const done = found.filter((o) => o.highlighted).length;
    return tx(
      `${found.length} ${found.length === 1 ? 'actividad' : 'actividades'} ${where} · ${done} resaltadas`,
      `${found.length} ${found.length === 1 ? 'activity' : 'activities'} ${where} · ${done} highlighted`,
    );
  });

  constructor() {
    const user = this.auth.user();
    if (user && !user.guest) {
      // Sin conexión no se puede comprobar: se vuelve a revisar en la próxima visita.
      hasCurrentConsent(user.uid)
        .then((ok) => this.needsConsent.set(!ok))
        .catch((e) => console.warn('No se pudo revisar la autorización', e));
    }
    const destroyRef = inject(DestroyRef);
    // Temas con ambientación por mes: se aplica la del mes que se está viendo (no en la vista anual).
    effect(() => {
      const view = this.view();
      const month =
        view === 'month' ? this.month() : view === 'day' || view === 'week' ? fromKey(this.day()).getMonth() : null;
      this.theme.ambienceMonth.set(month);
    });
    destroyRef.onDestroy(() => this.theme.ambienceMonth.set(null));
    // La altura del encabezado fijo la usa la fila de días de la semana para quedar justo debajo.
    afterNextRender(() => {
      const el = this.stickyHeader().nativeElement;
      const observer = new ResizeObserver(() =>
        document.documentElement.style.setProperty('--sticky-h', `${el.offsetHeight}px`),
      );
      observer.observe(el);
      destroyRef.onDestroy(() => observer.disconnect());
      this.tour.startIfFirstTime();
    });
  }

  /** Objetivos del mes en una línea, para el encabezado compacto. */
  protected readonly goalStrip = computed(() => {
    const month = this.monthKey();
    const occurrences = this.monthOccurrences();
    return this.store
      .goals()
      .filter((g) => g.month === month)
      .map((g) => ({
        id: g.id,
        title: g.title,
        done: g.done,
        count: g.target ? `${goalProgress(g, occurrences)}/${g.target}` : '',
      }));
  });

  /** Frase del día: la de hoy (en la vista de día, la del día que se está viendo). */
  protected readonly quote = computed(() => quoteOfDay(this.view() === 'day' ? this.day() : this.today()));
  /** Las frases largas se ven en pocas líneas; un toque las muestra completas. */
  protected readonly quoteOpen = signal(false);

  protected toggleMenu(e: Event): void {
    // Sin esto, el clic llegaría al documento y cerraría el menú de inmediato.
    e.stopPropagation();
    this.menuOpen.update((open) => !open);
  }

  protected onScroll(): void {
    this.compact.set(window.scrollY > 60);
  }

  protected setView(view: View): void {
    if ((view === 'day' || view === 'week') && this.view() !== 'day' && this.view() !== 'week') {
      // Al entrar a la vista de día o de semana: hoy si está en el mes visible, si no el día 1.
      const today = todayKey();
      this.day.set(today.startsWith(this.monthKey()) ? today : `${this.monthKey()}-01`);
    }
    this.view.set(view);
  }

  protected move(delta: number): void {
    switch (this.view()) {
      case 'year':
        this.year.update((y) => y + delta);
        return;
      case 'day': {
        const d = fromKey(this.day());
        this.openDayView(toKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta)));
        return;
      }
      case 'week': {
        const d = fromKey(this.day());
        const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta * 7);
        this.day.set(toKey(next));
        this.year.set(next.getFullYear());
        this.month.set(next.getMonth());
        return;
      }
      case 'month': {
        const d = new Date(this.year(), this.month() + delta, 1);
        this.year.set(d.getFullYear());
        this.month.set(d.getMonth());
      }
    }
  }

  protected goToday(): void {
    const now = new Date();
    this.today.set(todayKey());
    this.year.set(now.getFullYear());
    this.month.set(now.getMonth());
    this.day.set(todayKey());
  }

  /** Vista de día en esa fecha (y el mes y el año siguen al día). */
  protected openDayView(date: string): void {
    const d = fromKey(date);
    this.selectedDate.set(null);
    this.day.set(date);
    this.year.set(d.getFullYear());
    this.month.set(d.getMonth());
    this.view.set('day');
  }

  /** Desde la búsqueda: ir al mes de ese día y abrir su detalle. */
  protected openDayFromSearch(date: string): void {
    this.searchOpen.set(false);
    this.goToMonth(date.slice(0, 7));
    this.selectedDate.set(date);
  }

  protected goToMonth(monthKey: string): void {
    const [y, m] = monthKey.split('-').map(Number);
    this.searchOpen.set(false);
    this.year.set(y);
    this.month.set(m - 1);
    this.view.set('month');
  }

  protected openMonth(index: number): void {
    this.month.set(index);
    this.view.set('month');
  }

  protected startTour(): void {
    this.selectedDate.set(null);
    this.view.set('month');
    window.scrollTo({ top: 0 });
    this.tour.start();
  }

  protected onHighlight(change: HighlightChange): void {
    this.store.setHighlighted(change.key, change.on);
  }

  protected async logout(): Promise<void> {
    await this.store.flush();
    await this.auth.logout();
    // Al cerrar sesión se vuelve a la pantalla de bienvenida.
    this.router.navigate(['/']);
  }

  /** "/" o Ctrl+K abren el buscador. */
  protected onShortcut(e: KeyboardEvent): void {
    if (isTyping(e) || this.tour.step()) return;
    if (e.key === '/' || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      this.searchOpen.set(true);
    }
  }

  protected onArrow(e: Event, delta: number): void {
    const overlayOpen =
      this.selectedDate() ||
      this.themesOpen() ||
      this.accountOpen() ||
      this.needsConsent() ||
      this.categoriesOpen() ||
      this.exportOpen() ||
      this.sprintOpen() ||
      this.habitsOpen() ||
      this.habitReminders.due().length ||
      this.searchOpen() ||
      this.tour.step() ||
      this.reminders.due().length;
    if (!isTyping(e) && !overlayOpen) this.move(delta);
  }
}

/** ¿El usuario está escribiendo en un campo? (Entonces los atajos de teclado no aplican.) */
function isTyping(e: Event): boolean {
  return e.target instanceof Element && !!e.target.closest('input, textarea, select, [contenteditable]');
}
