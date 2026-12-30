import type { DisplayStatus } from '../types/academia';

interface StatusPillProps {
  status: DisplayStatus;
  size?: 'sm' | 'md';
  score?: number;
}

const STATUS_META: Record<
  DisplayStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  mastered: {
    label: 'Mastered',
    bg: 'bg-[#EAF5EE]',
    text: 'text-[#1F6E43]',
    dot: 'bg-[#1F6E43]',
    border: 'border-[#CFE7D8]',
  },
  weak: {
    label: 'Weak Trap',
    bg: 'bg-[#FCECEB]',
    text: 'text-[#B8251E]',
    dot: 'bg-[#B8251E]',
    border: 'border-[#F5CFCB]',
  },
  recheck: {
    label: 'Re-Check Due',
    bg: 'bg-[#FEF5E7]',
    text: 'text-[#B45309]',
    dot: 'bg-[#B45309]',
    border: 'border-[#F6DEB4]',
  },
  untouched: {
    label: 'Untouched',
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#64748B]',
    dot: 'bg-[#94A3B8]',
    border: 'border-[#E2E8F0]',
  },
};

export function StatusPill({ status, size = 'md', score }: StatusPillProps) {
  const m = STATUS_META[status];
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium leading-none whitespace-nowrap ${m.bg} ${m.text} ${m.border} ${pad}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.dot}`} />
      <span>{m.label}</span>
      {typeof score === 'number' && score > 0 && (
        <span className="font-mono font-semibold tabular-nums opacity-85">
          {score}%
        </span>
      )}
    </span>
  );
}
