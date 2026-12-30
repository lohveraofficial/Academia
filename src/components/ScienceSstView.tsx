import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Clock, Shuffle } from 'lucide-react';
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

  const activeSubtopic: SubtopicItem = useMemo(() => {
    const exact = filteredSubtopics.find((s) => s.id === activeSubtopicId);
    return exact ?? filteredSubtopics[0] ?? ALL_SCIENCE_SST_SUBTOPICS[0];
  }, [filteredSubtopics, activeSubtopicId]);

  const groupedChapters = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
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
    const counts: Record<string, { mastered: number; total: number }> = {};
    for (const d of DISCIPLINES) {
      const list =
        d === 'All'
          ? ALL_SCIENCE_SST_SUBTOPICS
          : ALL_SCIENCE_SST_SUBTOPICS.filter((s) => s.discipline === d);
      counts[d] = {
        total: list.length,
        mastered: list.filter((s) => getDisplayStatus(s.id) === 'mastered').length,
      };
    }
    return counts;
  }, [getDisplayStatus]);

  return (
    <div className="space-y-8 sheet-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-editorial text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#162447] leading-tight">
            Science &amp; Social Science
          </h1>
          <p className="text-[14px] text-[#33415C]">
            Focus on one NCERT subtopic at a time. Weak and untested topics are drawn first.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRollTarget}
          className="inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#162447] hover:bg-[#1E3A8A] text-white px-4 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Shuffle className="w-4 h-4" />
          Draw next topic
        </button>
      </div>

      {/* Discipline Filter Strip */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#DDE2EB] pb-3">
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
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-[13px] transition-colors cursor-pointer ${
                active
                  ? 'bg-[#162447] text-white font-semibold'
                  : 'text-[#33415C] hover:bg-[#EEF1F6] font-medium'
              }`}
            >
              <span>{disc}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active ? 'text-white/75' : 'text-[#64748B]'
                }`}
              >
                {stats.mastered}/{stats.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* ACTIVE EXAMINATION SHEET (Single Subtopic) */}
      <section ref={targetCardRef} className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-9 sm:pr-8 sm:py-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#64748B]">
            <span className="font-medium text-[#162447]">{activeSubtopic.discipline}</span>
            <span>Chapter {activeSubtopic.chapterNumber}, {activeSubtopic.chapterTitle}</span>
            <StatusPill status={status} score={progress?.lastScore} />
          </div>

          {progress?.status === 'mastered' && (
            <button
              type="button"
              onClick={() => toggleForceReCheck(activeSubtopic.id)}
              className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                progress.forcedReCheck
                  ? 'bg-[#FEFCE8] border-[#FDE68A] text-[#A16207]'
                  : 'bg-white border-[#DDE2EB] text-[#33415C] hover:border-[#162447]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {progress.forcedReCheck ? 'Queued for re-check' : 'Queue for re-check'}
            </button>
          )}
        </div>

        <div className="space-y-2 max-w-[68ch]">
          <h2 className="font-editorial text-[24px] sm:text-[27px] font-semibold tracking-[-0.02em] text-[#162447] leading-snug">
            {activeSubtopic.title}
          </h2>
          <p className="text-[14px] text-[#33415C] leading-relaxed">
            <span className="font-semibold text-[#162447]">NCERT focus:</span>{' '}
            {activeSubtopic.ncertFocus}
          </p>
        </div>

        {progress && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[5px] bg-[#F7F8FA] px-4 py-2.5 text-[13px]">
            <span className="text-[#162447]">
              <span className="font-medium text-[#64748B] mr-1.5">Last examiner note:</span>
              {progress.lastExaminerNote ?? 'Keep answers aligned to NCERT terms.'}
            </span>
            <span className="font-mono text-xs text-[#64748B] shrink-0">
              Knowledge {progress.lastKnowledgePercent ?? progress.lastScore}% / Presentation{' '}
              {progress.lastPresentationPercent ?? progress.lastScore}%
            </span>
          </div>
        )}

        <StudyTimer resetKey={activeSubtopic.id} />

        <ExaminerLoopPanel
          itemId={activeSubtopic.id}
          subject={activeSubtopic.subject}
          mode="subtopic"
          promptText={promptText}
          onResultSaved={() => setPromptRollNext(true)}
        />

        {promptRollNext && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[5px] bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-[13px] text-[#166534]">
            <span>Progress and mistake ledger updated. Draw your next topic whenever you are ready.</span>
            <button
              type="button"
              onClick={handleRollTarget}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#162447] text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-[#1E3A8A] transition-colors cursor-pointer shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Draw next topic
            </button>
          </div>
        )}
      </section>

      {/* SYLLABUS REGISTER (Collapsible chapter accordion) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-[20px] font-semibold text-[#162447]">
            Chapter syllabus ({selectedDiscipline})
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#166534]" /> Mastered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#B91C1C]" /> Needs work
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#A16207]" /> Re-check
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#94A3B8]" /> Not tested
            </span>
          </div>
        </div>

        <div className="exam-sheet divide-y divide-[#DDE2EB]">
          {groupedChapters.map((chap) => {
            const isOpen =
              expandedChapters[chap.key] ?? chap.items.some((i) => i.id === activeSubtopic.id);
            const chapMastered = chap.items.filter((i) => getDisplayStatus(i.id) === 'mastered').length;
            const chapWeak = chap.items.filter((i) => getDisplayStatus(i.id) === 'weak').length;

            return (
              <div key={chap.key}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedChapters((prev) => ({ ...prev, [chap.key]: !isOpen }))
                  }
                  className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
                    )}
                    <span className="text-xs font-medium text-[#64748B] shrink-0">
                      {chap.discipline} Ch {chap.chapterNumber}
                    </span>
                    <span className="text-[14px] font-semibold text-[#162447] truncate">
                      {chap.chapterTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                    {chapWeak > 0 && (
                      <span className="text-[#B91C1C] font-semibold">{chapWeak} weak</span>
                    )}
                    <span className="text-[#64748B]">
                      {chapMastered}/{chap.items.length}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-4 pt-1 flex flex-wrap gap-2 bg-[#F7F8FA]/60">
                    {chap.items.map((sub) => {
                      const st = getDisplayStatus(sub.id);
                      const isSelected = sub.id === activeSubtopic.id;
                      const styleByStatus =
                        st === 'mastered'
                          ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                          : st === 'weak'
                          ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                          : st === 'recheck'
                          ? 'bg-[#FEFCE8] text-[#A16207] border-[#FDE68A]'
                          : 'bg-white text-[#33415C] border-[#DDE2EB]';

                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setActiveSubtopicId(sub.id);
                            setPromptRollNext(false);
                            targetCardRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'start',
                            });
                          }}
                          className={`inline-flex items-center gap-2 rounded-[5px] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${styleByStatus} ${
                            isSelected ? 'ring-2 ring-[#162447] ring-offset-1' : 'hover:border-[#162447]/50'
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
