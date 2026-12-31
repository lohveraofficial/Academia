import type {
  AcademiaState,
  FocusRollSession,
  StreakState,
  SubjectSubFilters,
  ThemeSubjectKey,
} from '../types/academia';

const STORAGE_KEY_V2 = 'academia_m100_v2';
const LEGACY_KEY_V1 = 'academia_m100_v1';

const VALID_THEME_KEYS: ThemeSubjectKey[] = [
  'all',
  'science',
  'sst',
  'math',
  'english',
  'hindi',
  'it',
];

export function normalizeFocusRolls(
  rawRolls: Partial<Record<ThemeSubjectKey, FocusRollSession>> | undefined
): Partial<Record<ThemeSubjectKey, FocusRollSession>> {
  if (!rawRolls || typeof rawRolls !== 'object') return {};
  const cleaned: Partial<Record<ThemeSubjectKey, FocusRollSession>> = {};
  for (const key of VALID_THEME_KEYS) {
    const entry = rawRolls[key];
    if (!entry || typeof entry !== 'object') continue;
    const uniqueIds: string[] = [];
    if (Array.isArray(entry.rolledIds)) {
      for (const id of entry.rolledIds) {
        if (typeof id === 'string' && id && !uniqueIds.includes(id) && uniqueIds.length < 3) {
          uniqueIds.push(id);
        }
      }
    }
    const selectedId =
      typeof entry.selectedId === 'string' && entry.selectedId
        ? entry.selectedId
        : uniqueIds[uniqueIds.length - 1] ?? null;
    if (uniqueIds.length > 0 || selectedId) {
      cleaned[key] = { rolledIds: uniqueIds, selectedId };
    }
  }
  return cleaned;
}

export interface AcademiaRepository {
  load: (fallbackFactory: () => AcademiaState) => AcademiaState;
  save: (state: AcademiaState) => void;
  clear: () => void;
}

export function getLocalDateStr(offsetDays = 0): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseDateUTC(str: string): number {
  const [y, m, d] = str.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffCalendarDays(a: string, b: string): number {
  return Math.round((parseDateUTC(b) - parseDateUTC(a)) / 86400000);
}

export function createDefaultSubFilters(): SubjectSubFilters {
  return {
    science: { Physics: true, Chemistry: true, Biology: true },
    sst: { History: true, Geography: true, Civics: true, Economics: true },
    english: { Literature: true, Writing: true, Grammar: true },
    hindi: { Literature: true, Writing: true, Grammar: true },
    it: { includeEmployability: false },
  };
}

export function createDefaultStreak(seededYesterday = true): StreakState {
  if (!seededYesterday) {
    return {
      current: 0,
      best: 0,
      totalDays: 0,
      lastCompletedDate: null,
      completedDates: [],
    };
  }
  const yesterday = getLocalDateStr(-1);
  return {
    current: 1,
    best: 1,
    totalDays: 1,
    lastCompletedDate: yesterday,
    completedDates: [yesterday],
  };
}

export function reconcileStreakWithToday(streak: StreakState): StreakState {
  if (!streak.lastCompletedDate) return streak;
  const today = getLocalDateStr(0);
  const gap = diffCalendarDays(streak.lastCompletedDate, today);
  if (gap > 1 && streak.current > 0) {
    return {
      ...streak,
      current: 0,
    };
  }
  return streak;
}

export function isStreakLitToday(streak: StreakState): boolean {
  if (!streak.lastCompletedDate) return false;
  return diffCalendarDays(streak.lastCompletedDate, getLocalDateStr(0)) <= 0;
}

function normalizeState(
  raw: Partial<AcademiaState>,
  fallback: AcademiaState
): AcademiaState {
  const defaultFilters = createDefaultSubFilters();
  const mergedFilters: SubjectSubFilters = {
    science: { ...defaultFilters.science, ...(raw.preferences?.subFilters?.science ?? {}) },
    sst: { ...defaultFilters.sst, ...(raw.preferences?.subFilters?.sst ?? {}) },
    english: { ...defaultFilters.english, ...(raw.preferences?.subFilters?.english ?? {}) },
    hindi: { ...defaultFilters.hindi, ...(raw.preferences?.subFilters?.hindi ?? {}) },
    it: { ...defaultFilters.it, ...(raw.preferences?.subFilters?.it ?? {}) },
  };

  const rawStreak = raw.streak;
  const streak: StreakState = rawStreak && typeof rawStreak.current === 'number'
    ? reconcileStreakWithToday({
        current: Math.max(0, rawStreak.current),
        best: Math.max(rawStreak.current, rawStreak.best ?? 0),
        totalDays: Math.max(rawStreak.current, rawStreak.totalDays ?? 0),
        lastCompletedDate: typeof rawStreak.lastCompletedDate === 'string' ? rawStreak.lastCompletedDate : null,
        completedDates: Array.isArray(rawStreak.completedDates) ? rawStreak.completedDates : [],
      })
    : fallback.streak;

  const focusSubject: ThemeSubjectKey =
    raw.focusSubject && VALID_THEME_KEYS.includes(raw.focusSubject)
      ? raw.focusSubject
      : fallback.focusSubject;

  return {
    version: 2,
    progress: raw.progress && typeof raw.progress === 'object' ? raw.progress : fallback.progress,
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes : fallback.mistakes,
    logs: Array.isArray(raw.logs) ? raw.logs : fallback.logs,
    streak,
    preferences: {
      soundOn: typeof raw.preferences?.soundOn === 'boolean' ? raw.preferences.soundOn : true,
      subFilters: mergedFilters,
    },
    simulateSevenDays: Boolean(raw.simulateSevenDays),
    focusSubject,
    focusRolls: normalizeFocusRolls(raw.focusRolls),
  };
}

/**
 * LocalStorage-backed repository with clean interface so a cloud/Firestore sync adapter
 * can be swapped in without touching UI components.
 */
export const localAcademiaRepository: AcademiaRepository = {
  load(fallbackFactory: () => AcademiaState): AcademiaState {
    if (typeof window === 'undefined') return fallbackFactory();
    const fallback = fallbackFactory();
    try {
      const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<AcademiaState>;
        return normalizeState(parsed, fallback);
      }
      // Graceful migration from v1
      const rawV1 = window.localStorage.getItem(LEGACY_KEY_V1);
      if (rawV1) {
        const parsedV1 = JSON.parse(rawV1) as Partial<AcademiaState>;
        return normalizeState(parsedV1, fallback);
      }
      return fallback;
    } catch {
      return fallback;
    }
  },

  save(state: AcademiaState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  },

  clear(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(STORAGE_KEY_V2);
    } catch {
      // Ignore
    }
  },
};
