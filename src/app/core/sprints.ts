import { fromKey, toKey } from './dates';
import { tx } from './i18n';
import { SprintData, SprintMark, SprintMarkKind, SprintSettings } from './models';

/**
 * Colores de los sprints: se turnan por número, así dos sprints seguidos nunca
 * comparten color. Son fuertes para que el contorno se vea sobre cualquier tema.
 */
export const SPRINT_COLORS = ['#1e88e5', '#e53935', '#43a047', '#fb8c00', '#8e24aa', '#00897b', '#d81b60', '#6d4c41'];

/** Tipos de marca, con su dibujo. */
export const SPRINT_MARK_KINDS: { kind: SprintMarkKind; emoji: string; es: string; en: string }[] = [
  { kind: 'milestone', emoji: '🚩', es: 'Hito', en: 'Milestone' },
  { kind: 'vacation', emoji: '🏖️', es: 'Vacaciones', en: 'Vacation' },
  { kind: 'quarter', emoji: '📊', es: 'Cierre de Q', en: 'Quarter close' },
  { kind: 'release', emoji: '🚀', es: 'Salida a producción', en: 'Release' },
  { kind: 'other', emoji: '📌', es: 'Otro', en: 'Other' },
];

export const markEmoji = (kind: SprintMarkKind) => SPRINT_MARK_KINDS.find((k) => k.kind === kind)?.emoji ?? '📌';
export const markKindName = (kind: SprintMarkKind) => {
  const k = SPRINT_MARK_KINDS.find((x) => x.kind === kind);
  return k ? tx(k.es, k.en) : '';
};

/** Días entre dos fechas (b − a), sin que el horario de verano mueva la cuenta. */
function diffDays(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

function addDays(key: string, days: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return toKey(d);
}

/** Un sprint concreto. */
export interface Sprint {
  number: number;
  start: string;
  end: string;
  color: string;
}

/** Número del sprint en que cae un día (null antes del sprint 1). */
export function sprintNumberOn(s: SprintSettings, date: string): number | null {
  const n = s.anchorNumber + Math.floor(diffDays(s.anchorStart, date) / s.length);
  return n >= 1 ? n : null;
}

/** El sprint número `n` con sus fechas y color. */
export function sprintByNumber(data: SprintData, n: number): Sprint {
  const s = data.settings;
  const start = addDays(s.anchorStart, (n - s.anchorNumber) * s.length);
  const color = data.info.find((i) => i.number === n)?.color ?? SPRINT_COLORS[n % SPRINT_COLORS.length];
  return { number: n, start, end: addDays(start, s.length - 1), color };
}

/** El sprint de un día, o null. */
export function sprintOn(data: SprintData, date: string): Sprint | null {
  const n = sprintNumberOn(data.settings, date);
  return n === null ? null : sprintByNumber(data, n);
}

/** Qué día del sprint es (1 = el primero). */
export const dayOfSprint = (sprint: Sprint, date: string) => diffDays(sprint.start, date) + 1;

/** Último día de un sprint que empieza en `start` y dura `length` días. */
export const sprintEnd = (start: string, length: number) => addDays(start, length - 1);

/** Marcas (hitos, vacaciones…) que aplican a ese día. */
export function marksOn(data: SprintData, date: string): SprintMark[] {
  return data.marks.filter((m) => (m.end ? m.date <= date && date <= m.end : m.date === date));
}

/** Marcas que tocan algún día del sprint. */
export function marksInSprint(data: SprintData, sprint: Sprint): SprintMark[] {
  return data.marks
    .filter((m) => m.date <= sprint.end && (m.end ?? m.date) >= sprint.start)
    .sort((a, b) => a.date.localeCompare(b.date));
}
