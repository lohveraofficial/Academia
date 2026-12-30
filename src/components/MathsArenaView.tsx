import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Clock,
  PenLine,
  Shuffle,
  Square,
} from 'lucide-react';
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#8E8C84]">
            CBSE Class 10 Mathematics (Code 041) · Zero Formula-Inventing
          </p>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#141413]">
            Maths Variation Arena
          </h1>
        </div>

        <button
          type="button"
          onClick={handleShuffle}
          className="inline-flex items-center justify-center gap-2 rounded-[9px] bg-[#141413] hover:bg-[#2A2A27] hover:-translate-y-[0.5px] text-white px-4 py-2.5 text-[13px] font-semibold shadow-xs transition cursor-pointer shrink-0"
        >
          <Shuffle className="w-4 h-4" />
          Shuffle Chapter
        </button>
      </div>

      {/* Selected Chapter Active Arena */}
      <section ref={arenaRef} className="editorial-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8C84]">
              Chapter {activeChapter.chapterNumber} · {activeChapter.weightageHint}
            </span>
            <StatusPill status={status} score={progress?.bestScore} />
          </div>
          <div className="flex items-center gap-2">
            {progress?.status === 'mastered' && (
              <button
                type="button"
                onClick={() => toggleForceReCheck(activeChapter.id)}
                className={`inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  progress.forcedReCheck
                    ? 'bg-[#FEF5E7] border-[#F6DEB4] text-[#B45309]'
                    : 'bg-[#F8F7F4] border-[#E6E4DD] text-[#63625C] hover:text-[#141413]'
                }`}
              >
                <Clock className="w-3 h-3" />
                {progress.forcedReCheck ? 'Queued for Re-Check' : 'Queue Re-Check'}
              </button>
            )}
            <span className="font-mono text-[11px] text-[#8E8C84]">
              Best: {progress?.bestScore ?? 0}% · {progress?.attempts ?? 0} att.
            </span>
          </div>
        </div>

        <h2 className="font-display text-[22px] sm:text-[25px] font-bold tracking-[-0.02em] text-[#141413]">
          {activeChapter.title}
        </h2>

        {/* Key Recurring Archetypes Checklist */}
        <div className="rounded-[10px] bg-[#F8F7F4] border border-[#E6E4DD] p-4 space-y-2.5">
          <p className="font-mono text-[10.5px] font-bold tracking-[0.06em] uppercase text-[#8E8C84]">
            High-Frequency CBSE Archetypes Covered in This Stress-Test
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-[12.5px] text-[#141413]">
            {activeChapter.keyArchetypes.map((arch, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-[11px] text-[#8E8C84] mt-0.5">
                  0{idx + 1}.
                </span>
                <span className="leading-snug">{arch}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* MANDATORY PRE-FLIGHT PAPER GATE */}
        <div
          className={`rounded-[10px] border p-4 transition ${
            paperGateChecked
              ? 'bg-[#EAF5EE]/75 border-[#CFE7D8]'
              : 'bg-[#FEF5E7]/85 border-[#F6DEB4]'
          }`}
        >
          <button
            type="button"
            onClick={() => setPaperGateChecked((v) => !v)}
            className="w-full flex items-start gap-3 text-left cursor-pointer"
          >
            {paperGateChecked ? (
              <CheckSquare className="w-5 h-5 text-[#1F6E43] shrink-0 mt-0.5" />
            ) : (
              <Square className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="text-[13.5px] font-semibold text-[#141413]">
                I have practiced at least 10 sample-paper variations of this chapter on physical paper.
              </p>
              <p className="text-xs text-[#63625C] flex items-center gap-1.5">
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Solve on paper first. No inventing formulas in the exam—every variation must be seen at least twice before board day.
                </span>
              </p>
            </div>
          </button>
        </div>

        {/* Step 1 Copy Prompt (LOCKED until gate checked) + Step 2 JSON Paste */}
        <ExaminerLoopPanel
          itemId={activeChapter.id}
          subject="Maths"
          mode="maths_variation"
          promptText={promptText}
          copyButtonLabel="Copy Variation Stress-Test Prompt"
          step1Subtitle="Tests 6 distinct CBSE archetypes with strict step-marking penalties (Given/To Prove, formulas, units, final statements)."
          locked={!paperGateChecked}
          lockedMessage="Complete the Pre-Flight Paper Gate checkbox above to unlock the Variation Stress-Test Prompt."
        />

        {/* Chapter-Specific Logged Variation Traps */}
        {chapterTraps.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="font-mono text-[10.5px] font-bold tracking-[0.06em] uppercase text-[#B8251E] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Active Variation &amp; Step-Marking Traps for Ch {activeChapter.chapterNumber}
            </p>
            <div className="space-y-1.5">
              {chapterTraps.map((trap) => (
                <div
                  key={trap.id}
                  className="rounded-[8px] bg-[#FCECEB] border border-[#F5CFCB] px-3.5 py-2 text-xs text-[#141413]"
                >
                  {trap.text}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* All 14 CBSE Class 10 Maths Chapters Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] font-semibold text-[#141413]">
            All 14 CBSE Class 10 Chapters
          </h2>
          <span className="font-mono text-[11px] text-[#8E8C84]">
            Click any chapter to load into the Arena
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {MATHS_CHAPTERS.map((chap) => {
            const p = getProgress(chap.id);
            const st = getDisplayStatus(chap.id);
            const trapCount = state.mistakes.filter(
              (m) => m.itemId === chap.id && !m.fixed
            ).length;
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
                className={`editorial-card-interactive p-4 text-left space-y-3 cursor-pointer ${
                  isSelected ? 'ring-2 ring-[#141413] border-[#141413]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#8E8C84]">
                    CH {String(chap.chapterNumber).padStart(2, '0')}
                  </span>
                  <StatusPill status={st} size="sm" />
                </div>

                <p className="font-display text-[14px] font-semibold text-[#141413] leading-snug min-h-[40px]">
                  {chap.title}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-[#E6E4DD]/70 font-mono text-[11px] tabular-nums">
                  <span className="text-[#63625C]">
                    Best: <strong className="text-[#141413]">{p?.bestScore ?? 0}%</strong>
                  </span>
                  <span className={trapCount > 0 ? 'text-[#B8251E] font-semibold' : 'text-[#8E8C84]'}>
                    {trapCount > 0 ? `${trapCount} trap${trapCount > 1 ? 's' : ''}` : `${p?.attempts ?? 0} att.`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
