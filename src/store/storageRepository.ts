import type {
  AcademiaState,
  FocusRollSession,
  StreakState,
  SubjectSubFilters,
  ThemeSubjectKey,
} from '../types/academia';

const STORAGE_KEY_V2 = 'academia_m100_v2';
const LEGACY_KEY_V1 = 'academia_m100_v1';
const SEED_CLEANUP_FLAG_KEY = 'academia_m100_seed_cleanup_v1';

const SEED_MISTAKE_IDS = new Set([
  'mk-seed-01',
  'mk-seed-02',
  'mk-seed-03',
  'mk-seed-04',
  'mk-seed-05',
  'mk-seed-06',
  'mk-seed-07',
  'mk-seed-08',
]);

const SEED_LOG_IDS = new Set([
  'log-seed-01',
  'log-seed-02',
  'log-seed-03',
  'log-seed-04',
  'log-seed-05',
]);

interface SeedProgressFingerprint {
  status: 'mastered' | 'weak';
  bestScore: number;
  lastScore: number;
  attempts: number;
  lastKnowledgePercent: number;
  lastPresentationPercent: number;
  lastExaminerNote: string;
  writtenAnswersCount?: number;
}

// Exact verbatim fingerprints of the removed legacy buildSeedState() entries.
// A stored progress entry is removed during the one-time migration ONLY if every field matches exactly,
// ensuring any topic a real user drilled or edited is left completely untouched.
const SEED_PROGRESS_FINGERPRINTS: Record<string, SeedProgressFingerprint> = {
  'sci-ch1-01': { status: 'mastered', bestScore: 95, lastScore: 95, attempts: 1, lastKnowledgePercent: 95, lastPresentationPercent: 94, lastExaminerNote: 'Clean state symbols and balanced stoichiometry.' },
  'sci-ch1-03': { status: 'mastered', bestScore: 88, lastScore: 88, attempts: 1, lastKnowledgePercent: 90, lastPresentationPercent: 85, lastExaminerNote: 'Remember to mention "brown fumes of NO2" for Pb(NO3)2 heating.' },
  'sci-ch2-06': { status: 'mastered', bestScore: 92, lastScore: 92, attempts: 1, lastKnowledgePercent: 95, lastPresentationPercent: 89, lastExaminerNote: 'Exact anode/cathode products nailed.' },
  'sci-ch4-06': { status: 'mastered', bestScore: 92, lastScore: 92, attempts: 1, lastKnowledgePercent: 96, lastPresentationPercent: 88, lastExaminerNote: 'Always write conc. H2SO4 and 443 K above the dehydration arrow.' },
  'sci-ch5-05': { status: 'mastered', bestScore: 86, lastScore: 86, attempts: 1, lastKnowledgePercent: 88, lastPresentationPercent: 84, lastExaminerNote: 'Clear separation of pulmonary and systemic circulation.' },
  'sci-ch9-04': { status: 'weak', bestScore: 64, lastScore: 64, attempts: 2, lastKnowledgePercent: 70, lastPresentationPercent: 58, lastExaminerNote: 'Re-practice refractive index ratio direction (n21 = v1/v2) and arrow heads on ray diagrams.' },
  'sci-ch11-03': { status: 'weak', bestScore: 72, lastScore: 72, attempts: 2, lastKnowledgePercent: 76, lastPresentationPercent: 68, lastExaminerNote: 'Do not forget volume stays constant when a wire is stretched to 2L (A becomes A/2, R becomes 4R).' },
  'sci-ch13-03': { status: 'mastered', bestScore: 84, lastScore: 84, attempts: 1, lastKnowledgePercent: 90, lastPresentationPercent: 78, lastExaminerNote: 'State "unidirectional flow" and "10% law" explicitly.' },
  'sst-his-ch2-03': { status: 'mastered', bestScore: 90, lastScore: 90, attempts: 1, lastKnowledgePercent: 92, lastPresentationPercent: 88, lastExaminerNote: 'Crisp timeline of Lahore 1929 -> 11 demands -> Dandi March.' },
  'sst-geo-ch1-03': { status: 'weak', bestScore: 70, lastScore: 70, attempts: 2, lastKnowledgePercent: 74, lastPresentationPercent: 66, lastExaminerNote: 'Distinguish Khadar (new, fine, fertile) vs Bangar (old, kankar nodules) cleanly.' },
  'sst-civ-ch1-02': { status: 'mastered', bestScore: 94, lastScore: 94, attempts: 1, lastKnowledgePercent: 96, lastPresentationPercent: 92, lastExaminerNote: 'All 4 elements of the Belgian model cited accurately.' },
  'sst-eco-ch3-03': { status: 'mastered', bestScore: 88, lastScore: 88, attempts: 1, lastKnowledgePercent: 90, lastPresentationPercent: 86, lastExaminerNote: 'Strong SHG explanation; mention collateral-free loans explicitly.' },
  'math-ch01': { status: 'mastered', bestScore: 94, lastScore: 94, attempts: 1, lastKnowledgePercent: 96, lastPresentationPercent: 92, lastExaminerNote: 'State "p and q are co-prime integers, q != 0" in irrationality proofs.' },
  'math-ch02': { status: 'mastered', bestScore: 90, lastScore: 90, attempts: 1, lastKnowledgePercent: 92, lastPresentationPercent: 88, lastExaminerNote: 'Sharp symmetric root algebra.' },
  'math-ch04': { status: 'mastered', bestScore: 88, lastScore: 88, attempts: 2, lastKnowledgePercent: 92, lastPresentationPercent: 84, lastExaminerNote: 'Always write discriminant formula D = b² - 4ac before substitution.' },
  'math-ch06': { status: 'weak', bestScore: 68, lastScore: 68, attempts: 2, lastKnowledgePercent: 72, lastPresentationPercent: 64, lastExaminerNote: 'Missing "Given / To Prove / Construction" block cost 1.5 step marks in BPT proof.' },
  'math-ch08': { status: 'weak', bestScore: 74, lastScore: 74, attempts: 2, lastKnowledgePercent: 76, lastPresentationPercent: 72, lastExaminerNote: 'Practice dividing numerator & denominator by cosθ in sec/tan identity proofs.' },
  'eng-lit-01': { status: 'mastered', bestScore: 90, lastScore: 90, attempts: 1, lastKnowledgePercent: 92, lastPresentationPercent: 88, writtenAnswersCount: 4, lastExaminerNote: 'Crisp value points on Nicola & Jacopo’s quiet dignity.' },
  'eng-lit-09': { status: 'mastered', bestScore: 86, lastScore: 86, attempts: 1, lastKnowledgePercent: 88, lastPresentationPercent: 84, writtenAnswersCount: 3, lastExaminerNote: 'Good contrast between arrogance and the irony of decay.' },
  'eng-grm-04': { status: 'weak', bestScore: 70, lastScore: 70, attempts: 2, lastKnowledgePercent: 72, lastPresentationPercent: 68, lastExaminerNote: 'Do not backshift universal truths or forget to drop "that" before WH-words in reported questions.' },
  'hin-lit-08': { status: 'mastered', bestScore: 88, lastScore: 88, attempts: 1, lastKnowledgePercent: 90, lastPresentationPercent: 86, writtenAnswersCount: 3, lastExaminerNote: 'सटीक शब्द-चयन और छोटे स्पष्ट वाक्य।' },
  'hin-grm-03': { status: 'weak', bestScore: 72, lastScore: 72, attempts: 2, lastKnowledgePercent: 74, lastPresentationPercent: 70, lastExaminerNote: 'कर्मधारय और बहुव्रीहि का अंतर विग्रह के आधार पर स्पष्ट लिखें।' },
  'it-tech-01': { status: 'mastered', bestScore: 96, lastScore: 96, attempts: 1, lastKnowledgePercent: 98, lastPresentationPercent: 94, lastExaminerNote: 'All 6 LibreOffice Writer style categories accurate.' },
  'it-tech-02': { status: 'mastered', bestScore: 92, lastScore: 92, attempts: 1, lastKnowledgePercent: 94, lastPresentationPercent: 90, lastExaminerNote: 'Goal Seek vs Solver distinction crystal clear.' },
  'it-emp-01': { status: 'mastered', bestScore: 94, lastScore: 94, attempts: 1, lastKnowledgePercent: 95, lastPresentationPercent: 93, lastExaminerNote: '7 Cs recalled in exact board order.' },
};

