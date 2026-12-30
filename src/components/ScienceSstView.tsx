import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Dices,
  Layers,
  Sparkles,
} from 'lucide-react';
import { ALL_SCIENCE_SST_SUBTOPICS } from '../data/syllabus';
import { useAcademiaStore } from '../store/useAcademiaStore';
import type { Discipline, SubtopicItem } from '../types/academia';
import { buildSubtopicPrompt } from '../utils/promptBuilder';
import { ExaminerLoopPanel } from './ExaminerLoopPanel';
import { StatusPill } from './StatusPill';
import { StudyTimer } from './StudyTimer';

const DISCIPLINES: Array<'All' | Discipline> = [
  'All',
  'Physics',
  'Chemistry',
  'Biology',
  'History',
  'Geography',
  'Civics',
  'Economics',
];

interface ScienceSstViewProps {
  initialItemId?: string | null;
  initialDiscipline?: string | null;
}

export function ScienceSstView({ initialItemId, initialDiscipline }: ScienceSstViewProps) {
  const { getProgress, getDisplayStatus, toggleForceReCheck } = useAcademiaStore();
  const [selectedDiscipline, setSelectedDiscipline] = useState<'All' | Discipline>('All');
  const [activeSubtopicId, setActiveSubtopicId] = useState<string>('sci-ch9-04');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [promptRollNext, setPromptRollNext] = useState(false);
  const targetCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialItemId) {
      const found = ALL_SCIENCE_SST_SUBTOPICS.find((s) => s.id === initialItemId);
      if (found) {
        setSelectedDiscipline(found.discipline);
        setActiveSubtopicId(found.id);
        return;
      }
    }
    if (initialDiscipline && DISCIPLINES.includes(initialDiscipline as Discipline)) {
      setSelectedDiscipline(initialDiscipline as Discipline);
    }
  }, [initialItemId, initialDiscipline]);

  const filteredSubtopics = useMemo(() => {
    if (selectedDiscipline === 'All') return ALL_SCIENCE_SST_SUBTOPICS;
    return ALL_SCIENCE_SST_SUBTOPICS.filter((s) => s.discipline === selectedDiscipline);
  }, [selectedDiscipline]);

  // Ensure active subtopic stays valid when filter changes
  const activeSubtopic: SubtopicItem = useMemo(() => {
    const exact = filteredSubtopics.find((s) => s.id === activeSubtopicId);
    if (exact) return exact;
    return filteredSubtopics[0] ?? ALL_SCIENCE_SST_SUBTOPICS[0];
  }, [filteredSubtopics, activeSubtopicId]);

  // Group filtered subtopics by chapter for the Syllabus Heatmap accordion
  const groupedChapters = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        subject: 'Science' | 'SST';
        discipline: Discipline;
        chapterNumber: number;
        chapterTitle: string;
        items: SubtopicItem[];
      }
    >();
    for (const s of filteredSubtopics) {
      const key = `${s.discipline}-ch${s.chapterNumber}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          subject: s.subject,
          discipline: s.discipline,
          chapterNumber: s.chapterNumber,
          chapterTitle: s.chapterTitle,
          items: [],
        });
      }
      map.get(key)!.items.push(s);
    }
    return Array.from(map.values());
  }, [filteredSubtopics]);

  // Weighted randomizer: Weak (5x) > Re-Check (4x) > Untouched (3x) > Mastered (1x)
  const handleRollTarget = () => {
    const pool = filteredSubtopics.filter((s) => s.id !== activeSubtopic.id);
    if (pool.length === 0) return;

    const weighted: SubtopicItem[] = [];
    for (const item of pool) {
      const st = getDisplayStatus(item.id);
      const weight = st === 'weak' ? 5 : st === 'recheck' ? 4 : st === 'untouched' ? 3 : 1;
      for (let i = 0; i < weight; i++) weighted.push(item);
    }
    const picked = weighted[Math.floor(Math.random() * weighted.length)];
    setActiveSubtopicId(picked.id);
    setPromptRollNext(false);
  };

  const progress = getProgress(activeSubtopic.id);
  const status = getDisplayStatus(activeSubtopic.id);
  const promptText = useMemo(() => buildSubtopicPrompt(activeSubtopic), [activeSubtopic]);

  const disciplineCounts = useMemo(() => {
    const counts: Record<string, { mastered: number; weak: number; total: number }> = {};
    for (const d of DISCIPLINES) {
      const list = d === 'All' ? ALL_SCIENCE_SST_SUBTOPICS : ALL_SCIENCE_SST_SUBTOPICS.filter((s) => s.discipline === d);
      counts[d] = {
        total: list.length,
        mastered: list.filter((s) => getDisplayStatus(s.id) === 'mastered').length,
        weak: list.filter((s) => getDisplayStatus(s.id) === 'weak').length,
      };
    }
    return counts;
  }, [getDisplayStatus]);

  return (
    <div className="space-y-6">
      {/* Header + Roll 1 Target */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#8E8C84]">
            Anti-Overwhelm Study Engine · 1 Atomic Subtopic at a Time
          </p>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#141413]">
            Science &amp; SST Engine
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRollTarget}
          className="inline-flex items-center justify-center gap-2 rounded-[9px] bg-[#141413] hover:bg-[#2A2A27] hover:-translate-y-[0.5px] text-white px-4 py-2.5 text-[13px] font-semibold shadow-xs transition cursor-pointer shrink-0"
        >
          <Dices className="w-4 h-4" />
          Roll 1 Target
        </button>
      </div>

      {/* Discipline Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {DISCIPLINES.map((disc) => {
          const active = selectedDiscipline === disc;
          const stats = disciplineCounts[disc];
          return (
            <button
              key={disc}
              type="button"
              onClick={() => {
                setSelectedDiscipline(disc);
                setPromptRollNext(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
                active
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#63625C] border-[#E6E4DD] hover:border-[#141413]/30 hover:text-[#141413]'
              }`}
            >
              <span>{disc}</span>
              <span
                className={`font-mono text-[10.5px] tabular-nums ${
                  active ? 'text-[#E6E4DD]' : 'text-[#8E8C84]'
                }`}
              >
                {stats.mastered}/{stats.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* FOCUSED TARGET CARD (Single Subtopic — Zero Overwhelm) */}
      <section ref={targetCardRef} className="editorial-card p-5 sm:p-7 space-y-5">
        {/* Top Meta Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8C84]">
              {activeSubtopic.discipline} · Ch {activeSubtopic.chapterNumber} · {activeSubtopic.chapterTitle}
            </span>
            <StatusPill status={status} score={progress?.lastScore} />
          </div>

          <div className="flex items-center gap-2">
            {progress?.status === 'mastered' && (
              <button
                type="button"
                onClick={() => toggleForceReCheck(activeSubtopic.id)}
                className={`inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  progress.forcedReCheck
                    ? 'bg-[#FEF5E7] border-[#F6DEB4] text-[#B45309]'
                    : 'bg-[#F8F7F4] border-[#E6E4DD] text-[#63625C] hover:text-[#141413]'
                }`}
              >
                <Clock className="w-3 h-3" />
                {progress.forcedReCheck ? 'Queued for Re-Check' : 'Queue for Re-Check'}
              </button>
            )}
            <span className="font-mono text-[11px] text-[#8E8C84]">
              ID: {activeSubtopic.id}
            </span>
          </div>
        </div>

        {/* Subtopic Title & NCERT Focus */}
        <div className="space-y-2">
          <h2 className="font-display text-[21px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#141413] leading-snug">
            {activeSubtopic.title}
          </h2>
          <p className="text-[13px] text-[#63625C] leading-relaxed">
            <span className="font-semibold text-[#141413]">NCERT High-Yield Focus:</span>{' '}
            {activeSubtopic.ncertFocus}
          </p>
        </div>

        {/* Last Examiner Note / Two-Pillar Telemetry if previously tested */}
        {progress && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[9px] bg-[#F8F7F4] border border-[#E6E4DD] px-4 py-2.5 text-xs">
            <div className="text-[#141413]">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.04em] text-[#8E8C84] mr-2">
                Last Examiner Note:
              </span>
              <span>{progress.lastExaminerNote ?? 'Keep every answer aligned to NCERT keywords.'}</span>
            </div>
            <div className="font-mono text-[11px] text-[#63625C] shrink-0 flex items-center gap-2.5">
              <span>Knowledge {progress.lastKnowledgePercent ?? progress.lastScore}%</span>
              <span>·</span>
              <span>Presentation {progress.lastPresentationPercent ?? progress.lastScore}%</span>
              <span>·</span>
              <span>{progress.attempts} att.</span>
            </div>
          </div>
        )}

        {/* Optional 25-Minute Study Timer + Skip to Test */}
        <StudyTimer resetKey={activeSubtopic.id} />

        {/* Step 1 Copy Prompt + Step 2 Paste Result JSON */}
        <ExaminerLoopPanel
          itemId={activeSubtopic.id}
          subject={activeSubtopic.subject}
          mode="subtopic"
          promptText={promptText}
          onResultSaved={() => setPromptRollNext(true)}
        />

        {promptRollNext && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[9px] bg-[#EAF5EE] border border-[#CFE7D8] px-4 py-3">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#1F6E43]">
              <Sparkles className="w-4 h-4 shrink-0" />
              Mastery map &amp; Mistake Vault updated. Ready to roll your next atomic subtopic?
            </span>
            <button
              type="button"
              onClick={handleRollTarget}
              className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#141413] text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-[#2A2A27] transition cursor-pointer shrink-0"
            >
              <Dices className="w-3.5 h-3.5" />
              Roll Next Target
            </button>
          </div>
        )}
      </section>

      {/* SYLLABUS HEATMAP (Below the Fold — Collapsible Chapter Accordion) */}
      <section className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#63625C]" />
            <h2 className="font-display text-[17px] font-semibold text-[#141413]">
              Syllabus Heatmap ({selectedDiscipline})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#63625C]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#1F6E43]" /> Mastered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#B8251E]" /> Weak
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#B45309]" /> Re-Check
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#94A3B8]" /> Untouched
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {groupedChapters.map((chap) => {
            const isOpen =
              expandedChapters[chap.key] ??
              chap.items.some((i) => i.id === activeSubtopic.id);
            const chapMastered = chap.items.filter((i) => getDisplayStatus(i.id) === 'mastered').length;
            const chapWeak = chap.items.filter((i) => getDisplayStatus(i.id) === 'weak').length;

            return (
              <div key={chap.key} className="editorial-card overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedChapters((prev) => ({ ...prev, [chap.key]: !isOpen }))
                  }
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F8F7F4]/70 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#8E8C84] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#8E8C84] shrink-0" />
                    )}
                    <span className="font-mono text-[10.5px] font-semibold uppercase text-[#8E8C84] shrink-0">
                      {chap.discipline} · Ch {chap.chapterNumber}
                    </span>
                    <span className="text-[13.5px] font-semibold text-[#141413] truncate">
                      {chap.chapterTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono text-[11px] tabular-nums">
                    {chapWeak > 0 && (
                      <span className="text-[#B8251E] font-semibold">{chapWeak} weak</span>
                    )}
                    <span className="text-[#63625C]">
                      {chapMastered}/{chap.items.length}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 border-t border-[#E6E4DD]/60 flex flex-wrap gap-2">
                    {chap.items.map((sub) => {
                      const st = getDisplayStatus(sub.id);
                      const isSelected = sub.id === activeSubtopic.id;
                      const styleByStatus =
                        st === 'mastered'
                          ? 'bg-[#EAF5EE] text-[#1F6E43] border-[#CFE7D8] hover:border-[#1F6E43]'
                          : st === 'weak'
                          ? 'bg-[#FCECEB] text-[#B8251E] border-[#F5CFCB] hover:border-[#B8251E]'
                          : st === 'recheck'
                          ? 'bg-[#FEF5E7] text-[#B45309] border-[#F6DEB4] hover:border-[#B45309]'
                          : 'bg-[#F8F7F4] text-[#475569] border-[#E6E4DD] hover:border-[#141413]/40';

                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setActiveSubtopicId(sub.id);
                            setPromptRollNext(false);
                            targetCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className={`inline-flex items-center gap-2 rounded-[8px] border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${styleByStatus} ${
                            isSelected ? 'ring-2 ring-[#141413] ring-offset-1' : ''
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                          <span>{sub.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
