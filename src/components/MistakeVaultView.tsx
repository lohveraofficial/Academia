import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { getItemMetaById } from '../data/syllabus';
import { useAcademiaStore } from '../store/useAcademiaStore';
import type { MistakeCategory, SubjectKey } from '../types/academia';
import { buildReCheckPrompt } from '../utils/promptBuilder';
import { ExaminerLoopPanel } from './ExaminerLoopPanel';
import { StatusPill } from './StatusPill';

const SUBJECT_FILTERS: Array<'All' | SubjectKey> = [
  'All',
  'Science',
  'SST',
  'Maths',
  'English',
  'Hindi',
  'IT',
];

const CATEGORY_TABS: Array<{
  id: MistakeCategory;
  label: string;
  helper: string;
}> = [
  {
    id: 'conceptual',
    label: 'Concept gaps',
    helper: 'Knowledge pillar',
  },
  {
    id: 'keyword',
    label: 'Missed NCERT keywords',
    helper: 'Marking scheme',
  },
  {
    id: 'presentation',
    label: 'Question misreading & steps',
    helper: 'Presentation pillar',
  },
];

export function MistakeVaultView() {
  const {
    state,
    getProgress,
    toggleMistakeFixed,
    toggleSimulateSevenDays,
    recheckQueueIds,
  } = useAcademiaStore();

  const [activeCategory, setActiveCategory] = useState<MistakeCategory>('presentation');
  const [subjectFilter, setSubjectFilter] = useState<'All' | SubjectKey>('All');
  const [showFixed, setShowFixed] = useState<boolean>(false);
  const [activeReCheckId, setActiveReCheckId] = useState<string | null>(null);

  const selectedReCheckId = useMemo(() => {
    if (activeReCheckId && recheckQueueIds.includes(activeReCheckId)) return activeReCheckId;
    return recheckQueueIds[0] ?? null;
  }, [activeReCheckId, recheckQueueIds]);

  const selectedReCheckMeta = selectedReCheckId ? getItemMetaById(selectedReCheckId) : undefined;

  const recheckPrompt = useMemo(() => {
    if (!selectedReCheckId || !selectedReCheckMeta) return '';
    return buildReCheckPrompt(
      selectedReCheckId,
      selectedReCheckMeta.subject,
      selectedReCheckMeta.label,
      selectedReCheckMeta.chapter
    );
  }, [selectedReCheckId, selectedReCheckMeta]);

  const categoryCounts = useMemo(() => {
    const counts: Record<MistakeCategory, number> = {
      conceptual: 0,
      keyword: 0,
      presentation: 0,
    };
    for (const m of state.mistakes) {
      if (!m.fixed && (subjectFilter === 'All' || m.subject === subjectFilter)) {
        counts[m.category]++;
      }
    }
    return counts;
  }, [state.mistakes, subjectFilter]);

  const filteredMistakes = useMemo(() => {
    return state.mistakes.filter((m) => {
      if (m.category !== activeCategory) return false;
      if (subjectFilter !== 'All' && m.subject !== subjectFilter) return false;
      if (!showFixed && m.fixed) return false;
      return true;
    });
  }, [state.mistakes, activeCategory, subjectFilter, showFixed]);

  const daysSince = (iso: string | null): string => {
    if (!iso) return '—';
    const d = Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
    if (d <= 0) return 'Today';
    return `${d}d ago`;
  };

  return (
    <div className="space-y-9 sheet-enter">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="font-editorial text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#162447] leading-tight">
          Mistake ledger &amp; re-check queue
        </h1>
        <p className="text-[14px] text-[#33415C]">
          Filled automatically from every examiner result you save. Review red-ink notes before board papers and re-test older mastered topics every 7 days.
        </p>
      </div>

      {/* SECTION 1: 7-DAY RETENTION RE-CHECK QUEUE */}
      <section className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-9 sm:pr-8 sm:py-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#A16207]" />
              <h2 className="font-editorial text-[21px] font-semibold text-[#162447]">
                7-day retention re-check
              </h2>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-[4px] bg-[#FEFCE8] text-[#A16207] tabular-nums">
                {recheckQueueIds.length} due
              </span>
            </div>
            <p className="text-[13px] text-[#33415C] max-w-[66ch]">
              Mastered topics tested 7 or more days ago appear here. Score 80% or higher on 2 quick trap questions to keep them mastered; below 80% moves them back to revision.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleSimulateSevenDays}
            className={`inline-flex items-center gap-2 rounded-[5px] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              state.simulateSevenDays
                ? 'bg-[#FEFCE8] border-[#A16207] text-[#A16207]'
                : 'bg-white border-[#DDE2EB] text-[#33415C] hover:border-[#162447]'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {state.simulateSevenDays ? 'Simulating +7 days (on)' : 'Simulate +7 days'}
          </button>
        </div>

        {recheckQueueIds.length === 0 ? (
          <div className="rounded-[5px] bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-[13px] text-[#166534]">
            Every mastered topic was tested within the last 7 days. Turn on <strong>Simulate +7 days</strong> above if you want to preview the 2-question check right now.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {recheckQueueIds.map((id) => {
                const meta = getItemMetaById(id);
                const p = getProgress(id);
                const isSelected = id === selectedReCheckId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveReCheckId(id)}
                    className={`inline-flex items-center gap-2 rounded-[5px] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#162447] text-white border-[#162447]'
                        : 'bg-[#FEFCE8] text-[#854D0E] border-[#FDE68A] hover:border-[#A16207]'
                    }`}
                  >
                    <span className="truncate max-w-[230px]">{meta?.label ?? id}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        isSelected ? 'text-white/75' : 'text-[#A16207]'
                      }`}
                    >
                      {p?.forcedReCheck ? 'Queued' : daysSince(p?.lastTestedAt ?? null)}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedReCheckId && selectedReCheckMeta && (
              <div className="pt-4 border-t border-[#DDE2EB] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#64748B]">{selectedReCheckMeta.chapter}</p>
                    <h3 className="font-editorial text-[19px] font-semibold text-[#162447]">
                      {selectedReCheckMeta.label}
                    </h3>
                  </div>
                  <StatusPill status="recheck" score={getProgress(selectedReCheckId)?.lastScore} />
                </div>

                <ExaminerLoopPanel
                  itemId={selectedReCheckId}
                  subject={selectedReCheckMeta.subject}
                  mode="recheck"
                  promptText={recheckPrompt}
                  copyButtonLabel="Copy 2-question retention check prompt"
                  step1Subtitle="Asks 2 surgical trap questions. Scoring 80%+ refreshes your mastery date; below 80% moves the topic back to revision."
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 2: RED-INK MISTAKE LEDGER */}
      <section className="space-y-4">
        <div className="flex flex-nowrap overflow-x-auto gap-6 border-b border-[#DDE2EB]">
          {CATEGORY_TABS.map((cat) => {
            const active = activeCategory === cat.id;
            const count = categoryCounts[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`pb-3 text-left border-b-2 -mb-[1px] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#162447] text-[#162447] font-semibold'
                    : 'border-transparent text-[#64748B] hover:text-[#162447] font-medium'
                }`}
              >
                <span className="text-[14px]">{cat.label}</span>
                <span
                  className={`font-mono text-xs px-1.5 py-0.5 rounded-[4px] tabular-nums ${
                    count > 0 ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#F0FDF4] text-[#166534]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subject filter + Show reviewed toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {SUBJECT_FILTERS.map((subj) => {
              const active = subjectFilter === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`rounded-[5px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#162447] text-white'
                      : 'bg-white text-[#33415C] border border-[#DDE2EB] hover:border-[#162447]/50'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#33415C] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showFixed}
              onChange={(e) => setShowFixed(e.target.checked)}
              className="rounded border-[#94A3B8] accent-[#162447]"
            />
            Show reviewed items
          </label>
        </div>

        {/* Ledger Rows */}
        {filteredMistakes.length === 0 ? (
          <div className="exam-sheet p-7 text-center space-y-1.5">
            <CheckCircle2 className="w-6 h-6 text-[#166534] mx-auto" />
            <p className="font-editorial text-[18px] font-semibold text-[#162447]">
              Nothing open in this bucket
            </p>
            <p className="text-[13px] text-[#64748B]">
              Any gaps, missed NCERT keywords, or misreading traps in saved JSON results appear here automatically.
            </p>
          </div>
        ) : (
          <div className="exam-sheet divide-y divide-[#DDE2EB]">
            {filteredMistakes.map((entry) => (
              <div
                key={entry.id}
                className={`px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  entry.fixed ? 'bg-[#F7F8FA] opacity-70' : ''
                }`}
              >
                <div className="space-y-1 min-w-0 max-w-[68ch]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#162447]">{entry.subject}</span>
                    <span className="truncate">{entry.itemLabel}</span>
                    <span className="font-mono text-[11px]">{daysSince(entry.loggedAt)}</span>
                  </div>
                  <p
                    className={`text-[14px] leading-relaxed ${
                      entry.fixed ? 'line-through text-[#64748B]' : 'text-[#162447]'
                    }`}
                  >
                    {entry.text}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleMistakeFixed(entry.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[5px] border px-3 py-1.5 text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                    entry.fixed
                      ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                      : 'bg-white border-[#C2CAD8] text-[#162447] hover:border-[#166534] hover:text-[#166534]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {entry.fixed ? 'Reviewed' : 'Mark reviewed'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
