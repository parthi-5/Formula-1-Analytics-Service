interface F1CarSvgProps {
  color: string;
  num: string;
  tcamColor: string;
}

export function F1CarSvg({ color, num, tcamColor }: F1CarSvgProps) {
  return (
    <svg
      viewBox="0 0 360 110"
      className="w-full h-full max-h-36"
      role="img"
      aria-label={`F1 Car #${num} side profile`}
    >
      <rect x="172" y="20" width="14" height="5" rx="2" fill={tcamColor} />
      <path
        d="M40 72 L95 70 L135 50 L215 48 L265 62 L320 68 L325 76 L285 78 L42 78 Z"
        fill={color}
      />
      <path
        d="M138 52 L175 34 L212 48 Z"
        fill="#141923"
        stroke={color}
        strokeWidth="2"
      />
      <path
        d="M25 56 L45 56 L48 76 L28 76 Z"
        fill="#1A202C"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M312 68 L340 72 L338 78 L310 78 Z"
        fill="#1A202C"
        stroke={color}
        strokeWidth="1.5"
      />
      <circle
        cx="88"
        cy="78"
        r="18"
        fill="#0B0E14"
        stroke="#94A3B8"
        strokeWidth="3"
      />
      <circle cx="88" cy="78" r="8" fill="#1E2532" />
      <circle
        cx="278"
        cy="78"
        r="17"
        fill="#0B0E14"
        stroke="#94A3B8"
        strokeWidth="3"
      />
      <circle cx="278" cy="78" r="8" fill="#1E2532" />
      <text
        x="168"
        y="68"
        fill="#0B0E14"
        fontFamily="var(--font-jetbrains-mono), JetBrains Mono, monospace"
        fontWeight="700"
        fontSize="14"
      >
        #{num}
      </text>
    </svg>
  );
}
