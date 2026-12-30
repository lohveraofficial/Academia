import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Clock,
  Filter,
  FlaskConical,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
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
  pillar: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'conceptual',
    label: 'Conceptual Gaps',
    pillar: 'Knowledge Pillar',
    icon: FlaskConical,
  },
  {
    id: 'keyword',
    label: 'Missed NCERT Keywords',
    pillar: 'Presentation Pillar',
    icon: KeyRound,
  },
  {
    id: 'presentation',
    label: 'Question-Misreading & Presentation Traps',
    pillar: 'Presentation Pillar',
    icon: AlertTriangle,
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
    <div className="space-y-7">
      {/* Header */}
      <div className="space-y-1">
        <p className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#8E8C84]">
          Auto-Populated from Pasted JSON Results · Zero Manual Typing
        </p>
        <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#141413]">
          Mistake Vault &amp; Re-Check
        </h1>
      </div>

      {/* SECTION 1: 7–10 DAY RETENTION RE-CHECK QUEUE */}
      <section className="editorial-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#B45309]" />
              <h2 className="font-display text-[17px] font-semibold text-[#141413]">
                7–10 Day Retention Re-Check Queue
              </h2>
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FEF5E7] text-[#B45309] border border-[#F6DEB4] tabular-nums">
                {recheckQueueIds.length} due
              </span>
            </div>
            <p className="text-xs text-[#63625C]">
              Automatically surfaces mastered topics whose last test is 7+ days old. Pass 2 sharp trap questions (&gt;=80%) to refresh mastery, or demote back to Weak.
            </p>
          </div>

          {/* Dev / Instant Test Toggle: Simulate +7 Days */}
          <button
            type="button"
            onClick={toggleSimulateSevenDays}
            className={`inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-xs font-semibold transition cursor-pointer shrink-0 ${
              state.simulateSevenDays
                ? 'bg-[#FEF5E7] border-[#B45309] text-[#B45309]'
                : 'bg-[#F8F7F4] border-[#E6E4DD] text-[#63625C] hover:text-[#141413]'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${state.simulateSevenDays ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
            {state.simulateSevenDays ? 'Simulating +7 Days (ON)' : 'Simulate 7+ Days'}
          </button>
        </div>

        {recheckQueueIds.length === 0 ? (
          <div className="rounded-[10px] bg-[#EAF5EE] border border-[#CFE7D8] p-4 flex items-center gap-3 text-xs text-[#1F6E43]">
            <BookOpenCheck className="w-4 h-4 shrink-0" />
            <span>
              All mastered topics are fresh (&lt; 7 days old). Toggle <strong>Simulate 7+ Days</strong> above or queue any mastered item to test the 2-question Re-Check loop now.
            </span>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Queue Chips */}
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
                    className={`inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-[#FEF5E7]/70 text-[#92400E] border-[#F6DEB4] hover:border-[#B45309]'
                    }`}
                  >
                    <span className="truncate max-w-[240px]">{meta?.label ?? id}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        isSelected ? 'text-[#E6E4DD]' : 'text-[#B45309]'
                      }`}
                    >
                      {p?.forcedReCheck ? 'Queued' : daysSince(p?.lastTestedAt ?? null)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Re-Check Examiner Loop */}
            {selectedReCheckId && selectedReCheckMeta && (
              <div className="pt-2 border-t border-[#E6E4DD] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase text-[#8E8C84]">
                      Selected Retention Check · {selectedReCheckMeta.chapter}
                    </p>
                    <h3 className="font-display text-[17px] font-bold text-[#141413]">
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
                  copyButtonLabel="Copy 2-Question Retention Check Prompt"
                  step1Subtitle="Asks 2 surgical board-level trap questions. >= 80% refreshes your mastery timestamp; < 80% immediately moves it back to Weak."
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 2: 3-VIEW FILTERABLE MISTAKE VAULT */}
      <section className="space-y-4">
        {/* Category Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {CATEGORY_TABS.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            const count = categoryCounts[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`editorial-card-interactive p-4 text-left flex items-center justify-between gap-3 cursor-pointer ${
                  active ? 'ring-2 ring-[#141413] border-[#141413]' : ''
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-[0.04em] text-[#8E8C84]">
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.pillar}</span>
                  </div>
                  <p className="font-display text-[13.5px] font-semibold text-[#141413] leading-snug">
                    {cat.label}
                  </p>
                </div>
                <span
                  className={`font-mono text-sm font-bold px-2.5 py-1 rounded-full tabular-nums shrink-0 ${
                    count > 0
                      ? 'bg-[#FCECEB] text-[#B8251E]'
                      : 'bg-[#EAF5EE] text-[#1F6E43]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subject Filter Bar + Show Fixed Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs text-[#8E8C84] mr-1">
              <Filter className="w-3.5 h-3.5" /> Subject:
            </span>
            {SUBJECT_FILTERS.map((subj) => {
              const active = subjectFilter === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition cursor-pointer ${
                    active
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white text-[#63625C] border-[#E6E4DD] hover:border-[#141413]/30'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#63625C] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showFixed}
              onChange={(e) => setShowFixed(e.target.checked)}
              className="rounded border-[#D2CFC4] accent-[#141413]"
            />
            Show Fixed / Reviewed
          </label>
        </div>

        {/* Mistake Entries List */}
        {filteredMistakes.length === 0 ? (
          <div className="editorial-card p-8 text-center space-y-2">
            <CheckCircle2 className="w-7 h-7 text-[#1F6E43] mx-auto" />
            <p className="font-display text-[15px] font-semibold text-[#141413]">
              Zero open mistakes in this bucket
            </p>
            <p className="text-xs text-[#63625C]">
              Whenever you paste a result JSON with gaps, missed NCERT keywords, or presentation traps, they appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredMistakes.map((entry) => (
              <div
                key={entry.id}
                className={`editorial-card p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition ${
                  entry.fixed ? 'opacity-65 bg-[#F8F7F4]' : ''
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] font-bold uppercase px-2 py-0.5 rounded bg-[#F2F0EA] text-[#141413] border border-[#E6E4DD]">
                      {entry.subject}
                    </span>
                    <span className="text-xs font-medium text-[#63625C] truncate">
                      {entry.itemLabel}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#8E8C84]">
                      · {daysSince(entry.loggedAt)}
                    </span>
                  </div>
                  <p
                    className={`text-[13.5px] leading-relaxed ${
                      entry.fixed ? 'line-through text-[#63625C]' : 'text-[#141413]'
                    }`}
                  >
                    {entry.text}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleMistakeFixed(entry.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[7px] border px-3 py-1.5 text-xs font-semibold transition shrink-0 cursor-pointer ${
                    entry.fixed
                      ? 'bg-[#EAF5EE] border-[#CFE7D8] text-[#1F6E43]'
                      : 'bg-white border-[#E6E4DD] text-[#141413] hover:border-[#1F6E43] hover:text-[#1F6E43]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {entry.fixed ? 'Fixed / Reviewed' : 'Mark Fixed'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
