import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { todayKey } from './dates';
import { isDone, isScheduled, streakOf } from './habits';
import { tx } from './i18n';
import { Habit } from './models';
import { PlannerStore } from './planner-store';

const STATE_KEY = 'paper-planner:habit-reminders';
const CHECK_EVERY_MS = 30_000;

export interface HabitReminder {
  habit: Habit;
  streak: number;
}

interface HabitReminderState {
  /** `habitId@fecha` que el usuario dejó para hoy ("Hoy no"). */
  dismissed: Record<string, true>;
  /** `habitId@fecha` pospuestos hasta un instante (ms). */
  snoozed: Record<string, number>;
  /** `habitId@fecha` que ya mostraron la notificación del sistema (para no repetirla). */
  notified: Record<string, true>;
}

/**
 * Recordatorio de hábitos: a la hora elegida, si hoy toca y todavía no está marcado,
 * avisa dentro de la app y con una notificación del sistema (si el usuario la permitió).
 *
 * Limitación: funciona mientras la app esté abierta o en segundo plano. Con la app cerrada
 * del todo, el navegador no deja ejecutar nada; para eso haría falta un servidor de
 * notificaciones push (Firebase Cloud Messaging + una función programada).
 */
@Injectable({ providedIn: 'root' })
export class HabitReminderService {
  private readonly store = inject(PlannerStore);
  private readonly now = signal(Date.now());
  private readonly state = signal<HabitReminderState>(readState());

  readonly due = computed<HabitReminder[]>(() => {
    const now = new Date(this.now());
    const today = todayKey();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const { dismissed, snoozed } = this.state();
    return this.store
      .habits()
      .filter((h) => h.reminder && isScheduled(h, today) && !isDone(h, today))
      .filter((h) => {
        const [hh, mm] = h.reminder!.split(':').map(Number);
        const key = `${h.id}@${today}`;
        return minutes >= hh * 60 + mm && !dismissed[key] && !(snoozed[key] > now.getTime());
      })
      .map((habit) => ({ habit, streak: streakOf(habit, today).current }));
  });

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), CHECK_EVERY_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    effect(() => saveState(this.state()));
    // Notificación del sistema, una sola vez por hábito y día.
    effect(() => {
      const today = todayKey();
      for (const r of this.due()) {
        const key = `${r.habit.id}@${today}`;
        if (this.state().notified[key]) continue;
        this.state.update((s) => ({ ...s, notified: { ...s.notified, [key]: true } }));
        void notify(r);
      }
    });
  }

  /** Ya lo hice: lo marca como cumplido hoy. */
  markDone(habit: Habit): void {
    this.store.toggleHabit(habit.id, todayKey());
  }

  snooze(habit: Habit, minutes: number): void {
    const key = `${habit.id}@${todayKey()}`;
    this.state.update((s) => ({ ...s, snoozed: { ...s.snoozed, [key]: Date.now() + minutes * 60_000 } }));
  }

  /** Hoy no: no vuelve a avisar hoy. */
  dismiss(habit: Habit): void {
    const key = `${habit.id}@${todayKey()}`;
    this.state.update((s) => ({ ...s, dismissed: { ...s.dismissed, [key]: true } }));
  }
}

/** Texto del aviso: "No pierdas tu racha de 12 días" / "Hoy toca: Gimnasio". */
export function habitReminderText(r: HabitReminder): { title: string; body: string } {
  const { habit, streak } = r;
  return streak > 0
    ? {
        title: tx(`🔥 No pierdas tu racha de ${streak} ${streak === 1 ? 'día' : 'días'}`, `🔥 Don't lose your ${streak}-day streak`),
        body: tx(`${habit.emoji} ${habit.name}: todavía no lo marcas hoy.`, `${habit.emoji} ${habit.name}: not checked off today yet.`),
      }
    : {
        title: tx(`${habit.emoji} Hoy toca: ${habit.name}`, `${habit.emoji} Today: ${habit.name}`),
        body: tx('Empieza tu racha hoy.', 'Start your streak today.'),
      };
}

/** Pide permiso para las notificaciones del sistema. Devuelve si quedaron permitidas. */
export async function askNotificationPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

export function notificationStatus(): 'granted' | 'denied' | 'default' | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

async function notify(r: HabitReminder): Promise<void> {
  if (notificationStatus() !== 'granted') return;
  const { title, body } = habitReminderText(r);
  const options: NotificationOptions = { body, tag: `habit-${r.habit.id}`, icon: 'icons/icon-192x192.png' };
  try {
    // En la app instalada, a través del service worker (así funciona también en Android).
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options);
  } catch (e) {
    console.warn('No se pudo mostrar la notificación', e);
  }
}

function readState(): HabitReminderState {
  const empty: HabitReminderState = { dismissed: {}, snoozed: {}, notified: {} };
  try {
    const raw = localStorage.getItem(STATE_KEY);
    const state: HabitReminderState = raw ? { ...empty, ...JSON.parse(raw) } : empty;
    // Solo interesa hoy: lo de días anteriores se descarta.
    const today = todayKey();
    const keep = <T>(rec: Record<string, T>) =>
      Object.fromEntries(Object.entries(rec).filter(([key]) => key.endsWith(today))) as Record<string, T>;
    return { dismissed: keep(state.dismissed), snoozed: keep(state.snoozed), notified: keep(state.notified) };
  } catch {
    return empty;
  }
}

function saveState(state: HabitReminderState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Sin almacenamiento, los avisos vistos vuelven a salir al recargar.
  }
}
