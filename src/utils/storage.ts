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

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
