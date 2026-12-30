import { useEffect, useMemo, useState } from 'react';
import { BookMarked, Dices, Minus, PenTool, Plus, Scale } from 'lucide-react';
import { GRAMMAR_UNITS, LANGUAGE_LITERATURE, WRITING_FORMATS } from '../data/syllabus';
import { useAcademiaStore } from '../store/useAcademiaStore';
import {
  buildGrammarRulePrompt,
  buildLiteratureAlignmentPrompt,
  buildWritingRoulettePrompt,
} from '../utils/promptBuilder';
import { ExaminerLoopPanel } from './ExaminerLoopPanel';
import { StatusPill } from './StatusPill';

type LangSubTab = 'literature' | 'writing' | 'grammar';

interface LanguagesLabViewProps {
  initialLanguage?: 'English' | 'Hindi' | null;
  initialItemId?: string | null;
}

export function LanguagesLabView({ initialLanguage, initialItemId }: LanguagesLabViewProps) {
  const { getProgress, getDisplayStatus, adjustLitWrittenCount } = useAcademiaStore();
  const [language, setLanguage] = useState<'English' | 'Hindi'>('English');
  const [subTab, setSubTab] = useState<LangSubTab>('literature');

  // Literature state
  const [selectedLitId, setSelectedLitId] = useState<string>('eng-lit-01');
  // Writing Roulette state
  const [selectedWritingId, setSelectedWritingId] = useState<string>('eng-wrt-01');
  const [roulettePromptIdx, setRoulettePromptIdx] = useState<number>(0);
  // Grammar state
  const [selectedGrammarId, setSelectedGrammarId] = useState<string>('eng-grm-04');

  useEffect(() => {
    if (initialItemId) {
      const lit = LANGUAGE_LITERATURE.find((l) => l.id === initialItemId);
      if (lit) {
        setLanguage(lit.language);
        setSubTab('literature');
        setSelectedLitId(lit.id);
        return;
      }
      const wrt = WRITING_FORMATS.find((w) => w.id === initialItemId);
      if (wrt) {
        setLanguage(wrt.language);
        setSubTab('writing');
        setSelectedWritingId(wrt.id);
        setRoulettePromptIdx(0);
        return;
      }
      const grm = GRAMMAR_UNITS.find((g) => g.id === initialItemId);
      if (grm) {
        setLanguage(grm.language);
        setSubTab('grammar');
        setSelectedGrammarId(grm.id);
        return;
      }
    }
    if (initialLanguage) {
      setLanguage(initialLanguage);
    }
  }, [initialLanguage, initialItemId]);

  const litList = useMemo(
    () => LANGUAGE_LITERATURE.filter((l) => l.language === language),
    [language]
  );
  const writingList = useMemo(
    () => WRITING_FORMATS.filter((w) => w.language === language),
    [language]
  );
  const grammarList = useMemo(
    () => GRAMMAR_UNITS.filter((g) => g.language === language),
    [language]
  );

  const activeLit = useMemo(
    () => litList.find((l) => l.id === selectedLitId) ?? litList[0],
    [litList, selectedLitId]
  );
  const activeWriting = useMemo(
    () => writingList.find((w) => w.id === selectedWritingId) ?? writingList[0],
    [writingList, selectedWritingId]
  );
  const activeGrammar = useMemo(
    () => grammarList.find((g) => g.id === selectedGrammarId) ?? grammarList[0],
    [grammarList, selectedGrammarId]
  );

  const activeWritingTask =
    activeWriting.samplePrompts[roulettePromptIdx % activeWriting.samplePrompts.length];

  const handleSpinWritingRoulette = () => {
    const nextFmt = writingList[Math.floor(Math.random() * writingList.length)];
    const nextIdx = Math.floor(Math.random() * nextFmt.samplePrompts.length);
    setSelectedWritingId(nextFmt.id);
    setRoulettePromptIdx(nextIdx);
  };

  const litWrittenCount = getProgress(activeLit.id)?.writtenAnswersCount ?? 0;

  const litPrompt = useMemo(
    () => buildLiteratureAlignmentPrompt(activeLit, litWrittenCount),
    [activeLit, litWrittenCount]
  );
  const writingPrompt = useMemo(
    () => buildWritingRoulettePrompt(activeWriting, activeWritingTask),
    [activeWriting, activeWritingTask]
  );
  const grammarPrompt = useMemo(
    () => buildGrammarRulePrompt(activeGrammar),
    [activeGrammar]
  );

  return (
    <div className="space-y-6">
      {/* Header + Top Language Toggle Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#8E8C84]">
            Marking-Scheme Alignment · Format Economy · Zero-Guessing Grammar
          </p>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#141413]">
            Languages Lab
          </h1>
        </div>

        {/* English Communicative (101) | Hindi Course B (Sparsh & Sanchayan) Toggle */}
        <div className="inline-flex rounded-[9px] bg-[#F2F0EA] p-1 border border-[#E6E4DD] self-start sm:self-auto">
          {(['English', 'Hindi'] as const).map((lang) => {
            const active = language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-4 py-1.5 rounded-[7px] text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#141413] text-white shadow-xs'
                    : 'text-[#63625C] hover:text-[#141413]'
                }`}
              >
                {lang === 'English'
                  ? 'English Communicative (101)'
                  : 'Hindi Course B · Sparsh & Sanchayan'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prescribed CBSE Textbook Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[9px] bg-white border border-[#E6E4DD] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#8E8C84]">
            Prescribed CBSE Books:
          </span>
          {language === 'English' ? (
            <span className="font-medium text-[#141413]">
              Interact in English — <strong>Literature Reader</strong> · <strong>Main Course Book (MCB)</strong> · <strong>Workbook</strong> (Code 101)
            </span>
          ) : (
            <span className="font-medium text-[#141413]">
              NCERT <strong>Sparsh Bhag 2 (स्पर्श भाग-2)</strong> &amp; <strong>Sanchayan Bhag 2 (संचयन भाग-2)</strong> (Code 085)
            </span>
          )}
        </div>
        <span className="font-mono text-[10.5px] text-[#1F6E43] bg-[#EAF5EE] border border-[#CFE7D8] px-2 py-0.5 rounded">
          {language === 'English' ? '13 Lit · 4 Writing · 6 Grammar' : '14 Sparsh + 3 Sanchayan · 5 Writing · 4 Vyakaran'}
        </span>
      </div>

      {/* 3 Inner Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E6E4DD] pb-3">
        {(
          [
            { id: 'literature', label: 'Literature Alignment', icon: BookMarked },
            { id: 'writing', label: 'Writing Roulette', icon: PenTool },
            { id: 'grammar', label: 'Grammar Rule Check', icon: Scale },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-[8px] px-3.5 py-2 text-[13px] font-medium border transition cursor-pointer ${
                active
                  ? 'bg-white text-[#141413] border-[#141413] shadow-xs font-semibold'
                  : 'bg-transparent text-[#63625C] border-transparent hover:bg-white/70 hover:text-[#141413]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: LITERATURE ALIGNMENT */}
      {subTab === 'literature' && (
        <div className="space-y-6">
          {/* Active Chapter Alignment Panel */}
          <section className="editorial-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#8E8C84]">
                    {activeLit.book} · {activeLit.genre}
                  </span>
                  <StatusPill
                    status={getDisplayStatus(activeLit.id)}
                    score={getProgress(activeLit.id)?.lastScore}
                  />
                </div>
                <h2 className="font-display text-[21px] font-bold text-[#141413]">
                  {activeLit.title}
                </h2>
                <p className="text-xs text-[#63625C]">Author / Poet: {activeLit.author}</p>
              </div>

              {/* 0/5 Written Answers Tracker */}
              <div className="rounded-[9px] bg-[#F8F7F4] border border-[#E6E4DD] px-3.5 py-2.5 flex items-center gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#8E8C84]">
                    Written Answers
                  </p>
                  <p className="font-mono text-base font-bold tabular-nums text-[#141413]">
                    {litWrittenCount} / 5
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustLitWrittenCount(activeLit.id, -1)}
                    aria-label="Decrease written answer count"
                    className="p-1.5 rounded bg-white border border-[#E6E4DD] hover:border-[#141413]/40 text-[#63625C] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustLitWrittenCount(activeLit.id, 1)}
                    aria-label="Increase written answer count"
                    className="p-1.5 rounded bg-white border border-[#E6E4DD] hover:border-[#141413]/40 text-[#141413] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <ExaminerLoopPanel
              itemId={activeLit.id}
              subject={activeLit.language}
              mode="lit_alignment"
              promptText={litPrompt}
              copyButtonLabel="Copy Marking-Scheme Alignment Prompt"
              step1Subtitle="Asks Q1, shows official CBSE Marking-Scheme phrasing structure, then tests whether your Q2 adopts that concise style without copy-pasting."
            />
          </section>

          {/* Book-Grouped Literature Chapters */}
          {(language === 'Hindi'
            ? [
                {
                  heading: 'Sparsh Bhag 2 — Kavya Khand (स्पर्श भाग-2 · काव्य खंड)',
                  items: litList.filter((i) => i.book === 'Sparsh Bhag 2' && i.genre === 'Poetry'),
                },
                {
                  heading: 'Sparsh Bhag 2 — Gadya Khand (स्पर्श भाग-2 · गद्य खंड)',
                  items: litList.filter((i) => i.book === 'Sparsh Bhag 2' && i.genre === 'Prose'),
                },
                {
                  heading: 'Sanchayan Bhag 2 (संचयन भाग-2 · पूरक पाठ्यपुस्तक)',
                  items: litList.filter((i) => i.book === 'Sanchayan Bhag 2'),
                },
              ]
            : [
                {
                  heading: 'Interact in English · Literature Reader — Prose (6 Chapters)',
                  items: litList.filter((i) => i.genre === 'Prose'),
                },
                {
                  heading: 'Interact in English · Literature Reader — Poetry (5 Poems)',
                  items: litList.filter((i) => i.genre === 'Poetry'),
                },
                {
                  heading: 'Interact in English · Literature Reader — Drama (2 Plays)',
                  items: litList.filter((i) => i.genre === 'Drama'),
                },
              ]
          ).map((group) => (
            <div key={group.heading} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[14.5px] font-semibold text-[#141413]">
                  {group.heading}
                </h3>
                <span className="font-mono text-[11px] text-[#8E8C84]">
                  {group.items.length} chapters
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {group.items.map((item) => {
                  const p = getProgress(item.id);
                  const st = getDisplayStatus(item.id);
                  const written = p?.writtenAnswersCount ?? 0;
                  const isSelected = item.id === activeLit.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedLitId(item.id)}
                      className={`editorial-card-interactive p-4 text-left space-y-2.5 cursor-pointer ${
                        isSelected ? 'ring-2 ring-[#141413] border-[#141413]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] uppercase text-[#8E8C84]">
                          {item.genre} · {item.book.replace('Interact in English · ', '')}
                        </span>
                        <StatusPill status={st} size="sm" />
                      </div>
                      <p className="font-display text-[14px] font-semibold text-[#141413] leading-snug">
                        {item.title}
                      </p>
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E6E4DD]/60">
                        <span className="text-[#63625C] truncate pr-2">{item.author}</span>
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 ${
                            written >= 5 ? 'text-[#1F6E43]' : 'text-[#141413]'
                          }`}
                        >
                          {written}/5 written
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUB-TAB 2: WRITING ROULETTE */}
      {subTab === 'writing' && (
        <div className="space-y-5">
          <section className="editorial-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#8E8C84]">
                    {activeWriting.marks} Marks · Word Limit: {activeWriting.wordLimit}
                  </span>
                  <StatusPill
                    status={getDisplayStatus(activeWriting.id)}
                    score={getProgress(activeWriting.id)?.lastScore}
                  />
                </div>
                <h2 className="font-display text-[20px] font-bold text-[#141413]">
                  {activeWriting.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleSpinWritingRoulette}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#141413] hover:bg-[#2A2A27] text-white px-4 py-2 text-xs font-semibold transition cursor-pointer shrink-0"
              >
                <Dices className="w-4 h-4" />
                Spin Writing Roulette
              </button>
            </div>

            <div className="rounded-[10px] bg-[#F8F7F4] border border-[#E6E4DD] p-4 space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#8E8C84]">
                Active Roulette Board Task
              </p>
              <p className="text-[14px] font-medium text-[#141413] leading-relaxed">
                {activeWritingTask}
              </p>
            </div>

            <ExaminerLoopPanel
              itemId={activeWriting.id}
              subject={activeWriting.language}
              mode="writing"
              promptText={writingPrompt}
              copyButtonLabel="Copy CBSE Writing Examiner Prompt"
              step1Subtitle="Grades strict CBSE format (layout/box/salutation), formal tone, word economy, and grammar/spelling accuracy."
            />
          </section>

          {/* Format Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {writingList.map((fmt) => {
              const isSelected = fmt.id === activeWriting.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    setSelectedWritingId(fmt.id);
                    setRoulettePromptIdx(0);
                  }}
                  className={`editorial-card-interactive p-4 text-left space-y-2 cursor-pointer ${
                    isSelected ? 'ring-2 ring-[#141413] border-[#141413]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold text-[#8E8C84]">
                      {fmt.marks}M · {fmt.wordLimit}
                    </span>
                    <StatusPill status={getDisplayStatus(fmt.id)} size="sm" />
                  </div>
                  <p className="font-display text-[13.5px] font-semibold text-[#141413] leading-snug">
                    {fmt.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: GRAMMAR RULE CHECK */}
      {subTab === 'grammar' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {grammarList.map((unit) => {
              const active = unit.id === activeGrammar.id;
              const st = getDisplayStatus(unit.id);
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => setSelectedGrammarId(unit.id)}
                  className={`inline-flex items-center gap-2 rounded-[8px] px-3.5 py-2 text-xs font-medium border transition cursor-pointer ${
                    active
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white text-[#141413] border-[#E6E4DD] hover:border-[#141413]/40'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      st === 'mastered'
                        ? 'bg-[#1F6E43]'
                        : st === 'weak'
                        ? 'bg-[#B8251E]'
                        : st === 'recheck'
                        ? 'bg-[#B45309]'
                        : 'bg-[#94A3B8]'
                    }`}
                  />
                  {unit.title}
                </button>
              );
            })}
          </div>

          <section className="editorial-card p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase text-[#8E8C84]">
                  {language === 'English' ? 'English 101 Grammar' : 'Hindi Course B Vyakaran'} · Zero-Guessing Rule Citation
                </span>
                <StatusPill
                  status={getDisplayStatus(activeGrammar.id)}
                  score={getProgress(activeGrammar.id)?.lastScore}
                />
              </div>
              <h2 className="font-display text-[21px] font-bold text-[#141413]">
                {activeGrammar.title}
              </h2>
              <p className="text-[13px] text-[#63625C]">
                <span className="font-semibold text-[#141413]">Board Syllabus Rules:</span>{' '}
                {activeGrammar.ruleFocus}
              </p>
            </div>

            <ExaminerLoopPanel
              itemId={activeGrammar.id}
              subject={activeGrammar.language}
              mode="grammar"
              promptText={grammarPrompt}
              copyButtonLabel="Copy Rule-Citation Grammar Prompt"
              step1Subtitle="Requires citing the exact grammatical rule for every answer — guessing right without the rule loses credit."
            />
          </section>
        </div>
      )}
    </div>
  );
}
