import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Shuffle } from 'lucide-react';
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

  const [selectedLitId, setSelectedLitId] = useState<string>('eng-lit-01');
  const [selectedWritingId, setSelectedWritingId] = useState<string>('eng-wrt-01');
  const [roulettePromptIdx, setRoulettePromptIdx] = useState<number>(0);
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
  const grammarPrompt = useMemo(() => buildGrammarRulePrompt(activeGrammar), [activeGrammar]);

  const literatureGroups =
    language === 'Hindi'
      ? [
          {
            heading: 'Sparsh Bhag 2 — Kavya Khand (स्पर्श भाग-2, काव्य खंड)',
            items: litList.filter((i) => i.book === 'Sparsh Bhag 2' && i.genre === 'Poetry'),
          },
          {
            heading: 'Sparsh Bhag 2 — Gadya Khand (स्पर्श भाग-2, गद्य खंड)',
            items: litList.filter((i) => i.book === 'Sparsh Bhag 2' && i.genre === 'Prose'),
          },
          {
            heading: 'Sanchayan Bhag 2 (संचयन भाग-2)',
            items: litList.filter((i) => i.book === 'Sanchayan Bhag 2'),
          },
        ]
      : [
          {
            heading: 'Literature Reader, Prose',
            items: litList.filter((i) => i.genre === 'Prose'),
          },
          {
            heading: 'Literature Reader, Poetry',
            items: litList.filter((i) => i.genre === 'Poetry'),
          },
          {
            heading: 'Literature Reader, Drama',
            items: litList.filter((i) => i.genre === 'Drama'),
          },
        ];

  return (
    <div className="space-y-8 sheet-enter">
      {/* Header + Course Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-editorial text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#162447] leading-tight">
            Languages
          </h1>
          <p className="text-[14px] text-[#33415C]">
            {language === 'English'
              ? 'English Communicative (Code 101): Interact in English Literature Reader, MCB, and Workbook.'
              : 'Hindi Course B (Code 085): NCERT Sparsh Bhag 2 (स्पर्श भाग-2) and Sanchayan Bhag 2 (संचयन भाग-2).'}
          </p>
        </div>

        <div className="inline-flex rounded-[6px] bg-[#EEF1F6] p-1 border border-[#DDE2EB] self-start sm:self-auto">
          {(['English', 'Hindi'] as const).map((lang) => {
            const active = language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-3.5 py-1.5 rounded-[4px] text-xs font-semibold transition-colors cursor-pointer ${
                  active ? 'bg-[#162447] text-white' : 'text-[#33415C] hover:text-[#162447]'
                }`}
              >
                {lang === 'English' ? 'English Communicative (101)' : 'Hindi B (Sparsh & Sanchayan)'}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Sub-Tabs */}
      <div className="flex flex-nowrap overflow-x-auto gap-6 border-b border-[#DDE2EB]">
        {(
          [
            { id: 'literature', label: 'Literature alignment' },
            { id: 'writing', label: 'Writing roulette' },
            { id: 'grammar', label: 'Grammar rule check' },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`pb-3 text-[14px] border-b-2 -mb-[1px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'border-[#162447] text-[#162447] font-semibold'
                  : 'border-transparent text-[#64748B] hover:text-[#162447] font-medium'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: LITERATURE ALIGNMENT */}
      {subTab === 'literature' && (
        <div className="space-y-8">
          <section className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-9 sm:pr-8 sm:py-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#64748B]">
                  <span className="font-medium text-[#162447]">{activeLit.book}</span>
                  <span>{activeLit.genre}</span>
                  <StatusPill
                    status={getDisplayStatus(activeLit.id)}
                    score={getProgress(activeLit.id)?.lastScore}
                  />
                </div>
                <h2 className="font-editorial text-[24px] font-semibold text-[#162447] leading-snug">
                  {activeLit.title}
                </h2>
                <p className="text-[13px] text-[#64748B]">By {activeLit.author}</p>
              </div>

              {/* 0/5 Written Answers Counter */}
              <div className="flex items-center gap-3 rounded-[5px] bg-[#F7F8FA] border border-[#DDE2EB] px-3.5 py-2">
                <div>
                  <span className="block text-[11.5px] text-[#64748B]">Written answers</span>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#162447]">
                    {litWrittenCount}/5
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustLitWrittenCount(activeLit.id, -1)}
                    aria-label="Decrease written answer count"
                    className="p-1.5 rounded-[4px] bg-white border border-[#DDE2EB] hover:border-[#162447] text-[#33415C] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustLitWrittenCount(activeLit.id, 1)}
                    aria-label="Increase written answer count"
                    className="p-1.5 rounded-[4px] bg-white border border-[#DDE2EB] hover:border-[#162447] text-[#162447] cursor-pointer"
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
              copyButtonLabel="Copy marking-scheme alignment prompt"
              step1Subtitle="Tests Question 1, shows the concise CBSE marking-scheme phrasing style, then checks whether your Question 2 adopts that structure cleanly."
            />
          </section>

          {/* Book-Grouped Chapter Register */}
          <div className="space-y-6">
            {literatureGroups.map((group) => (
              <div key={group.heading} className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-editorial text-[18px] font-semibold text-[#162447]">
                    {group.heading}
                  </h3>
                  <span className="font-mono text-xs text-[#64748B]">
                    {group.items.length} chapters
                  </span>
                </div>
                <div className="exam-sheet divide-y divide-[#DDE2EB]">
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
                        className={`w-full px-4 sm:px-5 py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#EEF1F6]' : 'hover:bg-[#F7F8FA]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#162447] truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">{item.author}</p>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              written >= 5 ? 'text-[#166534] font-semibold' : 'text-[#64748B]'
                            }`}
                          >
                            {written}/5 written
                          </span>
                          <StatusPill status={st} size="sm" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: WRITING ROULETTE */}
      {subTab === 'writing' && (
        <div className="space-y-6">
          <section className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-9 sm:pr-8 sm:py-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#64748B]">
                  <span className="font-mono text-xs text-[#162447] font-medium">
                    {activeWriting.marks} marks, {activeWriting.wordLimit}
                  </span>
                  <StatusPill
                    status={getDisplayStatus(activeWriting.id)}
                    score={getProgress(activeWriting.id)?.lastScore}
                  />
                </div>
                <h2 className="font-editorial text-[23px] font-semibold text-[#162447]">
                  {activeWriting.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleSpinWritingRoulette}
                className="inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#162447] hover:bg-[#1E3A8A] text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Spin writing task
              </button>
            </div>

            <div className="py-4 border-y border-[#DDE2EB] space-y-1">
              <span className="text-xs font-medium text-[#64748B]">Assigned board task</span>
              <p className="text-[15px] font-medium text-[#162447] leading-relaxed max-w-[68ch]">
                {activeWritingTask}
              </p>
            </div>

            <ExaminerLoopPanel
              itemId={activeWriting.id}
              subject={activeWriting.language}
              mode="writing"
              promptText={writingPrompt}
              copyButtonLabel="Copy writing examiner prompt"
              step1Subtitle="Grades CBSE format layout, formal tone, word economy, and grammar accuracy."
            />
          </section>

          <div className="exam-sheet divide-y divide-[#DDE2EB]">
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
                  className={`w-full px-4 sm:px-5 py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#EEF1F6]' : 'hover:bg-[#F7F8FA]'
                  }`}
                >
                  <span className="text-[14px] font-semibold text-[#162447]">{fmt.title}</span>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-xs text-[#64748B]">
                      {fmt.marks} marks, {fmt.wordLimit}
                    </span>
                    <StatusPill status={getDisplayStatus(fmt.id)} size="sm" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: GRAMMAR RULE CHECK */}
      {subTab === 'grammar' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {grammarList.map((unit) => {
              const active = unit.id === activeGrammar.id;
              const st = getDisplayStatus(unit.id);
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => setSelectedGrammarId(unit.id)}
                  className={`inline-flex items-center gap-2 rounded-[5px] px-3.5 py-2 text-[13px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#162447] text-white border-[#162447] font-semibold'
                      : 'bg-white text-[#162447] border-[#DDE2EB] hover:border-[#162447]/50 font-medium'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      st === 'mastered'
                        ? 'bg-[#166534]'
                        : st === 'weak'
                        ? 'bg-[#B91C1C]'
                        : st === 'recheck'
                        ? 'bg-[#A16207]'
                        : 'bg-[#94A3B8]'
                    }`}
                  />
                  {unit.title}
                </button>
              );
            })}
          </div>

          <section className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-9 sm:pr-8 sm:py-7 space-y-5">
            <div className="space-y-2 max-w-[68ch]">
              <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#64748B]">
                <span>
                  {language === 'English' ? 'English Communicative Grammar' : 'Hindi Course B Vyakaran'}
                </span>
                <StatusPill
                  status={getDisplayStatus(activeGrammar.id)}
                  score={getProgress(activeGrammar.id)?.lastScore}
                />
              </div>
              <h2 className="font-editorial text-[24px] font-semibold text-[#162447]">
                {activeGrammar.title}
              </h2>
              <p className="text-[14px] text-[#33415C] leading-relaxed">
                <span className="font-semibold text-[#162447]">Rules tested:</span>{' '}
                {activeGrammar.ruleFocus}
              </p>
            </div>

            <ExaminerLoopPanel
              itemId={activeGrammar.id}
              subject={activeGrammar.language}
              mode="grammar"
              promptText={grammarPrompt}
              copyButtonLabel="Copy rule-citation grammar prompt"
              step1Subtitle="Requires stating the exact grammatical rule for every answer so guesses never slip through."
            />
          </section>
        </div>
      )}
    </div>
  );
}
