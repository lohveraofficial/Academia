interface AcademiaLogoProps {
  compact?: boolean;
}

export function AcademiaLogo({ compact = false }: AcademiaLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Academia Emblem"
        className="shrink-0 shadow-xs rounded-[7px]"
      >
        <rect width="32" height="32" rx="7" fill="#141413" />
        <path
          d="M16 6.5L8.5 24.5H12.2L16 14.8L19.8 24.5H23.5L16 6.5Z"
          fill="#F8F7F4"
        />
        <circle cx="16" cy="22.8" r="2.35" fill="#B8251E" />
      </svg>
      {!compact && (
        <div className="flex items-center gap-2">
          <span className="font-display text-[17px] font-bold tracking-[-0.025em] text-[#141413]">
            Academia
          </span>
          <span className="font-mono text-[10px] font-bold tracking-[0.06em] px-1.5 py-0.5 rounded bg-[#F2F0EA] text-[#63625C] border border-[#E6E4DD]">
            M100
          </span>
        </div>
      )}
    </div>
  );
}
