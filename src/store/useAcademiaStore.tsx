import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getItemMetaById } from '../data/syllabus';
import { getTopicsBySubjectTheme } from '../data/rollablePool';
import {
  createDefaultStreak,
  createDefaultSubFilters,
  getLocalDateStr,
  isStreakLitToday,
  localAcademiaRepository,
  normalizeFocusRolls,
  reconcileStreakWithToday,
} from './storageRepository';
import type {
  AcademiaResultV1,
  AcademiaState,
  DisplayStatus,
  FocusRollSession,
  ItemProgress,
  MistakeVaultEntry,
  ResultLogEntry,
  StreakIgnitionEvent,
  SubjectSubFilters,
  ThemeSubjectKey,
} from '../types/academia';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function buildEmptyState(): AcademiaState {
  return {
    version: 2,
    progress: {},
    mistakes: [],
    logs: [],
    streak: createDefaultStreak(),
    preferences: {
      soundOn: true,
      subFilters: createDefaultSubFilters(),
    },
    simulateSevenDays: false,
    focusSubject: 'science',
    focusRolls: {},
  };
}

export interface SubjectReadinessMetrics {
  total: number;
  revised: number; // strong mastered (not due)
  weak: number;
  due: number; // 7+ day recheck due
  attention: number; // weak + due
  unrevised: number;
  left: number; // total - revised
  readiness: number; // 0..100
  tier: {
    cls: 'is-ready' | 'is-track' | 'is-focus';
    label: 'Exam Ready' | 'On Track' | 'Needs Focus';
    short: 'Ready' | 'Track' | 'Focus';
  };
}

export interface PillarAverages {
  knowledgeAvg: number | null;
  presentationAvg: number | null;
  sampleCount: number;
}

interface AcademiaContextValue {
  state: AcademiaState;
  getProgress: (itemId: string) => ItemProgress | undefined;
  getDisplayStatus: (itemId: string) => DisplayStatus;
  isReCheckDue: (itemId: string) => boolean;
  computeSubjectMetrics: (themeKey: ThemeSubjectKey) => SubjectReadinessMetrics;
  computePillarAverages: (themeKey: ThemeSubjectKey) => PillarAverages;
  ingestResult: (result: AcademiaResultV1) => {
    itemLabel: string;
    newMistakesCount: number;
    streakIgnition: StreakIgnitionEvent | null;
  };
  toggleMistakeFixed: (mistakeId: string) => void;
  setMistakeFixed: (mistakeId: string, fixed: boolean) => void;
  toggleSound: () => void;
  updateSubFilters: (updater: (prev: SubjectSubFilters) => SubjectSubFilters) => void;
  toggleSimulateSevenDays: () => void;
  adjustLitWrittenCount: (itemId: string, delta: number) => void;
  setFocusSubject: (next: ThemeSubjectKey) => void;
  getFocusRollSession: (themeKey: ThemeSubjectKey) => FocusRollSession;
  recordRolledTopic: (themeKey: ThemeSubjectKey, topicId: string) => void;
  selectRolledTopic: (themeKey: ThemeSubjectKey, topicId: string | null) => void;
  resetFocusRolls: (themeKey: ThemeSubjectKey) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; error?: string };
  resetAllProgress: () => void;
  todayStreakLit: boolean;
  recheckQueueIds: string[];
  pendingIgnition: StreakIgnitionEvent | null;
  clearPendingIgnition: () => void;
}

const AcademiaContext = createContext<AcademiaContextValue | null>(null);

