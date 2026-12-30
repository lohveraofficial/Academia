import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Shuffle } from 'lucide-react';
import { MATHS_CHAPTERS } from '../data/syllabus';
import { useAcademiaStore } from '../store/useAcademiaStore';
import { buildMathsVariationPrompt } from '../utils/promptBuilder';
import { ExaminerLoopPanel } from './ExaminerLoopPanel';
import { StatusPill } from './StatusPill';

interface MathsArenaViewProps {
  initialItemId?: string | null;
}

export function MathsArenaView({ initialItemId }: MathsArenaViewProps) {
  const { state, getProgress, getDisplayStatus, toggleForceReCheck } = useAcademiaStore();
  const [selectedId, setSelectedId] = useState<string>('math-ch06');
  const [paperGateChecked, setPaperGateChecked] = useState<boolean>(false);
  const arenaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialItemId && MATHS_CHAPTERS.some((c) => c.id === initialItemId)) {
      setSelectedId(initialItemId);
      setPaperGateChecked(false);
    }
  }, [initialItemId]);

  const activeChapter = useMemo(
    () => MATHS_CHAPTERS.find((c) => c.id === selectedId) ?? MATHS_CHAPTERS[0],
    [selectedId]
  );

  const progress = getProgress(activeChapter.id);
  const status = getDisplayStatus(activeChapter.id);

  const chapterTraps = useMemo(
    () => state.mistakes.filter((m) => m.itemId === activeChapter.id && !m.fixed),
    [state.mistakes, activeChapter.id]
  );

  const promptText = useMemo(() => buildMathsVariationPrompt(activeChapter), [activeChapter]);

  const handleShuffle = () => {
    const candidates = MATHS_CHAPTERS.filter((c) => c.id !== activeChapter.id);
    const weighted = candidates.flatMap((c) => {
      const st = getDisplayStatus(c.id);
      const w = st === 'weak' ? 5 : st === 'recheck' ? 4 : st === 'untouched' ? 3 : 1;
      return Array(w).fill(c);
    });
    const picked = weighted[Math.floor(Math.random() * weighted.length)];
    setSelectedId(picked.id);
    setPaperGateChecked(false);
  };

  return (
    <div className="space-y-8 sheet-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-editorial text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#162447] leading-tight">
            Mathematics (Code 041)
          </h1>
          <p className="text-[14px] text-[#33415C]">
            Practice every CBSE question archetype on paper first so you never invent steps in the exam hall.
          </p>
        </div>

        <button
          type="button"
          onClick={handleShuffle}
          className="inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#162447] hover:bg-[#1E3A8A] text-white px-4 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Shuffle className="w-4 h-4" />
          Shuffle chapter
        </button>
      </div>

      {/* Active Chapter Ruled Sheet */}
      <section ref={arenaRef} className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-9 sm:pr-8 sm:py-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#64748B]">
            <span className="font-medium text-[#162447]">Chapter {activeChapter.chapterNumber}</span>
            <span>{activeChapter.weightageHint.replace(' · ', ', ')}</span>
            <StatusPill status={status} score={progress?.bestScore} />
          </div>

          <div className="flex items-center gap-3">
            {progress?.status === 'mastered' && (
              <button
                type="button"
                onClick={() => toggleForceReCheck(activeChapter.id)}
                className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  progress.forcedReCheck
                    ? 'bg-[#FEFCE8] border-[#FDE68A] text-[#A16207]'
                    : 'bg-white border-[#DDE2EB] text-[#33415C] hover:border-[#162447]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {progress.forcedReCheck ? 'Queued for re-check' : 'Queue re-check'}
              </button>
            )}
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              Best {progress?.bestScore ?? 0}% ({progress?.attempts ?? 0} attempts)
            </span>
          </div>
        </div>

        <h2 className="font-editorial text-[24px] sm:text-[27px] font-semibold tracking-[-0.02em] text-[#162447] leading-snug">
          {activeChapter.title}
        </h2>

        {/* Key Board Archetypes (Unnumbered clean bullets — not a sequence) */}
        <div className="py-4 border-y border-[#DDE2EB] space-y-2.5">
          <h3 className="text-[13px] font-semibold text-[#162447]">
            Board question archetypes covered in this stress-test
          </h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-[13px] text-[#33415C] leading-snug">
            {activeChapter.keyArchetypes.map((arch, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#162447]/60 shrink-0" />
                <span>{arch}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Mandatory Pre-Flight Paper Gate (Native accessible checkbox) */}
        <label
          className={`flex items-start gap-3 rounded-[5px] border p-4 cursor-pointer select-none transition-colors ${
            paperGateChecked
              ? 'bg-[#F0FDF4] border-[#BBF7D0]'
              : 'bg-[#FEFCE8] border-[#FDE68A]'
          }`}
        >
          <input
            type="checkbox"
            checked={paperGateChecked}
            onChange={(e) => setPaperGateChecked(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-[#94A3B8] accent-[#166534] shrink-0 cursor-pointer"
          />
          <div className="space-y-1">
            <span className="block text-[13.5px] font-semibold text-[#162447]">
              I have practiced at least 10 sample-paper variations of this chapter on physical paper.
            </span>
            <span className="block text-xs text-[#33415C]">
              Solve on paper first. No inventing formulas in the exam—every variation must be seen at least twice before board day.
            </span>
          </div>
        </label>

        {/* Examiner Loop */}
        <ExaminerLoopPanel
          itemId={activeChapter.id}
          subject="Maths"
          mode="maths_variation"
          promptText={promptText}
          copyButtonLabel="Copy variation stress-test prompt"
          step1Subtitle="Tests 6 recurring CBSE archetypes and deducts presentation marks if you skip stating formulas, theorems, units, or Given/To Prove headings."
          locked={!paperGateChecked}
          lockedMessage="Check the physical paper confirmation above to unlock the stress-test prompt."
        />

        {/* Active Chapter Traps */}
        {chapterTraps.length > 0 && (
          <div className="pt-4 border-t border-[#DDE2EB] space-y-2">
            <h3 className="text-[13px] font-semibold text-[#B91C1C]">
              Active step-marking and variation traps in Chapter {activeChapter.chapterNumber}
            </h3>
            <ul className="space-y-1.5">
              {chapterTraps.map((trap) => (
                <li
                  key={trap.id}
                  className="rounded-[5px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2 text-[13px] text-[#162447]"
                >
                  {trap.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 14-Chapter Compact Register */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-editorial text-[20px] font-semibold text-[#162447]">
            All 14 chapters
          </h2>
          <span className="text-xs text-[#64748B]">Select a chapter to load it above</span>
        </div>

        <div className="exam-sheet divide-y divide-[#DDE2EB]">
          {MATHS_CHAPTERS.map((chap) => {
            const p = getProgress(chap.id);
            const st = getDisplayStatus(chap.id);
            const trapCount = state.mistakes.filter((m) => m.itemId === chap.id && !m.fixed).length;
            const isSelected = chap.id === activeChapter.id;

            return (
              <button
                key={chap.id}
                type="button"
                onClick={() => {
                  setSelectedId(chap.id);
                  setPaperGateChecked(false);
                  arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`w-full px-4 sm:px-5 py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#EEF1F6]' : 'hover:bg-[#F7F8FA]'
                }`}
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs text-[#64748B] w-7 shrink-0">
                    Ch {chap.chapterNumber}
                  </span>
                  <span className="text-[14px] font-semibold text-[#162447] truncate">
                    {chap.title}
                  </span>
                </div>

                <div className="flex items-center gap-4 shrink-0 pl-10 sm:pl-0">
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">
                    Best {p?.bestScore ?? 0}%
                  </span>
                  {trapCount > 0 && (
                    <span className="font-mono text-xs font-semibold text-[#B91C1C]">
                      {trapCount} trap{trapCount > 1 ? 's' : ''}
                    </span>
                  )}
                  <StatusPill status={st} size="sm" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