function matchesExactSeedProgress(itemId: string, entry: unknown): boolean {
  const fp = SEED_PROGRESS_FINGERPRINTS[itemId];
  if (!fp || !entry || typeof entry !== 'object') return false;
  const p = entry as Record<string, unknown>;
  return (
    p.itemId === itemId &&
    p.status === fp.status &&
    p.bestScore === fp.bestScore &&
    p.lastScore === fp.lastScore &&
    p.attempts === fp.attempts &&
    p.lastKnowledgePercent === fp.lastKnowledgePercent &&
    p.lastPresentationPercent === fp.lastPresentationPercent &&
    p.lastExaminerNote === fp.lastExaminerNote &&
    (fp.writtenAnswersCount === undefined
      ? p.writtenAnswersCount === undefined
      : p.writtenAnswersCount === fp.writtenAnswersCount)
  );
}

function stripLegacySeedRecords(state: AcademiaState): AcademiaState {
  let removedSeedItems = false;

  const filteredMistakes = state.mistakes.filter((m) => {
    if (m && typeof m.id === 'string' && SEED_MISTAKE_IDS.has(m.id)) {
      removedSeedItems = true;
      return false;
    }
    return true;
  });

  const filteredLogs = state.logs.filter((l) => {
    if (l && typeof l.id === 'string' && SEED_LOG_IDS.has(l.id)) {
      removedSeedItems = true;
      return false;
    }
    return true;
  });

  const filteredProgress: AcademiaState['progress'] = {};
  for (const [id, entry] of Object.entries(state.progress)) {
    if (matchesExactSeedProgress(id, entry)) {
      removedSeedItems = true;
      continue;
    }
    filteredProgress[id] = entry;
  }

  const hasAnyRealActivity =
    Object.keys(filteredProgress).length > 0 ||
    filteredMistakes.length > 0 ||
    filteredLogs.length > 0;

  // Reset the 1-day seeded streak ONLY when exact seed entries were removed
  // and zero real user-created progress, mistakes, or logs remain.
  const isUntouchedSeededStreak =
    removedSeedItems &&
    !hasAnyRealActivity &&
    state.streak.current === 1 &&
    state.streak.best === 1 &&
    state.streak.totalDays === 1 &&
    state.streak.completedDates.length === 1;

  return {
    ...state,
    progress: filteredProgress,
    mistakes: filteredMistakes,
    logs: filteredLogs,
    streak: isUntouchedSeededStreak ? createDefaultStreak() : state.streak,
  };
}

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

export function createDefaultStreak(): StreakState {
  return {
    current: 0,
    best: 0,
    totalDays: 0,
    lastCompletedDate: null,
    completedDates: [],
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
      const rawV1 = !rawV2 ? window.localStorage.getItem(LEGACY_KEY_V1) : null;
      const rawJson = rawV2 ?? rawV1;
      if (!rawJson) {
        return fallback;
      }

      const parsed = JSON.parse(rawJson) as Partial<AcademiaState>;
      const normalized = normalizeState(parsed, fallback);

      // Run one-time safe cleanup to remove only exact hardcoded seed items from earlier versions
      if (!window.localStorage.getItem(SEED_CLEANUP_FLAG_KEY)) {
        const cleaned = stripLegacySeedRecords(normalized);
        try {
          window.localStorage.setItem(SEED_CLEANUP_FLAG_KEY, '1');
        } catch {
          // Ignore quota errors on flag write
        }
        return cleaned;
      }

      return normalized;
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
