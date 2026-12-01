/** Categoría de actividad: define el color del marcador y un icono opcional. */
export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
  /** El usuario eligió este color: los temas no lo reemplazan. */
  customColor?: boolean;
}

export type RecurrenceType = 'none' | 'weekly' | 'monthly' | 'yearly';

export interface Recurrence {
  type: RecurrenceType;
  /** Solo para 'weekly': 0 = domingo … 6 = sábado. */
  weekdays?: number[];
  /** Último día (inclusive) en que se repite, formato YYYY-MM-DD. */
  until?: string;
}

export type Currency = 'USD' | 'COP';

/** Una actividad. Si se repite, `date` es el primer día de la serie. */
export interface PlannerEvent {
  id: string;
  title: string;
  categoryId: string;
  date: string;
  time?: string;
  notes?: string;
  amount?: number;
  currency?: Currency;
  recurrence: Recurrence;
  /** "Muy importante": aparece destacada y genera un recordatorio. */
  important?: boolean;
  /** Minutos de anticipación del recordatorio (0 = en el momento, 1440 = un día antes). */
  reminderMinutes?: number;
  /** Días de la serie que se eliminaron individualmente. */
  exceptions?: string[];
}

/** Una aparición concreta de una actividad en un día. */
export interface Occurrence {
  event: PlannerEvent;
  date: string;
  /** Identificador único `eventId@YYYY-MM-DD`, usado para el resaltado. */
  key: string;
  highlighted: boolean;
}

/** Objetivo del mes. Con `target` se vuelve un contador automático. */
export interface MonthGoal {
  id: string;
  /** Mes al que pertenece, formato YYYY-MM. */
  month: string;
  title: string;
  /** Meta numérica (p. ej. 25 clases). Sin ella, el objetivo es una casilla. */
  target?: number;
  /** Cuenta solo actividades resaltadas de esta categoría… */
  categoryId?: string;
  /** …cuyo título contenga este texto (sin distinguir mayúsculas). */
  match?: string;
  done: boolean;
  /** Detalle opcional: se ve al pasar el cursor por el nombre y se edita con un clic. */
  detail?: string;
}

export interface PlannerData {
  version: 1;
  /**
   * true: son los datos de ejemplo (se muestra el aviso).
   * false: el usuario ya decidió (conservarlos o empezar en blanco).
   */
  demo?: boolean;
  categories: Category[];
  events: PlannerEvent[];
  /** Claves de ocurrencias resaltadas con el marcador. */
  highlights: Record<string, true>;
  goals: MonthGoal[];
  /** Imagen de fondo por día ('YYYY-MM-DD' → data URL comprimida). */
  dayImages?: Record<string, string>;
  /** Días especiales creados por el usuario. */
  specialDays?: SpecialDay[];
  /** Sprints de trabajo (opcional: solo si el usuario decide manejarlos). */
  sprints?: SprintData;
  /** Hábitos con racha (gimnasio, leer, inglés…). */
  habits?: Habit[];
}

/** Un hábito que se marca día a día; su racha son los días seguidos cumplidos. */
export interface Habit {
  id: string;
  name: string;
  emoji: string;
  /** Días de la semana en que toca (0 = domingo). Los demás no rompen la racha. */
  weekdays: number[];
  /** Hora del recordatorio para no perder la racha ('17:00'); sin ella, no avisa. */
  reminder?: string;
  /** Desde cuándo se lleva (YYYY-MM-DD). */
  start: string;
  /** Días cumplidos (YYYY-MM-DD). */
  done: string[];
}

/**
 * Sprints de duración fija. Basta un sprint conocido (número y día de inicio) para calcular
 * todos los demás: el siguiente empieza justo cuando termina el anterior.
 */
export interface SprintSettings {
  /** Se dibujan en el calendario (se pueden ocultar sin perder nada). */
  enabled: boolean;
  /** Días que dura cada sprint (14 = dos semanas). */
  length: number;
  /** Un sprint de referencia: su número… */
  anchorNumber: number;
  /** …y el día en que empezó (YYYY-MM-DD). */
  anchorStart: string;
}

/** Lo que el usuario anota de un sprint en particular. */
export interface SprintInfo {
  number: number;
  notes?: string;
  /** Color elegido para este sprint (si no, se usa el de la paleta). */
  color?: string;
}

export type SprintMarkKind = 'milestone' | 'vacation' | 'quarter' | 'release' | 'other';

/** Hito, vacaciones, cierre de Q… con su fecha (o rango de fechas). */
export interface SprintMark {
  id: string;
  kind: SprintMarkKind;
  text: string;
  date: string;
  /** Último día, para periodos como unas vacaciones. */
  end?: string;
}

export interface SprintData {
  settings: SprintSettings;
  info: SprintInfo[];
  marks: SprintMark[];
}

/** Día conmemorativo propio (p. ej. un aniversario), con su emoji. */
export interface SpecialDay {
  id: string;
  date: string;
  emoji: string;
  name: string;
  /** Se repite cada año en la misma fecha. */
  yearly: boolean;
}
