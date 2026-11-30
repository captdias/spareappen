import { AppState } from '../types';
import { createDefaultState } from '../data/defaultData';

const STORAGE_KEY = 'mobilmalet_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !parsed.goal || !Array.isArray(parsed.jobs) || !Array.isArray(parsed.history)) {
      return createDefaultState();
    }
    return {
      parentPin: typeof parsed.parentPin === 'string' && parsed.parentPin.length === 4 ? parsed.parentPin : '1234',
      goal: {
        phoneModel: parsed.goal.phoneModel || 'Nesten ny iPhone 13 / 14',
        targetNok: Number(parsed.goal.targetNok) > 0 ? Number(parsed.goal.targetNok) : 5000,
        earnedSelfNok: Number(parsed.goal.earnedSelfNok) >= 0 ? Number(parsed.goal.earnedSelfNok) : 0,
      },
      jobs: parsed.jobs,
      history: parsed.history,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : createDefaultState().notifications,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function resetAppState(): AppState {
  const fresh = createDefaultState();
  saveAppState(fresh);
  return fresh;
}

export function formatNok(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toLocaleString('nb-NO')} kr`;
}

export function formatDateNb(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    return new Intl.DateTimeFormat('nb-NO', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatRelativeTimeNb(isoDate: string): string {
  try {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Nå nettopp';
    if (diffMin < 60) return `${diffMin} min siden`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours} t siden`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'I går';
    return formatDateNb(isoDate);
  } catch {
    return isoDate;
  }
}

export function formatScheduledTimeNb(isoDate: string): string {
  try {
    const target = new Date(isoDate);
    const now = new Date();
    const sameDay =
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() === now.getDate();

    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const isTomorrow =
      target.getFullYear() === tomorrow.getFullYear() &&
      target.getMonth() === tomorrow.getMonth() &&
      target.getDate() === tomorrow.getDate();

    const timeStr = new Intl.DateTimeFormat('nb-NO', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(target);

    if (sameDay) return `I dag kl. ${timeStr}`;
    if (isTomorrow) return `I morgen kl. ${timeStr}`;

    const dayStr = new Intl.DateTimeFormat('nb-NO', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(target);
    return `${dayStr} kl. ${timeStr}`;
  } catch {
    return isoDate;
  }
}

export function toLocalDateTimeInputValue(isoDate: string): string {
  const date = new Date(isoDate);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function createPresetScheduleIso(preset: 'today' | 'tomorrow' | 'weekend' | 'now'): string {
  const now = new Date();
  if (preset === 'now') {
    return new Date(now.getTime() + 60 * 1000).toISOString();
  }
  const target = new Date(now);
  if (preset === 'today') {
    target.setHours(17, 0, 0, 0);
    if (target.getTime() <= now.getTime()) {
      target.setTime(now.getTime() + 60 * 60 * 1000);
      target.setMinutes(0, 0, 0);
    }
    return target.toISOString();
  }
  if (preset === 'tomorrow') {
    target.setDate(now.getDate() + 1);
    target.setHours(16, 0, 0, 0);
    return target.toISOString();
  }
  // weekend (Saturday at 13:00)
  const day = now.getDay(); // 0=Sun, 6=Sat
  const daysUntilSat = (6 - day + 7) % 7 || 7;
  target.setDate(now.getDate() + daysUntilSat);
  target.setHours(13, 0, 0, 0);
  return target.toISOString();
}

export function downloadCalendarReminderIcs(
  title: string,
  scheduledIso: string,
  checklistLabels: string[]
): void {
  const start = new Date(scheduledIso);
  const end = new Date(start.getTime() + 45 * 60 * 1000);

  const fmtUtc = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const escapeText = (txt: string) =>
    txt.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const description =
    checklistLabels.length > 0
      ? `Sjekkliste i MobilMålet:\\n- ${checklistLabels.join('\\n- ')}`
      : 'Åpne MobilMålet for å starte oppgaven og krysse av sjekklisten.';

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MobilMalet//NO',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:mobilmalet-${Date.now()}@mobilmalet.app`,
    `DTSTAMP:${fmtUtc(new Date())}`,
    `DTSTART:${fmtUtc(start)}`,
    `DTEND:${fmtUtc(end)}`,
    `SUMMARY:${escapeText(`MobilMålet: ${title}`)}`,
    `DESCRIPTION:${escapeText(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT5M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(`Tid for oppgave: ${title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'mobilmalet-paminnelse.ics';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
