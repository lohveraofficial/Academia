import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Cpu, ShieldCheck } from 'lucide-react';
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

  const technicalUnits = useMemo(
    () => IT_UNITS.filter((u) => u.category === 'technical'),
    []
  );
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
        className={`w-full editorial-card-interactive p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
          isSelected ? 'ring-2 ring-[#141413] border-[#141413]' : ''
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] font-bold uppercase text-[#8E8C84]">
              Unit {unit.unitNumber}
            </span>
            <span className="font-mono text-[10.5px] text-[#1F6E43] bg-[#EAF5EE] border border-[#CFE7D8] px-1.5 py-0.5 rounded">
              {unit.marksWeightage}
            </span>
          </div>
          <p className="font-display text-[14.5px] font-semibold text-[#141413]">
            {unit.title}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <StatusPill status={st} size="sm" score={p?.bestScore} />
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <p className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#8E8C84]">
          CBSE Information Technology (Code 402) · Fast 48–50/50 Lock-In
        </p>
        <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#141413]">
          IT 402 Sprint
        </h1>
      </div>

      {/* Active Unit PYQ Examiner Panel */}
      <section className="editorial-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8C84]">
              {activeUnit.category === 'technical'
                ? 'Part B · Subject-Specific Technical'
                : 'Part A · Employability Skills'}{' '}
              · Unit {activeUnit.unitNumber}
            </span>
            <StatusPill
              status={getDisplayStatus(activeUnit.id)}
              score={getProgress(activeUnit.id)?.bestScore}
            />
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#1F6E43] bg-[#EAF5EE] border border-[#CFE7D8] px-2 py-0.5 rounded">
            {activeUnit.marksWeightage}
          </span>
        </div>

        <h2 className="font-display text-[21px] sm:text-[23px] font-bold tracking-[-0.02em] text-[#141413]">
          {activeUnit.title}
        </h2>

        <div className="rounded-[10px] bg-[#F8F7F4] border border-[#E6E4DD] p-4 space-y-2">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#8E8C84]">
            Repeated CBSE Board PYQ Hotspots
          </p>
          <ul className="space-y-1.5 text-[12.5px] text-[#141413]">
            {activeUnit.highYieldTopics.map((topic, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-[11px] text-[#8E8C84] mt-0.5">
                  0{idx + 1}.
                </span>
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
          copyButtonLabel="Copy Repeated PYQ Prompt"
          step1Subtitle="Generates 5 high-frequency repeated CBSE Code 402 board questions (MCQs + crisp 2/4-mark LibreOffice/SQL definitions)."
        />
      </section>

      {/* Prioritized Section 1: High-Weightage Subject-Specific Technical Units (40 Marks) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#141413]" />
            <h2 className="font-display text-[17px] font-semibold text-[#141413]">
              High-Weightage Subject-Specific Technical Units
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#63625C]">Part B · 40 / 50 Marks</span>
        </div>
        <div className="space-y-2.5">{technicalUnits.map(renderUnitRow)}</div>
      </section>

      {/* Collapsible Section 2: Employability Skills (10 Marks) */}
      <section className="editorial-card overflow-hidden">
        <button
          type="button"
          onClick={() => setEmpOpen((o) => !o)}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#F8F7F4]/70 transition cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            {empOpen ? (
              <ChevronDown className="w-4 h-4 text-[#8E8C84]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#8E8C84]" />
            )}
            <ShieldCheck className="w-4 h-4 text-[#63625C]" />
            <span className="font-display text-[15px] font-semibold text-[#141413]">
              Employability Skills (5 Units)
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#8E8C84]">
            Part A · 10 / 50 Marks · {employabilityUnits.filter((u) => getDisplayStatus(u.id) === 'mastered').length}/5 mastered
          </span>
        </button>

        {empOpen && (
          <div className="p-4 pt-1 border-t border-[#E6E4DD]/70 space-y-2.5 bg-[#F8F7F4]/40">
            {employabilityUnits.map(renderUnitRow)}
          </div>
        )}
      </section>
    </div>
  );
}
