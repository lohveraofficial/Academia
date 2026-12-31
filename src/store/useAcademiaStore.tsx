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

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function buildSeedState(): AcademiaState {
  const progress: Record<string, ItemProgress> = {
    // Science — mix of mastered, weak, and 8+ day old mastered (Re-Check due!)
    'sci-ch1-01': {
      itemId: 'sci-ch1-01',
      status: 'mastered',
      bestScore: 95,
      lastScore: 95,
      attempts: 1,
      lastTestedAt: daysAgoIso(9),
      lastKnowledgePercent: 95,
      lastPresentationPercent: 94,
      lastExaminerNote: 'Clean state symbols and balanced stoichiometry.',
    },
    'sci-ch1-03': {
      itemId: 'sci-ch1-03',
      status: 'mastered',
      bestScore: 88,
      lastScore: 88,
      attempts: 1,
      lastTestedAt: daysAgoIso(2),
      lastKnowledgePercent: 90,
      lastPresentationPercent: 85,
      lastExaminerNote: 'Remember to mention "brown fumes of NO2" for Pb(NO3)2 heating.',
    },
    'sci-ch2-06': {
      itemId: 'sci-ch2-06',
      status: 'mastered',
      bestScore: 92,
      lastScore: 92,
      attempts: 1,
      lastTestedAt: daysAgoIso(1),
      lastKnowledgePercent: 95,
      lastPresentationPercent: 89,
      lastExaminerNote: 'Exact anode/cathode products nailed.',
    },
    'sci-ch4-06': {
      itemId: 'sci-ch4-06',
      status: 'mastered',
      bestScore: 92,
      lastScore: 92,
      attempts: 1,
      lastTestedAt: daysAgoIso(1.2),
      lastKnowledgePercent: 96,
      lastPresentationPercent: 88,
      lastExaminerNote: 'Always write conc. H2SO4 and 443 K above the dehydration arrow.',
    },
    'sci-ch5-05': {
      itemId: 'sci-ch5-05',
      status: 'mastered',
      bestScore: 86,
      lastScore: 86,
      attempts: 1,
      lastTestedAt: daysAgoIso(8),
      lastKnowledgePercent: 88,
      lastPresentationPercent: 84,
      lastExaminerNote: 'Clear separation of pulmonary and systemic circulation.',
    },
    'sci-ch9-04': {
      itemId: 'sci-ch9-04',
      status: 'weak',
      bestScore: 64,
      lastScore: 64,
      attempts: 2,
      lastTestedAt: daysAgoIso(1.5),
      lastKnowledgePercent: 70,
      lastPresentationPercent: 58,
      lastExaminerNote: 'Re-practice refractive index ratio direction (n21 = v1/v2) and arrow heads on ray diagrams.',
    },
    'sci-ch11-03': {
      itemId: 'sci-ch11-03',
      status: 'weak',
      bestScore: 72,
      lastScore: 72,
      attempts: 2,
      lastTestedAt: daysAgoIso(2.2),
      lastKnowledgePercent: 76,
      lastPresentationPercent: 68,
      lastExaminerNote: 'Do not forget volume stays constant when a wire is stretched to 2L (A becomes A/2, R becomes 4R).',
    },
    'sci-ch13-03': {
      itemId: 'sci-ch13-03',
      status: 'mastered',
      bestScore: 84,
      lastScore: 84,
      attempts: 1,
      lastTestedAt: daysAgoIso(3),
      lastKnowledgePercent: 90,
      lastPresentationPercent: 78,
      lastExaminerNote: 'State "unidirectional flow" and "10% law" explicitly.',
    },

    // SST
    'sst-his-ch2-03': {
      itemId: 'sst-his-ch2-03',
      status: 'mastered',
      bestScore: 90,
      lastScore: 90,
      attempts: 1,
      lastTestedAt: daysAgoIso(1.6),
      lastKnowledgePercent: 92,
      lastPresentationPercent: 88,
      lastExaminerNote: 'Crisp timeline of Lahore 1929 -> 11 demands -> Dandi March.',
    },
    'sst-geo-ch1-03': {
      itemId: 'sst-geo-ch1-03',
      status: 'weak',
      bestScore: 70,
      lastScore: 70,
      attempts: 2,
      lastTestedAt: daysAgoIso(1.5),
      lastKnowledgePercent: 74,
      lastPresentationPercent: 66,
      lastExaminerNote: 'Distinguish Khadar (new, fine, fertile) vs Bangar (old, kankar nodules) cleanly.',
    },
    'sst-civ-ch1-02': {
      itemId: 'sst-civ-ch1-02',
      status: 'mastered',
      bestScore: 94,
      lastScore: 94,
      attempts: 1,
      lastTestedAt: daysAgoIso(10),
      lastKnowledgePercent: 96,
      lastPresentationPercent: 92,
      lastExaminerNote: 'All 4 elements of the Belgian model cited accurately.',
    },
    'sst-eco-ch3-03': {
      itemId: 'sst-eco-ch3-03',
      status: 'mastered',
      bestScore: 88,
      lastScore: 88,
      attempts: 1,
      lastTestedAt: daysAgoIso(2),
      lastKnowledgePercent: 90,
      lastPresentationPercent: 86,
      lastExaminerNote: 'Strong SHG explanation; mention collateral-free loans explicitly.',
    },

    // Maths
    'math-ch01': {
      itemId: 'math-ch01',
      status: 'mastered',
      bestScore: 94,
      lastScore: 94,
      attempts: 1,
      lastTestedAt: daysAgoIso(8),
      lastKnowledgePercent: 96,
      lastPresentationPercent: 92,
      lastExaminerNote: 'State "p and q are co-prime integers, q != 0" in irrationality proofs.',
    },
    'math-ch02': {
      itemId: 'math-ch02',
      status: 'mastered',
      bestScore: 90,
      lastScore: 90,
      attempts: 1,
      lastTestedAt: daysAgoIso(3),
      lastKnowledgePercent: 92,
      lastPresentationPercent: 88,
      lastExaminerNote: 'Sharp symmetric root algebra.',
    },
    'math-ch04': {
      itemId: 'math-ch04',
      status: 'mastered',
      bestScore: 88,
      lastScore: 88,
      attempts: 2,
      lastTestedAt: daysAgoIso(1.4),
      lastKnowledgePercent: 92,
      lastPresentationPercent: 84,
      lastExaminerNote: 'Always write discriminant formula D = b² - 4ac before substitution.',
    },
    'math-ch06': {
      itemId: 'math-ch06',
      status: 'weak',
      bestScore: 68,
      lastScore: 68,
      attempts: 2,
      lastTestedAt: daysAgoIso(1.1),
      lastKnowledgePercent: 72,
      lastPresentationPercent: 64,
      lastExaminerNote: 'Missing "Given / To Prove / Construction" block cost 1.5 step marks in BPT proof.',
    },
    'math-ch08': {
      itemId: 'math-ch08',
      status: 'weak',
      bestScore: 74,
      lastScore: 74,
      attempts: 2,
      lastTestedAt: daysAgoIso(2.3),
      lastKnowledgePercent: 76,
      lastPresentationPercent: 72,
      lastExaminerNote: 'Practice dividing numerator & denominator by cosθ in sec/tan identity proofs.',
    },

    // Languages
    'eng-lit-01': {
      itemId: 'eng-lit-01',
      status: 'mastered',
      bestScore: 90,
      lastScore: 90,
      attempts: 1,
      lastTestedAt: daysAgoIso(2),
      lastKnowledgePercent: 92,
      lastPresentationPercent: 88,
      writtenAnswersCount: 4,
      lastExaminerNote: 'Crisp value points on Nicola & Jacopo’s quiet dignity.',
    },
    'eng-lit-09': {
      itemId: 'eng-lit-09',
      status: 'mastered',
      bestScore: 86,
      lastScore: 86,
      attempts: 1,
      lastTestedAt: daysAgoIso(4),
      lastKnowledgePercent: 88,
      lastPresentationPercent: 84,
      writtenAnswersCount: 3,
      lastExaminerNote: 'Good contrast between arrogance and the irony of decay.',
    },
    'eng-grm-04': {
      itemId: 'eng-grm-04',
      status: 'weak',
      bestScore: 70,
      lastScore: 70,
      attempts: 2,
      lastTestedAt: daysAgoIso(1),
      lastKnowledgePercent: 72,
      lastPresentationPercent: 68,
      lastExaminerNote: 'Do not backshift universal truths or forget to drop "that" before WH-words in reported questions.',
    },
    'hin-lit-08': {
      itemId: 'hin-lit-08',
      status: 'mastered',
      bestScore: 88,
      lastScore: 88,
      attempts: 1,
      lastTestedAt: daysAgoIso(3),
      lastKnowledgePercent: 90,
      lastPresentationPercent: 86,
      writtenAnswersCount: 3,
      lastExaminerNote: 'सटीक शब्द-चयन और छोटे स्पष्ट वाक्य।',
    },
    'hin-grm-03': {
      itemId: 'hin-grm-03',
      status: 'weak',
      bestScore: 72,
      lastScore: 72,
      attempts: 2,
      lastTestedAt: daysAgoIso(1.8),
      lastKnowledgePercent: 74,
      lastPresentationPercent: 70,
      lastExaminerNote: 'कर्मधारय और बहुव्रीहि का अंतर विग्रह के आधार पर स्पष्ट लिखें।',
    },

    // IT 402
    'it-tech-01': {
      itemId: 'it-tech-01',
      status: 'mastered',
      bestScore: 96,
      lastScore: 96,
      attempts: 1,
      lastTestedAt: daysAgoIso(2),
      lastKnowledgePercent: 98,
      lastPresentationPercent: 94,
      lastExaminerNote: 'All 6 LibreOffice Writer style categories accurate.',
    },
    'it-tech-02': {
      itemId: 'it-tech-02',
      status: 'mastered',
      bestScore: 92,
      lastScore: 92,
      attempts: 1,
      lastTestedAt: daysAgoIso(3),
      lastKnowledgePercent: 94,
      lastPresentationPercent: 90,
      lastExaminerNote: 'Goal Seek vs Solver distinction crystal clear.',
    },
    'it-emp-01': {
      itemId: 'it-emp-01',
      status: 'mastered',
      bestScore: 94,
      lastScore: 94,
      attempts: 1,
      lastTestedAt: daysAgoIso(5),
      lastKnowledgePercent: 95,
      lastPresentationPercent: 93,
      lastExaminerNote: '7 Cs recalled in exact board order.',
    },
  };

  const mistakes: MistakeVaultEntry[] = [
    {
      id: 'mk-seed-01',
      itemId: 'sci-ch9-04',
      itemLabel: 'Physics · Refraction Through a Rectangular Glass Slab & Snell’s Law',
      subject: 'Science',
      category: 'presentation',
      text: 'Misread "INCORRECT statement" negation in Assertion-Reason Q2 and omitted arrow heads on emergent ray.',
      loggedAt: daysAgoIso(1.5),
      fixed: false,
    },
    {
      id: 'mk-seed-02',
      itemId: 'sci-ch9-04',
      itemLabel: 'Physics · Refraction Through a Rectangular Glass Slab & Snell’s Law',
      subject: 'Science',
      category: 'conceptual',
      text: 'Inverted relative refractive index ratio n21 as v2/v1 instead of v1/v2.',
      loggedAt: daysAgoIso(1.5),
      fixed: false,
    },
    {
      id: 'mk-seed-03',
      itemId: 'sci-ch13-03',
      itemLabel: 'Biology · 10% Energy Law & Biological Magnification',
      subject: 'Science',
      category: 'keyword',
      text: 'Omitted exact NCERT phrases "unidirectional flow of energy" and "non-biodegradable pesticides accumulate progressively".',
      loggedAt: daysAgoIso(3),
      fixed: false,
    },
    {
      id: 'mk-seed-04',
      itemId: 'math-ch04',
      itemLabel: 'Maths Ch 4 · Quadratic Equations',
      subject: 'Maths',
      category: 'presentation',
      text: 'Skipped writing discriminant formula D = b² - 4ac before substituting a, b, c values (-0.5 step mark).',
      loggedAt: daysAgoIso(1.4),
      fixed: false,
    },
    {
      id: 'mk-seed-05',
      itemId: 'math-ch06',
      itemLabel: 'Maths Ch 6 · Triangles',
      subject: 'Maths',
      category: 'presentation',
      text: 'Omitted explicit "Given / To Prove / Construction" headings before starting Basic Proportionality Theorem proof.',
      loggedAt: daysAgoIso(1.1),
      fixed: false,
    },
    {
      id: 'mk-seed-06',
      itemId: 'sst-geo-ch1-03',
      itemLabel: 'Geography · Major Soil Types of India & Soil Conservation',
      subject: 'SST',
      category: 'keyword',
      text: 'Forgot NCERT keywords "kankar nodules" (Bangar), "self-aeration cracks" (Black/Regur soil), and "leaching" (Laterite).',
      loggedAt: daysAgoIso(1.5),
      fixed: false,
    },
    {
      id: 'mk-seed-07',
      itemId: 'eng-grm-04',
      itemLabel: 'English Grammar · Reported Speech',
      subject: 'English',
      category: 'conceptual',
      text: 'Inserted "that" before WH-interrogative word ("asked that where he went") instead of direct clause join.',
      loggedAt: daysAgoIso(1),
      fixed: false,
    },
    {
      id: 'mk-seed-08',
      itemId: 'sci-ch11-03',
      itemLabel: 'Physics · Factors Affecting Resistance & Resistivity',
      subject: 'Science',
      category: 'conceptual',
      text: 'Treated wire stretching to 2L as R becoming 2R instead of 4R (forgot constant volume halves cross-section area A).',
      loggedAt: daysAgoIso(2.2),
      fixed: false,
    },
  ];

  const logs: ResultLogEntry[] = [
    {
      id: 'log-seed-01',
      itemId: 'sci-ch4-06',
      itemLabel: 'Chemistry · Properties & Reactions of Ethanol & Ethanoic Acid',
      subject: 'Science',
      mode: 'subtopic',
      scorePercent: 92,
      status: 'mastered',
      pillarScores: { knowledgePercent: 96, presentationPercent: 88 },
      examinerNote: 'Always write conc. H2SO4 and 443 K above the dehydration arrow.',
      loggedAt: daysAgoIso(1.2),
    },
    {
      id: 'log-seed-02',
      itemId: 'math-ch04',
      itemLabel: 'Maths Ch 4 · Quadratic Equations',
      subject: 'Maths',
      mode: 'maths_variation',
      scorePercent: 88,
      status: 'mastered',
      pillarScores: { knowledgePercent: 92, presentationPercent: 84 },
      examinerNote: 'Always write discriminant formula D = b² - 4ac before substitution.',
      loggedAt: daysAgoIso(1.4),
    },
    {
      id: 'log-seed-03',
      itemId: 'sci-ch9-04',
      itemLabel: 'Physics · Refraction Through a Rectangular Glass Slab & Snell’s Law',
      subject: 'Science',
      mode: 'subtopic',
      scorePercent: 64,
      status: 'weak',
      pillarScores: { knowledgePercent: 70, presentationPercent: 58 },
      examinerNote: 'Re-practice refractive index ratio direction (n21 = v1/v2) and arrow heads on ray diagrams.',
      loggedAt: daysAgoIso(1.5),
    },
    {
      id: 'log-seed-04',
      itemId: 'sst-his-ch2-03',
      itemLabel: 'History · Simon Commission, Purna Swaraj & Salt March (1930)',
      subject: 'SST',
      mode: 'subtopic',
      scorePercent: 90,
      status: 'mastered',
      pillarScores: { knowledgePercent: 92, presentationPercent: 88 },
      examinerNote: 'Crisp timeline of Lahore 1929 -> 11 demands -> Dandi March.',
      loggedAt: daysAgoIso(1.6),
    },
    {
      id: 'log-seed-05',
      itemId: 'eng-grm-04',
      itemLabel: 'English Grammar · Reported Speech',
      subject: 'English',
      mode: 'grammar',
      scorePercent: 70,
      status: 'weak',
      pillarScores: { knowledgePercent: 72, presentationPercent: 68 },
      examinerNote: 'Do not backshift universal truths or forget to drop "that" before WH-words in reported questions.',
      loggedAt: daysAgoIso(1.0),
    },
  ];

  return {
    version: 2,
    progress,
    mistakes,
    logs,
    streak: createDefaultStreak(true),
    preferences: {
      soundOn: true,
      subFilters: createDefaultSubFilters(),
    },
    simulateSevenDays: false,
    focusSubject: 'science',
    focusRolls: {},
  };
}

function buildEmptyState(): AcademiaState {
  return {
    version: 2,
    progress: {},
    mistakes: [],
    logs: [],
    streak: createDefaultStreak(false),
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
  resetAllProgress: (mode: 'empty' | 'seed') => void;
  todayStreakLit: boolean;
  recheckQueueIds: string[];
  pendingIgnition: StreakIgnitionEvent | null;
  clearPendingIgnition: () => void;
}

const AcademiaContext = createContext<AcademiaContextValue | null>(null);

export function AcademiaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AcademiaState>(() =>
    localAcademiaRepository.load(buildSeedState)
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
        app: 'Academia Mission 100%',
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
        return { ok: false, error: 'Backup file does not contain a valid Academia state object.' };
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

  const resetAllProgress = useCallback((mode: 'empty' | 'seed') => {
    setState(mode === 'seed' ? buildSeedState() : buildEmptyState());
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
