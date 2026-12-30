import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { IT_UNITS } from '../data/syllabus';
import { useAcademiaStore } from '../store/useAcademiaStore';
import type { ITUnitItem } from '../types/academia';
import { buildItPyqPrompt } from '../utils/promptBuilder';
import { ExaminerLoopPanel } from './ExaminerLoopPanel';
import { StatusPill } from './StatusPill';

interface ItSprintViewProps {
  initialItemId?: string | null;
}

export function ItSprintView({ initialItemId }: ItSprintViewProps) {
  const { getProgress, getDisplayStatus } = useAcademiaStore();
  const [selectedId, setSelectedId] = useState<string>('it-tech-03');
  const [empOpen, setEmpOpen] = useState<boolean>(false);

  useEffect(() => {
    if (initialItemId && IT_UNITS.some((u) => u.id === initialItemId)) {
      setSelectedId(initialItemId);
      const found = IT_UNITS.find((u) => u.id === initialItemId);
      if (found?.category === 'employability') setEmpOpen(true);
    }
  }, [initialItemId]);

  const technicalUnits = useMemo(() => IT_UNITS.filter((u) => u.category === 'technical'), []);
  const employabilityUnits = useMemo(
    () => IT_UNITS.filter((u) => u.category === 'employability'),
    []
  );

  const activeUnit: ITUnitItem = useMemo(
    () => IT_UNITS.find((u) => u.id === selectedId) ?? technicalUnits[0],
    [selectedId, technicalUnits]
  );

  const promptText = useMemo(() => buildItPyqPrompt(activeUnit), [activeUnit]);

  const renderUnitRow = (unit: ITUnitItem) => {
    const p = getProgress(unit.id);
    const st = getDisplayStatus(unit.id);
    const isSelected = unit.id === activeUnit.id;

    return (
      <button
        key={unit.id}
        type="button"
        onClick={() => setSelectedId(unit.id)}
        className={`w-full px-4 sm:px-5 py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer ${
          isSelected ? 'bg-[#EEF1F6]' : 'hover:bg-[#F7F8FA]'
        }`}
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-mono text-xs text-[#64748B]">Unit {unit.unitNumber}</span>
            <span className="text-[14.5px] font-semibold text-[#162447]">{unit.title}</span>
          </div>
          <p className="text-xs text-[#64748B]">
            {unit.marksWeightage.replace(' · ', ', ')}
          </p>
        </div>

        <div className="shrink-0">
          <StatusPill status={st} size="sm" score={p?.bestScore} />
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-8 sheet-enter">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="font-editorial text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#162447] leading-tight">
          Information Technology (Code 402)
        </h1>
        <p className="text-[14px] text-[#33415C]">
          Lock in 48–50 out of 50 by clearing the 40-mark technical units first, then reviewing employability skills.
        </p>
      </div>

      {/* Active Unit Ruled Sheet */}
      <section className="exam-sheet-ruled pl-6 pr-5 py-6 sm:pl-9 sm:pr-8 sm:py-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#64748B]">
            <span className="font-medium text-[#162447]">
              {activeUnit.category === 'technical'
                ? 'Part B, Technical Skills'
                : 'Part A, Employability Skills'}
            </span>
            <span>Unit {activeUnit.unitNumber}</span>
            <StatusPill
              status={getDisplayStatus(activeUnit.id)}
              score={getProgress(activeUnit.id)?.bestScore}
            />
          </div>
          <span className="font-mono text-xs text-[#166534] font-medium">
            {activeUnit.marksWeightage.replace(' · ', ', ')}
          </span>
        </div>

        <h2 className="font-editorial text-[23px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#162447] leading-snug">
          {activeUnit.title}
        </h2>

        <div className="py-4 border-y border-[#DDE2EB] space-y-2">
          <h3 className="text-[13px] font-semibold text-[#162447]">
            Repeated CBSE board PYQ topics
          </h3>
          <ul className="space-y-1.5 text-[13px] text-[#33415C] leading-snug">
            {activeUnit.highYieldTopics.map((topic, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#162447]/60 shrink-0" />
                <span>{topic}</span>
              </li>
            ))}
          </ul>
        </div>

        <ExaminerLoopPanel
          itemId={activeUnit.id}
          subject="IT"
          mode="it_pyq"
          promptText={promptText}
          copyButtonLabel="Copy repeated PYQ prompt"
          step1Subtitle="Generates 5 high-frequency CBSE Code 402 board questions covering exact LibreOffice terms, SQL queries, and safety protocols."
        />
      </section>

      {/* Part B: High-Weightage Technical Units */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-editorial text-[20px] font-semibold text-[#162447]">
            Subject-specific technical units
          </h2>
          <span className="font-mono text-xs text-[#64748B]">Part B, 40 of 50 marks</span>
        </div>
        <div className="exam-sheet divide-y divide-[#DDE2EB]">
          {technicalUnits.map(renderUnitRow)}
        </div>
      </section>

      {/* Part A: Employability Skills (Collapsible) */}
      <section className="exam-sheet overflow-hidden">
        <button
          type="button"
          onClick={() => setEmpOpen((o) => !o)}
          className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-4 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            {empOpen ? (
              <ChevronDown className="w-4 h-4 text-[#64748B]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#64748B]" />
            )}
            <span className="font-editorial text-[18px] font-semibold text-[#162447]">
              Employability skills (5 units)
            </span>
          </div>
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            Part A, 10 marks ({employabilityUnits.filter((u) => getDisplayStatus(u.id) === 'mastered').length}/5)
          </span>
        </button>

        {empOpen && (
          <div className="border-t border-[#DDE2EB] divide-y divide-[#DDE2EB]">
            {employabilityUnits.map(renderUnitRow)}
          </div>
        )}
      </section>
    </div>
  );
}