export function AcademiaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AcademiaState>(() =>
    localAcademiaRepository.load(buildEmptyState)
  );
  const [pendingIgnition, setPendingIgnition] = useState<StreakIgnitionEvent | null>(null);

  useEffect(() => {
    localAcademiaRepository.save(state);
  }, [state]);

  const getProgress = useCallback(
    (itemId: string): ItemProgress | undefined => state.progress[itemId],
    [state.progress]
  );

  const isReCheckDue = useCallback(
    (itemId: string): boolean => {
      const p = state.progress[itemId];
      if (!p || p.status !== 'mastered') return false;
      if (p.forcedReCheck) return true;
      if (!p.lastTestedAt) return false;
      if (state.simulateSevenDays) return true;
      const elapsed = Date.now() - new Date(p.lastTestedAt).getTime();
      return elapsed >= SEVEN_DAYS_MS;
    },
    [state.progress, state.simulateSevenDays]
  );

  const getDisplayStatus = useCallback(
    (itemId: string): DisplayStatus => {
      const p = state.progress[itemId];
      if (!p) return 'untouched';
      if (p.status === 'mastered' && isReCheckDue(itemId)) return 'recheck';
      return p.status;
    },
    [state.progress, isReCheckDue]
  );

  const recheckQueueIds = useMemo(() => {
    return Object.keys(state.progress)
      .filter((id) => isReCheckDue(id))
      .sort((a, b) => {
        const ta = state.progress[a]?.lastTestedAt ?? '';
        const tb = state.progress[b]?.lastTestedAt ?? '';
        return ta.localeCompare(tb);
      });
  }, [state.progress, isReCheckDue]);

  const computeSubjectMetrics = useCallback(
    (themeKey: ThemeSubjectKey): SubjectReadinessMetrics => {
      const items = getTopicsBySubjectTheme(themeKey);
      const total = items.length;
      let revised = 0;
      let weak = 0;
      let due = 0;

      for (const item of items) {
        const st = getDisplayStatus(item.id);
        if (st === 'mastered') revised += 1;
        else if (st === 'weak') weak += 1;
        else if (st === 'recheck') due += 1;
      }

      const attention = weak + due;
      const unrevised = Math.max(0, total - revised - attention);
      const left = total - revised;
      const readiness = total ? Math.round(((revised + attention * 0.4) / total) * 100) : 0;

      let tier: SubjectReadinessMetrics['tier'] = {
        cls: 'is-focus',
        label: 'Needs Focus',
        short: 'Focus',
      };
      if (readiness >= 75) {
        tier = { cls: 'is-ready', label: 'Exam Ready', short: 'Ready' };
      } else if (readiness >= 50) {
        tier = { cls: 'is-track', label: 'On Track', short: 'Track' };
      }

      return { total, revised, left, weak, due, attention, unrevised, readiness, tier };
    },
    [getDisplayStatus]
  );

  const computePillarAverages = useCallback(
    (themeKey: ThemeSubjectKey): PillarAverages => {
      const items = getTopicsBySubjectTheme(themeKey);
      let kSum = 0;
      let pSum = 0;
      let count = 0;
      for (const item of items) {
        const prog = state.progress[item.id];
        if (
          prog &&
          typeof prog.lastKnowledgePercent === 'number' &&
          typeof prog.lastPresentationPercent === 'number'
        ) {
          kSum += prog.lastKnowledgePercent;
          pSum += prog.lastPresentationPercent;
          count += 1;
        }
      }
      if (count === 0) {
        return { knowledgeAvg: null, presentationAvg: null, sampleCount: 0 };
      }
      return {
        knowledgeAvg: Math.round(kSum / count),
        presentationAvg: Math.round(pSum / count),
        sampleCount: count,
      };
    },
    [state.progress]
  );

  const todayStreakLit = useMemo(() => isStreakLitToday(state.streak), [state.streak]);

  const ingestResult = useCallback(
    (result: AcademiaResultV1) => {
      const meta = getItemMetaById(result.itemId);
      const itemLabel = meta?.label ?? `${result.subject} · ${result.itemId}`;
      const nowIso = new Date().toISOString();
      const todayStr = getLocalDateStr(0);

      // Compute streak ignition deterministically from current state snapshot
      const reconciled = reconcileStreakWithToday(state.streak);
      const alreadyLitToday = isStreakLitToday(reconciled);
      let streakIgnition: StreakIgnitionEvent | null = null;
      if (!alreadyLitToday) {
        streakIgnition = {
          fromDay: reconciled.current,
          toDay: reconciled.current + 1,
          isPreview: false,
        };
      }

      let newMistakesCount = 0;

      setState((prev) => {
        const existing = prev.progress[result.itemId];
        const nextWritten =
          result.mode === 'lit_alignment'
            ? Math.min(5, (existing?.writtenAnswersCount ?? 0) + 1)
            : existing?.writtenAnswersCount;

        const updatedProgress: ItemProgress = {
          itemId: result.itemId,
          status: result.status,
          bestScore: Math.max(existing?.bestScore ?? 0, result.scorePercent),
          lastScore: result.scorePercent,
          attempts: (existing?.attempts ?? 0) + result.attemptCount,
          lastTestedAt: nowIso,
          lastKnowledgePercent: result.pillarScores.knowledgePercent,
          lastPresentationPercent: result.pillarScores.presentationPercent,
          lastExaminerNote: result.examinerNote,
          writtenAnswersCount: nextWritten,
          forcedReCheck: false,
        };

        const incomingMistakes: MistakeVaultEntry[] = [];
        const addMistakes = (
          list: string[],
          category: MistakeVaultEntry['category']
        ) => {
          for (const text of list) {
            const duplicateOpen = prev.mistakes.some(
              (m) =>
                !m.fixed &&
                m.itemId === result.itemId &&
                m.category === category &&
                m.text.toLowerCase() === text.toLowerCase()
            );
            if (!duplicateOpen) {
              incomingMistakes.push({
                id: `mk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                itemId: result.itemId,
                itemLabel,
                subject: result.subject,
                category,
                text,
                loggedAt: nowIso,
                fixed: false,
              });
            }
          }
        };

        addMistakes(result.conceptualGaps, 'conceptual');
        addMistakes(result.missedKeywords, 'keyword');
        addMistakes(result.presentationTraps, 'presentation');
        newMistakesCount = incomingMistakes.length;

        const newLog: ResultLogEntry = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          itemId: result.itemId,
          itemLabel,
          subject: result.subject,
          mode: result.mode,
          scorePercent: result.scorePercent,
          status: result.status,
          pillarScores: result.pillarScores,
          examinerNote: result.examinerNote,
          loggedAt: nowIso,
        };

        // Update daily streak if not yet lit today
        const prevStreak = reconcileStreakWithToday(prev.streak);
        let nextStreak = prevStreak;
        if (!isStreakLitToday(prevStreak)) {
          const nextCount = prevStreak.current + 1;
          const nextDates = prevStreak.completedDates.includes(todayStr)
            ? prevStreak.completedDates
            : [...prevStreak.completedDates, todayStr];
          nextStreak = {
            current: nextCount,
            best: Math.max(prevStreak.best, nextCount),
            totalDays: prevStreak.totalDays + 1,
            lastCompletedDate: todayStr,
            completedDates: nextDates,
          };
        }

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [result.itemId]: updatedProgress,
          },
          mistakes: [...incomingMistakes, ...prev.mistakes],
          logs: [newLog, ...prev.logs].slice(0, 80),
          streak: nextStreak,
        };
      });

      if (streakIgnition) {
        setPendingIgnition(streakIgnition);
      }

      return { itemLabel, newMistakesCount, streakIgnition };
    },
    [state.streak]
  );

  const toggleMistakeFixed = useCallback((mistakeId: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, fixed: !m.fixed } : m
      ),
    }));
  }, []);

  const setMistakeFixed = useCallback((mistakeId: string, fixed: boolean) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, fixed } : m
      ),
    }));
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        soundOn: !prev.preferences.soundOn,
      },
    }));
  }, []);

  const updateSubFilters = useCallback(
    (updater: (prev: SubjectSubFilters) => SubjectSubFilters) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          subFilters: updater(prev.preferences.subFilters),
        },
      }));
    },
    []
  );

  const toggleSimulateSevenDays = useCallback(() => {
    setState((prev) => ({
      ...prev,
      simulateSevenDays: !prev.simulateSevenDays,
    }));
  }, []);

  const adjustLitWrittenCount = useCallback((itemId: string, delta: number) => {
    setState((prev) => {
      const existing = prev.progress[itemId];
      const nextCount = Math.max(0, Math.min(5, (existing?.writtenAnswersCount ?? 0) + delta));
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [itemId]: existing
            ? { ...existing, writtenAnswersCount: nextCount }
            : {
                itemId,
                status: 'untouched',
                bestScore: 0,
                lastScore: 0,
                attempts: 0,
                lastTestedAt: null,
                lastKnowledgePercent: null,
                lastPresentationPercent: null,
                writtenAnswersCount: nextCount,
              },
        },
      };
    });
  }, []);

  const setFocusSubject = useCallback((next: ThemeSubjectKey) => {
    setState((prev) => (prev.focusSubject === next ? prev : { ...prev, focusSubject: next }));
  }, []);

  const getFocusRollSession = useCallback(
    (themeKey: ThemeSubjectKey): FocusRollSession => {
      const existing = state.focusRolls[themeKey];
      if (!existing) return { rolledIds: [], selectedId: null };
      return existing;
    },
    [state.focusRolls]
  );

  const recordRolledTopic = useCallback((themeKey: ThemeSubjectKey, topicId: string) => {
    setState((prev) => {
      const current = prev.focusRolls[themeKey] ?? { rolledIds: [], selectedId: null };
      const nextRolled = current.rolledIds.includes(topicId)
        ? current.rolledIds
        : current.rolledIds.length < 3
          ? [...current.rolledIds, topicId]
          : current.rolledIds;
      return {
        ...prev,
        focusRolls: {
          ...prev.focusRolls,
          [themeKey]: {
            rolledIds: nextRolled,
            selectedId: topicId,
          },
        },
      };
    });
  }, []);

  const selectRolledTopic = useCallback((themeKey: ThemeSubjectKey, topicId: string | null) => {
    setState((prev) => {
      const current = prev.focusRolls[themeKey] ?? { rolledIds: [], selectedId: null };
      return {
        ...prev,
        focusRolls: {
          ...prev.focusRolls,
          [themeKey]: {
            rolledIds: current.rolledIds,
            selectedId: topicId,
          },
        },
      };
    });
  }, []);

  const resetFocusRolls = useCallback((themeKey: ThemeSubjectKey) => {
    setState((prev) => {
      if (!prev.focusRolls[themeKey]) return prev;
      const nextRolls = { ...prev.focusRolls };
      delete nextRolls[themeKey];
      return {
        ...prev,
        focusRolls: nextRolls,
      };
    });
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        app: 'Academy Mission 100%',
        exportedAt: new Date().toISOString(),
        state,
      },
      null,
      2
    );
  }, [state]);

  const importBackupJson = useCallback((raw: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(raw) as { state?: Partial<AcademiaState> } & Partial<AcademiaState>;
      const candidate = parsed.state ?? parsed;
      if (!candidate || typeof candidate !== 'object' || typeof candidate.progress !== 'object') {
        return { ok: false, error: 'Backup file does not contain a valid Academy state object.' };
      }
      const fallback = buildEmptyState();
      const defaultFilters = createDefaultSubFilters();
      setState({
        version: 2,
        progress: candidate.progress ?? {},
        mistakes: Array.isArray(candidate.mistakes) ? candidate.mistakes : [],
        logs: Array.isArray(candidate.logs) ? candidate.logs : [],
        streak: candidate.streak
          ? reconcileStreakWithToday({
              current: Math.max(0, candidate.streak.current ?? 0),
              best: Math.max(candidate.streak.current ?? 0, candidate.streak.best ?? 0),
              totalDays: Math.max(candidate.streak.current ?? 0, candidate.streak.totalDays ?? 0),
              lastCompletedDate: candidate.streak.lastCompletedDate ?? null,
              completedDates: Array.isArray(candidate.streak.completedDates)
                ? candidate.streak.completedDates
                : [],
            })
          : fallback.streak,
        preferences: {
          soundOn:
            typeof candidate.preferences?.soundOn === 'boolean'
              ? candidate.preferences.soundOn
              : true,
          subFilters: {
            science: { ...defaultFilters.science, ...(candidate.preferences?.subFilters?.science ?? {}) },
            sst: { ...defaultFilters.sst, ...(candidate.preferences?.subFilters?.sst ?? {}) },
            english: { ...defaultFilters.english, ...(candidate.preferences?.subFilters?.english ?? {}) },
            hindi: { ...defaultFilters.hindi, ...(candidate.preferences?.subFilters?.hindi ?? {}) },
            it: { ...defaultFilters.it, ...(candidate.preferences?.subFilters?.it ?? {}) },
          },
        },
        simulateSevenDays: Boolean(candidate.simulateSevenDays),
        focusSubject: candidate.focusSubject ?? 'science',
        focusRolls: normalizeFocusRolls(candidate.focusRolls),
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid JSON backup file.',
      };
    }
  }, []);

  const resetAllProgress = useCallback(() => {
    setState(buildEmptyState());
  }, []);

  const clearPendingIgnition = useCallback(() => {
    setPendingIgnition(null);
  }, []);

  const value = useMemo<AcademiaContextValue>(
    () => ({
      state,
      getProgress,
      getDisplayStatus,
      isReCheckDue,
      computeSubjectMetrics,
      computePillarAverages,
      ingestResult,
      toggleMistakeFixed,
      setMistakeFixed,
      toggleSound,
      updateSubFilters,
      toggleSimulateSevenDays,
      adjustLitWrittenCount,
      setFocusSubject,
      getFocusRollSession,
      recordRolledTopic,
      selectRolledTopic,
      resetFocusRolls,
      exportBackupJson,
      importBackupJson,
      resetAllProgress,
      todayStreakLit,
      recheckQueueIds,
      pendingIgnition,
      clearPendingIgnition,
    }),
    [
      state,
      getProgress,
      getDisplayStatus,
      isReCheckDue,
      computeSubjectMetrics,
      computePillarAverages,
      ingestResult,
      toggleMistakeFixed,
      setMistakeFixed,
      toggleSound,
      updateSubFilters,
      toggleSimulateSevenDays,
      adjustLitWrittenCount,
      setFocusSubject,
      getFocusRollSession,
      recordRolledTopic,
      selectRolledTopic,
      resetFocusRolls,
      exportBackupJson,
      importBackupJson,
      resetAllProgress,
      todayStreakLit,
      recheckQueueIds,
      pendingIgnition,
      clearPendingIgnition,
    ]
  );

  return <AcademiaContext.Provider value={value}>{children}</AcademiaContext.Provider>;
}

export function useAcademiaStore(): AcademiaContextValue {
  const ctx = useContext(AcademiaContext);
  if (!ctx) {
    throw new Error('useAcademiaStore must be used inside AcademiaProvider');
  }
  return ctx;
}
