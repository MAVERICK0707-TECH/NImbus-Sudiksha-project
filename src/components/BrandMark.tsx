export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        className="h-7 w-7 shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="4"
          fill="#0b0e14"
          stroke="#2dd4bf"
          strokeOpacity="0.45"
        />
        <path
          d="M16 6.5L25 11.7V20.3L16 25.5L7 20.3V11.7L16 6.5Z"
          stroke="#2dd4bf"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M16 16L25 11.7M16 16L7 11.7M16 16V25.5"
          stroke="#2dd4bf"
          strokeOpacity="0.65"
          strokeWidth="1.5"
        />
        <circle cx="16" cy="16" r="2" fill="#e2e8f0" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div className="font-mono text-[12px] font-bold tracking-[0.18em] text-slate-100">
            NIMBUS<span className="text-teal-400">//</span>LAB
          </div>
          <div className="font-mono text-[9px] tracking-[0.16em] text-slate-500 uppercase">
            iaas control plane
          </div>
        </div>
      )}
    </div>
  );
}
