import {
  ALL_SCIENCE_SST_SUBTOPICS,
  GRAMMAR_UNITS,
  IT_UNITS,
  LANGUAGE_LITERATURE,
  MATHS_CHAPTERS,
  WRITING_FORMATS,
} from './syllabus';
import {
  buildGrammarRulePrompt,
  buildItPyqPrompt,
  buildLiteratureAlignmentPrompt,
  buildMathsVariationPrompt,
  buildReCheckPrompt,
  buildSubtopicPrompt,
  buildWritingRoulettePrompt,
} from '../utils/promptBuilder';
import type {
  RollableTopic,
  SubjectSubFilters,
  ThemeSubjectKey,
} from '../types/academia';

// Build the complete normalized pool of all CBSE Class 10 rollable items
const ALL_TOPICS_LIST: RollableTopic[] = [
  ...ALL_SCIENCE_SST_SUBTOPICS.map<RollableTopic>((s) => ({
    id: s.id,
    subject: s.subject,
    themeKey: s.subject === 'Science' ? 'science' : 'sst',
    title: s.title,
    chapter: `Ch ${s.chapterNumber} · ${s.chapterTitle}`,
    branch: s.discipline,
    summary: s.ncertFocus,
    duration: '25 min',
    defaultMode: 'subtopic',
    subtopic: s,
  })),
  ...MATHS_CHAPTERS.map<RollableTopic>((m) => ({
    id: m.id,
    subject: 'Maths',
    themeKey: 'math',
    title: `Ch ${m.chapterNumber}: ${m.title}`,
    chapter: m.weightageHint,
    branch: m.weightageHint.split('·')[1]?.trim() || 'Maths',
    summary: m.keyArchetypes.slice(0, 2).join(' · '),
    duration: '35 min',
    defaultMode: 'maths_variation',
    mathsChapter: m,
  })),
  ...LANGUAGE_LITERATURE.map<RollableTopic>((l) => ({
    id: l.id,
    subject: l.language,
    themeKey: l.language === 'English' ? 'english' : 'hindi',
    title: l.title,
    chapter: `${l.book} · ${l.genre}`,
    branch: 'Literature',
    summary: `${l.author} — Marking-Scheme alignment drill`,
    duration: '20 min',
    defaultMode: 'lit_alignment',
    litItem: l,
  })),
  ...WRITING_FORMATS.map<RollableTopic>((w) => ({
    id: w.id,
    subject: w.language,
    themeKey: w.language === 'English' ? 'english' : 'hindi',
    title: w.title,
    chapter: `${w.marks} Marks · ${w.wordLimit}`,
    branch: 'Writing',
    summary: w.samplePrompts[0],
    duration: '20 min',
    defaultMode: 'writing',
    writingItem: w,
  })),
  ...GRAMMAR_UNITS.map<RollableTopic>((g) => ({
    id: g.id,
    subject: g.language,
    themeKey: g.language === 'English' ? 'english' : 'hindi',
    title: g.title,
    chapter: g.language === 'English' ? 'Code 101 Grammar' : 'Code 085 Vyakaran',
    branch: 'Grammar',
    summary: g.ruleFocus,
    duration: '15 min',
    defaultMode: 'grammar',
    grammarItem: g,
  })),
  ...IT_UNITS.map<RollableTopic>((u) => ({
    id: u.id,
    subject: 'IT',
    themeKey: 'it',
    title: u.title,
    chapter: `${u.category === 'technical' ? 'Part B' : 'Part A'} · Unit ${u.unitNumber} (${u.marksWeightage})`,
    branch: u.category === 'technical' ? 'Technical' : 'Employability',
    summary: u.highYieldTopics.slice(0, 2).join(' · '),
    duration: '20 min',
    defaultMode: 'it_pyq',
    itUnit: u,
  })),
];

const TOPIC_BY_ID = new Map<string, RollableTopic>(
  ALL_TOPICS_LIST.map((t) => [t.id, t])
);

export function getAllRollableTopics(): RollableTopic[] {
  return ALL_TOPICS_LIST;
}

export function getRollableTopicById(id: string): RollableTopic | undefined {
  return TOPIC_BY_ID.get(id);
}

export function getTopicsBySubjectTheme(themeKey: ThemeSubjectKey): RollableTopic[] {
  if (themeKey === 'all') return ALL_TOPICS_LIST;
  return ALL_TOPICS_LIST.filter((t) => t.themeKey === themeKey);
}

export function getFilteredTopics(
  themeKey: ThemeSubjectKey,
  subFilters: SubjectSubFilters
): RollableTopic[] {
  const passesSubFilter = (t: RollableTopic): boolean => {
    switch (t.themeKey) {
      case 'science':
        return Boolean(
          subFilters.science[t.branch as keyof SubjectSubFilters['science']] ?? true
        );
      case 'sst':
        return Boolean(
          subFilters.sst[t.branch as keyof SubjectSubFilters['sst']] ?? true
        );
      case 'english':
        return Boolean(
          subFilters.english[t.branch as keyof SubjectSubFilters['english']] ?? true
        );
      case 'hindi':
        return Boolean(
          subFilters.hindi[t.branch as keyof SubjectSubFilters['hindi']] ?? true
        );
      case 'it':
        if (t.itUnit?.category === 'employability') {
          return subFilters.it.includeEmployability;
        }
        return true;
      case 'math':
      default:
        return true;
    }
  };

  const base = getTopicsBySubjectTheme(themeKey);
  const filtered = base.filter(passesSubFilter);
  // Safeguard: never return an empty pool if user unchecked everything
  return filtered.length > 0 ? filtered : base;
}

export function hasCustomSubFilter(
  themeKey: ThemeSubjectKey,
  subFilters: SubjectSubFilters
): boolean {
  switch (themeKey) {
    case 'science':
      return !Object.values(subFilters.science).every(Boolean);
    case 'sst':
      return !Object.values(subFilters.sst).every(Boolean);
    case 'english':
      return !Object.values(subFilters.english).every(Boolean);
    case 'hindi':
      return !Object.values(subFilters.hindi).every(Boolean);
    case 'it':
      return subFilters.it.includeEmployability;
    default:
      return false;
  }
}

export function buildPromptForTopic(
  topic: RollableTopic,
  options?: {
    isReCheck?: boolean;
    writtenCount?: number;
    writingPromptIndex?: number;
  }
): string {
  if (options?.isReCheck) {
    return buildReCheckPrompt(topic.id, topic.subject, topic.title, topic.chapter);
  }
  if (topic.subtopic) {
    return buildSubtopicPrompt(topic.subtopic);
  }
  if (topic.mathsChapter) {
    return buildMathsVariationPrompt(topic.mathsChapter);
  }
  if (topic.litItem) {
    return buildLiteratureAlignmentPrompt(topic.litItem, options?.writtenCount ?? 0);
  }
  if (topic.writingItem) {
    const prompts = topic.writingItem.samplePrompts;
    const idx = (options?.writingPromptIndex ?? 0) % prompts.length;
    return buildWritingRoulettePrompt(topic.writingItem, prompts[idx]);
  }
  if (topic.grammarItem) {
    return buildGrammarRulePrompt(topic.grammarItem);
  }
  if (topic.itUnit) {
    return buildItPyqPrompt(topic.itUnit);
  }
  return buildReCheckPrompt(topic.id, topic.subject, topic.title, topic.chapter);
}
