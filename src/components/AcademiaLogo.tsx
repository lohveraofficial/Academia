interface AcademiaLogoProps {
  compact?: boolean;
}

export function AcademiaLogo({ compact = false }: AcademiaLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Academia Seal"
        className="shrink-0 rounded-[6px]"
      >
        <rect width="32" height="32" rx="6" fill="#162447" />
        <path
          d="M16 6.5L8.6 24.5H12.2L16 14.9L19.8 24.5H23.4L16 6.5Z"
          fill="#FFFFFF"
        />
        <circle cx="16" cy="22.8" r="2.35" fill="#B91C1C" />
      </svg>
      {!compact && (
        <div className="flex items-baseline gap-2">
          <span className="font-editorial text-[20px] font-semibold tracking-[-0.02em] text-[#162447] leading-none">
            Academia
          </span>
          <span className="text-[11px] font-medium text-[#64748B]">
            Class 10
          </span>
        </div>
      )}
    </div>
  );
}
