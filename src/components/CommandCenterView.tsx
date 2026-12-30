import { CheckCircle2, Clock } from 'lucide-react';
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
  onNavigateTab: (
    tab: TabId,
    options?: { itemId?: string; discipline?: string; language?: 'English' | 'Hindi' }
  ) => void;
  onStartNextDrill: (target: NextDrillTarget) => void;
}

export function CommandCenterView({ onNavigateTab, onStartNextDrill }: CommandCenterViewProps) {
  const { state, getDisplayStatus, getHighestPriorityDrill, recheckQueueIds } = useAcademiaStore();

  const nextTarget = getHighestPriorityDrill();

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

  const subtopicsMastered = countMastered(allSubtopicIds);
  const mathsMastered = countMastered(mathsIds);
  const langDrillsLogged = [...engIds, ...hinIds].reduce(
    (sum, id) => sum + (state.progress[id]?.attempts ?? 0),
    0
  );
  const itMastered = countMastered(itIds);
  const itReadinessPct = Math.round((itMastered / itIds.length) * 100);

  const subjectRows: Array<{
    key: SubjectKey;
    title: string;
    subtitle: string;
    code: string;
    mastered: number;
    total: number;
    weak: number;
    tab: TabId;
    extra?: { discipline?: string; language?: 'English' | 'Hindi' };
  }> = [
    {
      key: 'Science',
      title: 'Science',
      subtitle: 'Physics, Chemistry, Biology',
      code: '086',
      mastered: countMastered(sciIds),
      total: sciIds.length,
      weak: countWeak(sciIds),
      tab: 'science-sst',
      extra: { discipline: 'Physics' },
    },
    {
      key: 'SST',
      title: 'Social Science',
      subtitle: 'History, Geography, Civics, Economics',
      code: '087',
      mastered: countMastered(sstIds),
      total: sstIds.length,
      weak: countWeak(sstIds),
      tab: 'science-sst',
      extra: { discipline: 'History' },
    },
    {
      key: 'Maths',
      title: 'Mathematics',
      subtitle: '14 NCERT chapters and paper variations',
      code: '041',
      mastered: mathsMastered,
      total: mathsIds.length,
      weak: countWeak(mathsIds),
      tab: 'maths',
    },
    {
      key: 'English',
      title: 'English Communicative',
      subtitle: 'Interact in English Literature Reader, MCB, Workbook',
      code: '101',
      mastered: countMastered(engIds),
      total: engIds.length,
      weak: countWeak(engIds),
      tab: 'languages',
      extra: { language: 'English' },
    },
    {
      key: 'Hindi',
      title: 'Hindi Course B',
      subtitle: 'NCERT Sparsh Bhag 2 and Sanchayan Bhag 2',
      code: '085',
      mastered: countMastered(hinIds),
      total: hinIds.length,
      weak: countWeak(hinIds),
      tab: 'languages',
      extra: { language: 'Hindi' },
    },
    {
      key: 'IT',
      title: 'Information Technology',
      subtitle: 'Technical units and employability skills',
      code: '402',
      mastered: itMastered,
      total: itIds.length,
      weak: countWeak(itIds),
      tab: 'it',
    },
  ];

  const recentLogs = state.logs.slice(0, 5);
  const topTraps = state.mistakes
    .filter((m) => !m.fixed && (m.category === 'presentation' || m.category === 'keyword'))
    .slice(0, 3);

  const nextReasonText =
    nextTarget.reason === 'recheck'
      ? 'Due for 7-day retention check'
      : nextTarget.reason === 'weak'
      ? 'Previously scored below 80%'
      : 'Next untested syllabus topic';

  return (
    <div className="space-y-9 sheet-enter">
      {/* SIGNATURE HERO: Ruled Examination Dossier Sheet */}
      <section className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-10 sm:pr-8 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Primary Examination Focus & Immediate Next Drill */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <h1 className="font-editorial text-[30px] sm:text-[36px] font-semibold tracking-[-0.025em] text-[#162447] leading-[1.12]">
                Board preparation desk
              </h1>
              <p className="text-[14.5px] text-[#33415C] leading-relaxed max-w-[54ch]">
                Clear every CBSE Class 10 topic on physical paper first, then grade both conceptual accuracy and marking-scheme presentation.
              </p>
            </div>

            <div className="pt-3 border-t border-[#DDE2EB] space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-[#64748B]">Recommended next drill</span>
                <span
                  className={`px-2 py-0.5 rounded-[4px] font-medium ${
                    nextTarget.reason === 'recheck'
                      ? 'bg-[#FEFCE8] text-[#A16207]'
                      : nextTarget.reason === 'weak'
                      ? 'bg-[#FEF2F2] text-[#B91C1C]'
                      : 'bg-[#EEF1F6] text-[#162447]'
                  }`}
                >
                  {nextReasonText}
                </span>
              </div>

              <p className="font-editorial text-[20px] font-semibold text-[#162447] leading-snug">
                {nextTarget.label}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onStartNextDrill(nextTarget)}
                  className="inline-flex items-center justify-center rounded-[5px] bg-[#162447] hover:bg-[#1E3A8A] text-white px-5 py-2.5 text-[13.5px] font-semibold transition-colors cursor-pointer"
                >
                  Start next drill
                </button>
                {recheckQueueIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('vault')}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#A16207] hover:underline underline-offset-4 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {recheckQueueIds.length} due for 7-day re-check
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Clean Tabular Board Marks Ledger (no 4-card SaaS clutter) */}
          <div className="lg:col-span-5 lg:pl-7 lg:border-l lg:border-[#DDE2EB] divide-y divide-[#DDE2EB]">
            <div className="pb-3 flex items-baseline justify-between gap-4">
              <span className="text-[13px] text-[#33415C]">Science &amp; SST mastered</span>
              <span className="font-mono text-[20px] font-semibold tabular-nums text-[#166534]">
                {subtopicsMastered}
                <span className="text-sm font-normal text-[#64748B]">/{allSubtopicIds.length}</span>
              </span>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <span className="text-[13px] text-[#33415C]">Mathematics chapters cleared</span>
              <span className="font-mono text-[20px] font-semibold tabular-nums text-[#162447]">
                {mathsMastered}
                <span className="text-sm font-normal text-[#64748B]">/{mathsIds.length}</span>
              </span>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <span className="text-[13px] text-[#33415C]">Language drills logged</span>
              <span className="font-mono text-[20px] font-semibold tabular-nums text-[#162447]">
                {langDrillsLogged}
              </span>
            </div>
            <div className="pt-3 flex items-baseline justify-between gap-4">
              <span className="text-[13px] text-[#33415C]">IT 402 readiness</span>
              <span className="font-mono text-[20px] font-semibold tabular-nums text-[#162447]">
                {itReadinessPct}%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SUBJECT SYLLABUS REGISTER (Quiet horizontal ledger instead of 6 shadowed SaaS cards) */}
      <section className="space-y-3">
        <h2 className="font-editorial text-[21px] font-semibold text-[#162447]">
          Subject register
        </h2>

        <div className="exam-sheet divide-y divide-[#DDE2EB]">
          {subjectRows.map((row) => {
            const pct = row.total > 0 ? Math.round((row.mastered / row.total) * 100) : 0;
            const barColor =
              pct >= 80 ? 'bg-[#166534]' : row.weak > 0 ? 'bg-[#A16207]' : 'bg-[#162447]';

            return (
              <button
                key={row.key}
                type="button"
                onClick={() => onNavigateTab(row.tab, row.extra)}
                className="w-full px-4 sm:px-6 py-4 text-left hover:bg-[#F7F8FA] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-[15px] font-semibold text-[#162447]">{row.title}</span>
                    <span className="font-mono text-[11px] text-[#64748B]">Code {row.code}</span>
                  </div>
                  <p className="text-[12.5px] text-[#64748B] truncate">{row.subtitle}</p>
                </div>

                <div className="flex items-center gap-5 sm:gap-6 shrink-0">
                  <div className="w-28 sm:w-36 space-y-1">
                    <div className="h-[5px] w-full rounded-full bg-[#EEF1F6] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.max(pct, row.mastered > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                    <div className="flex justify-between font-mono text-[11px] text-[#64748B] tabular-nums">
                      <span>
                        {row.mastered}/{row.total}
                      </span>
                      <span className="text-[#162447] font-medium">{pct}%</span>
                    </div>
                  </div>

                  <span
                    className={`font-mono text-xs tabular-nums w-16 text-right ${
                      row.weak > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#166534]'
                    }`}
                  >
                    {row.weak > 0 ? `${row.weak} weak` : 'Clear'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* BOTTOM LEDGER: Recent Scored Papers & Active Red-Ink Traps */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-1">
        {/* Recent scored drills */}
        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-editorial text-[20px] font-semibold text-[#162447]">
              Recent graded drills
            </h2>
            <span className="text-xs text-[#64748B]">Latest {recentLogs.length}</span>
          </div>

          {recentLogs.length === 0 ? (
            <div className="exam-sheet p-6 text-[13px] text-[#64748B]">
              No graded results yet. Start your first drill above and paste the examiner JSON when finished.
            </div>
          ) : (
            <div className="exam-sheet divide-y divide-[#DDE2EB]">
              {recentLogs.map((log) => (
                <div key={log.id} className="px-4 sm:px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-[13.5px] font-medium text-[#162447] truncate">
                      {log.itemLabel}
                    </p>
                    <p className="text-xs text-[#33415C] line-clamp-1">{log.examinerNote}</p>
                    <p className="font-mono text-[11px] text-[#64748B]">
                      Knowledge {log.pillarScores.knowledgePercent}% / Presentation {log.pillarScores.presentationPercent}%
                    </p>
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

        {/* Active presentation & keyword traps */}
        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-editorial text-[20px] font-semibold text-[#162447]">
              Recurring marking-scheme traps
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className="text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4 cursor-pointer"
            >
              Open full ledger
            </button>
          </div>

          {topTraps.length === 0 ? (
            <div className="exam-sheet p-5 flex items-center gap-2.5 text-[13px] text-[#166534]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>No open presentation or keyword traps right now.</span>
            </div>
          ) : (
            <div className="exam-sheet divide-y divide-[#DDE2EB]">
              {topTraps.map((trap) => (
                <div key={trap.id} className="px-4 sm:px-5 py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#B91C1C]">
                      {trap.category === 'keyword' ? 'Missed NCERT term' : 'Presentation or misread trap'}
                    </span>
                    <span className="text-[#64748B]">{trap.subject}</span>
                  </div>
                  <p className="text-[13px] text-[#162447] leading-snug">{trap.text}</p>
                  <p className="text-xs text-[#64748B] truncate">{trap.itemLabel}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
