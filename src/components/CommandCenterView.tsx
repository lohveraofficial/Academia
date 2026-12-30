import { ArrowRight, CheckCircle2, Clock, Flame, ShieldAlert } from 'lucide-react';
import {
  ALL_SCIENCE_SST_SUBTOPICS,
  GRAMMAR_UNITS,
  IT_UNITS,
  LANGUAGE_LITERATURE,
  MATHS_CHAPTERS,
  SCIENCE_SUBTOPICS,
  SST_SUBTOPICS,
  WRITING_FORMATS,
} from '../data/syllabus';
import { useAcademiaStore } from '../store/useAcademiaStore';
import type { NextDrillTarget, SubjectKey, TabId } from '../types/academia';
import { StatusPill } from './StatusPill';

interface CommandCenterViewProps {
  onNavigateTab: (tab: TabId, options?: { itemId?: string; discipline?: string; language?: 'English' | 'Hindi' }) => void;
  onStartNextDrill: (target: NextDrillTarget) => void;
}

export function CommandCenterView({ onNavigateTab, onStartNextDrill }: CommandCenterViewProps) {
  const { state, getDisplayStatus, getHighestPriorityDrill, recheckQueueIds } = useAcademiaStore();

  const nextTarget = getHighestPriorityDrill();

  // Compute aggregate stats
  const countMastered = (ids: string[]) =>
    ids.filter((id) => state.progress[id]?.status === 'mastered').length;
  const countWeak = (ids: string[]) =>
    ids.filter((id) => state.progress[id]?.status === 'weak').length;

  const sciIds = SCIENCE_SUBTOPICS.map((s) => s.id);
  const sstIds = SST_SUBTOPICS.map((s) => s.id);
  const allSubtopicIds = ALL_SCIENCE_SST_SUBTOPICS.map((s) => s.id);
  const mathsIds = MATHS_CHAPTERS.map((m) => m.id);
  const engIds = [
    ...LANGUAGE_LITERATURE.filter((l) => l.language === 'English').map((l) => l.id),
    ...WRITING_FORMATS.filter((w) => w.language === 'English').map((w) => w.id),
    ...GRAMMAR_UNITS.filter((g) => g.language === 'English').map((g) => g.id),
  ];
  const hinIds = [
    ...LANGUAGE_LITERATURE.filter((l) => l.language === 'Hindi').map((l) => l.id),
    ...WRITING_FORMATS.filter((w) => w.language === 'Hindi').map((w) => w.id),
    ...GRAMMAR_UNITS.filter((g) => g.language === 'Hindi').map((g) => g.id),
  ];
  const itIds = IT_UNITS.map((u) => u.id);
  const itTechIds = IT_UNITS.filter((u) => u.category === 'technical').map((u) => u.id);

  const subtopicsMastered = countMastered(allSubtopicIds);
  const mathsMastered = countMastered(mathsIds);
  const mathsWeak = countWeak(mathsIds);
  const langDrillsLogged = [...engIds, ...hinIds].reduce(
    (sum, id) => sum + (state.progress[id]?.attempts ?? 0),
    0
  );
  const itMastered = countMastered(itIds);
  const itReadinessPct = Math.round((itMastered / itIds.length) * 100);
  const itTechMastered = countMastered(itTechIds);

  const subjectCards: Array<{
    key: SubjectKey;
    title: string;
    code: string;
    mastered: number;
    total: number;
    weak: number;
    unitLabel: string;
    tab: TabId;
    extra?: { discipline?: string; language?: 'English' | 'Hindi' };
  }> = [
    {
      key: 'Science',
      title: 'Science',
      code: '086',
      mastered: countMastered(sciIds),
      total: sciIds.length,
      weak: countWeak(sciIds),
      unitLabel: 'subtopics',
      tab: 'science-sst',
      extra: { discipline: 'Physics' },
    },
    {
      key: 'SST',
      title: 'Social Science',
      code: '087',
      mastered: countMastered(sstIds),
      total: sstIds.length,
      weak: countWeak(sstIds),
      unitLabel: 'subtopics',
      tab: 'science-sst',
      extra: { discipline: 'History' },
    },
    {
      key: 'Maths',
      title: 'Mathematics',
      code: '041',
      mastered: mathsMastered,
      total: mathsIds.length,
      weak: mathsWeak,
      unitLabel: 'chapters',
      tab: 'maths',
    },
    {
      key: 'English',
      title: 'English Communicative',
      code: '101',
      mastered: countMastered(engIds),
      total: engIds.length,
      weak: countWeak(engIds),
      unitLabel: 'Lit/MCB/Gram',
      tab: 'languages',
      extra: { language: 'English' },
    },
    {
      key: 'Hindi',
      title: 'Hindi B (Sparsh & Sanchayan)',
      code: '085',
      mastered: countMastered(hinIds),
      total: hinIds.length,
      weak: countWeak(hinIds),
      unitLabel: 'chapters/units',
      tab: 'languages',
      extra: { language: 'Hindi' },
    },
    {
      key: 'IT',
      title: 'Info. Technology',
      code: '402',
      mastered: itMastered,
      total: itIds.length,
      weak: countWeak(itIds),
      unitLabel: 'units',
      tab: 'it',
    },
  ];

  const recentLogs = state.logs.slice(0, 5);
  const topTraps = state.mistakes
    .filter((m) => !m.fixed && (m.category === 'presentation' || m.category === 'keyword'))
    .slice(0, 3);

  const reasonBadge =
    nextTarget.reason === 'recheck'
      ? { label: 'Re-Check Due', cls: 'text-[#B45309] bg-[#FEF5E7] border-[#F6DEB4]' }
      : nextTarget.reason === 'weak'
      ? { label: 'Weak Trap Priority', cls: 'text-[#B8251E] bg-[#FCECEB] border-[#F5CFCB]' }
      : { label: 'Next Untouched', cls: 'text-[#64748B] bg-[#F1F5F9] border-[#E2E8F0]' };

  return (
    <div className="space-y-6">
      {/* Header + 1-Click Start Next Drill */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#8E8C84]">
            Mission 100% — CBSE Class 10 Mastery Engine
          </p>
          <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] text-[#141413] leading-tight">
            Command Center
          </h1>
        </div>

        <div className="flex flex-col items-start md:items-end gap-1.5">
          <button
            type="button"
            onClick={() => onStartNextDrill(nextTarget)}
            className="inline-flex items-center gap-2 rounded-[9px] bg-[#141413] hover:bg-[#2A2A27] hover:-translate-y-[0.5px] text-white px-5 py-2.5 text-[13.5px] font-semibold shadow-sm transition cursor-pointer"
          >
            <Flame className="w-4 h-4 text-[#F8F7F4]" />
            Start Next Drill
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 text-[11.5px] text-[#63625C]">
            <span className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded border ${reasonBadge.cls}`}>
              {reasonBadge.label}
            </span>
            <span className="truncate max-w-[260px] sm:max-w-[340px]">{nextTarget.label}</span>
          </div>
        </div>
      </div>

      {/* Mission 100% Hero KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="editorial-card p-4 sm:p-5 space-y-1.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.06em] uppercase text-[#8E8C84]">
            Subtopics Mastered
          </p>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#1F6E43]">
            {subtopicsMastered} <span className="text-[#8E8C84] font-medium text-lg">/ {allSubtopicIds.length}</span>
          </div>
          <p className="text-xs text-[#63625C]">
            {((subtopicsMastered / allSubtopicIds.length) * 100).toFixed(1)}% Science &amp; SST cleared
          </p>
        </div>

        <div className="editorial-card p-4 sm:p-5 space-y-1.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.06em] uppercase text-[#8E8C84]">
            Maths Chapters Cleared
          </p>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#141413]">
            {mathsMastered} <span className="text-[#8E8C84] font-medium text-lg">/ {mathsIds.length}</span>
          </div>
          <p className="text-xs text-[#63625C]">
            {mathsWeak > 0 ? (
              <span className="text-[#B8251E] font-medium">{mathsWeak} weak variation traps active</span>
            ) : (
              'Zero weak chapters flagged'
            )}
          </p>
        </div>

        <div className="editorial-card p-4 sm:p-5 space-y-1.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.06em] uppercase text-[#8E8C84]">
            Languages Drills Logged
          </p>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#141413]">
            {langDrillsLogged} <span className="text-sm font-sans font-medium text-[#63625C]">drills</span>
          </div>
          <p className="text-xs text-[#63625C]">English 101 &amp; Hindi Course B</p>
        </div>

        <div className="editorial-card p-4 sm:p-5 space-y-1.5">
          <p className="font-mono text-[10px] font-semibold tracking-[0.06em] uppercase text-[#8E8C84]">
            IT 402 Readiness
          </p>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#B45309]">
            {itReadinessPct}%
          </div>
          <p className="text-xs text-[#63625C]">
            {itTechMastered}/{itTechIds.length} high-weightage tech units ready
          </p>
        </div>
      </section>

      {/* Re-Check Alert Ribbon (if any 7+ day mastered items are due) */}
      {recheckQueueIds.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[10px] bg-[#FEF5E7] border border-[#F6DEB4] px-4 py-3">
          <div className="flex items-center gap-2.5 text-[13px] text-[#92400E]">
            <Clock className="w-4 h-4 shrink-0 text-[#B45309]" />
            <span>
              <strong className="font-semibold">{recheckQueueIds.length} mastered topic(s)</strong>{' '}
              are due for their 7-day 2-question retention re-check.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('vault')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#92400E] hover:text-[#141413] underline underline-offset-4 cursor-pointer shrink-0"
          >
            Open Re-Check Queue
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subject Readiness Matrix */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="font-display text-[17px] font-semibold text-[#141413]">
            Subject Readiness Matrix
          </h2>
          <span className="font-mono text-[11px] text-[#8E8C84]">
            Two Pillars Tracked: Knowledge + Presentation
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {subjectCards.map((card) => {
            const pct = card.total > 0 ? Math.round((card.mastered / card.total) * 100) : 0;
            const barColor =
              pct >= 80 ? 'bg-[#1F6E43]' : card.weak > 0 ? 'bg-[#B45309]' : 'bg-[#141413]';

            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onNavigateTab(card.tab, card.extra)}
                className="editorial-card-interactive p-4 sm:p-5 text-left space-y-3 group cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-[15px] font-semibold text-[#141413]">
                      {card.title}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#8E8C84] bg-[#F8F7F4] border border-[#E6E4DD] px-1.5 py-0.5 rounded">
                      {card.code}
                    </span>
                  </div>
                  <span className="font-mono text-[14px] font-bold tabular-nums text-[#141413]">
                    {pct}%
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#F2F0EA] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${Math.max(pct, card.mastered > 0 ? 4 : 0)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#63625C] font-mono tabular-nums">
                    {card.mastered} / {card.total} {card.unitLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        card.weak > 0 ? 'text-[#B8251E]' : 'text-[#1F6E43]'
                      }`}
                    >
                      {card.weak} Weak
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#8E8C84] group-hover:text-[#141413] group-hover:translate-x-0.5 transition" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Recent Activity & Top Recurring Presentation Traps */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Recent Examiner Logs */}
        <div className="editorial-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-[#141413]">
              Recent Examiner Logs
            </h2>
            <span className="font-mono text-[11px] text-[#8E8C84]">Last {recentLogs.length} results</span>
          </div>

          {recentLogs.length === 0 ? (
            <div className="rounded-[8px] bg-[#F8F7F4] border border-dashed border-[#D2CFC4] p-6 text-center text-xs text-[#63625C]">
              No examiner JSON results logged yet. Hit <strong>Start Next Drill</strong> to run your first board test.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E4DD]/80">
              {recentLogs.map((log) => (
                <div key={log.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-[13px] font-medium text-[#141413] truncate">
                      {log.itemLabel}
                    </p>
                    <p className="text-[11.5px] text-[#63625C] line-clamp-1">
                      {log.examinerNote}
                    </p>
                    <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#8E8C84]">
                      <span>Knowledge {log.pillarScores.knowledgePercent}%</span>
                      <span>·</span>
                      <span>Presentation {log.pillarScores.presentationPercent}%</span>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StatusPill
                      status={getDisplayStatus(log.itemId) === 'recheck' ? 'recheck' : log.status}
                      size="sm"
                      score={log.scorePercent}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top 3 Recurring Presentation & Keyword Traps */}
        <div className="editorial-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-[#141413]">
              Top Recurring Presentation &amp; Keyword Traps
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className="text-xs font-medium text-[#63625C] hover:text-[#141413] inline-flex items-center gap-1 cursor-pointer"
            >
              Open Vault
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topTraps.length === 0 ? (
            <div className="rounded-[8px] bg-[#EAF5EE] border border-[#CFE7D8] p-5 flex items-center gap-3 text-xs text-[#1F6E43]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Zero open presentation or keyword traps. Keep writing crisp NCERT answers!</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {topTraps.map((trap) => (
                <div
                  key={trap.id}
                  className="rounded-[9px] bg-[#FCECEB]/80 border border-[#F5CFCB] px-3.5 py-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-[0.05em] uppercase text-[#B8251E]">
                      <ShieldAlert className="w-3 h-3" />
                      {trap.category === 'keyword' ? 'Missed NCERT Keyword' : 'Presentation / Misread Trap'}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#63625C]">{trap.subject}</span>
                  </div>
                  <p className="text-[12.5px] text-[#141413] leading-snug">{trap.text}</p>
                  <p className="text-[11px] text-[#63625C] truncate">{trap.itemLabel}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
