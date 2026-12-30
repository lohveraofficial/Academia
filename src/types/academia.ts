export type TabId =
  | 'command'
  | 'science-sst'
  | 'maths'
  | 'languages'
  | 'it'
  | 'vault';

export type SubjectKey = 'Science' | 'SST' | 'Maths' | 'English' | 'Hindi' | 'IT';

export type Discipline =
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'History'
  | 'Geography'
  | 'Civics'
  | 'Economics';

export type RawItemStatus = 'untouched' | 'weak' | 'mastered';
export type DisplayStatus = RawItemStatus | 'recheck';

export type DrillMode =
  | 'subtopic'
  | 'maths_variation'
  | 'lit_alignment'
  | 'writing'
  | 'grammar'
  | 'it_pyq'
  | 'recheck';

export interface SubtopicItem {
  id: string;
  subject: 'Science' | 'SST';
  discipline: Discipline;
  chapterNumber: number;
  chapterTitle: string;
  title: string;
  ncertFocus: string;
}

export interface MathsChapterItem {
  id: string;
  chapterNumber: number;
  title: string;
  weightageHint: string;
  keyArchetypes: string[];
}

export interface LanguageLitItem {
  id: string;
  language: 'English' | 'Hindi';
  book: string;
  genre: 'Prose' | 'Poetry' | 'Drama' | 'Supplementary';
  title: string;
  author: string;
}

export interface WritingFormatItem {
  id: string;
  language: 'English' | 'Hindi';
  title: string;
  wordLimit: string;
  marks: number;
  samplePrompts: string[];
}

export interface GrammarUnitItem {
  id: string;
  language: 'English' | 'Hindi';
  title: string;
  ruleFocus: string;
}

export interface ITUnitItem {
  id: string;
  category: 'technical' | 'employability';
  unitNumber: number;
  title: string;
  marksWeightage: string;
  highYieldTopics: string[];
}

export interface PillarScores {
  knowledgePercent: number;
  presentationPercent: number;
}

export interface AcademiaResultV1 {
  schema: 'academia.result.v1';
  itemId: string;
  subject: SubjectKey;
  mode: DrillMode;
  attemptCount: number;
  scorePercent: number;
  status: 'mastered' | 'weak';
  pillarScores: PillarScores;
  conceptualGaps: string[];
  missedKeywords: string[];
  presentationTraps: string[];
  examinerNote: string;
}

export interface ItemProgress {
  itemId: string;
  status: RawItemStatus;
  bestScore: number;
  lastScore: number;
  attempts: number;
  lastTestedAt: string | null; // ISO string
  lastKnowledgePercent: number | null;
  lastPresentationPercent: number | null;
  lastExaminerNote?: string;
  writtenAnswersCount?: number; // For Literature 0/5 written answers tracker
  forcedReCheck?: boolean; // Manual queue for Re-Check
}

export type MistakeCategory = 'conceptual' | 'keyword' | 'presentation';

export interface MistakeVaultEntry {
  id: string;
  itemId: string;
  itemLabel: string;
  subject: SubjectKey;
  category: MistakeCategory;
  text: string;
  loggedAt: string;
  fixed: boolean;
}

export interface ResultLogEntry {
  id: string;
  itemId: string;
  itemLabel: string;
  subject: SubjectKey;
  mode: DrillMode;
  scorePercent: number;
  status: 'mastered' | 'weak';
  pillarScores: PillarScores;
  examinerNote: string;
  loggedAt: string;
}

export interface AcademiaState {
  version: 1;
  progress: Record<string, ItemProgress>;
  mistakes: MistakeVaultEntry[];
  logs: ResultLogEntry[];
  simulateSevenDays: boolean;
}

export interface NextDrillTarget {
  tab: TabId;
  itemId: string;
  reason: 'recheck' | 'weak' | 'untouched';
  label: string;
  subject: SubjectKey;
}
