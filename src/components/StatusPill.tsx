import type { DisplayStatus } from '../types/academia';

interface StatusPillProps {
  status: DisplayStatus;
  size?: 'sm' | 'md';
  score?: number;
}

const STATUS_META: Record<
  DisplayStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  mastered: {
    label: 'Mastered',
    bg: 'bg-[#F0FDF4]',
    text: 'text-[#166534]',
    dot: 'bg-[#166534]',
  },
  weak: {
    label: 'Needs work',
    bg: 'bg-[#FEF2F2]',
    text: 'text-[#B91C1C]',
    dot: 'bg-[#B91C1C]',
  },
  recheck: {
    label: 'Re-check due',
    bg: 'bg-[#FEFCE8]',
    text: 'text-[#A16207]',
    dot: 'bg-[#A16207]',
  },
  untouched: {
    label: 'Not tested',
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#475569]',
    dot: 'bg-[#94A3B8]',
  },
};

export function StatusPill({ status, size = 'md', score }: StatusPillProps) {
  const m = STATUS_META[status];
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] font-medium leading-none whitespace-nowrap ${m.bg} ${m.text} ${pad}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.dot}`} />
      <span>{m.label}</span>
      {typeof score === 'number' && score > 0 && (
        <span className="font-mono font-medium tabular-nums">
          {score}%
        </span>
      )}
    </span>
  );
}
