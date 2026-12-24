export function CutLemonThumb() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="h-full w-full select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="clt-bg" cx="0.5" cy="0.45" r="0.7">
          <stop offset="0%" stopColor="#FFF7DA" />
          <stop offset="100%" stopColor="#F8E19E" />
        </radialGradient>
        <radialGradient id="clt-pulp" cx="0.4" cy="0.35" r="0.65">
          <stop offset="0%" stopColor="#FFF18A" />
          <stop offset="100%" stopColor="#F5CA32" />
        </radialGradient>
      </defs>

      {/* Cream polka-dot backdrop */}
      <rect width="120" height="120" fill="url(#clt-bg)" />
      <g fill="#FFFDF0" opacity="0.7">
        <circle cx="20" cy="20" r="8" />
        <circle cx="96" cy="24" r="9" />
        <circle cx="18" cy="86" r="7" />
        <circle cx="102" cy="80" r="8" />
        <circle cx="60" cy="14" r="5" />
      </g>

      {/* Leaf accent */}
      <path d="M84 28 Q104 10 112 28 Q98 40 84 28 Z" fill="#6FA15C" stroke="#3D6130" strokeWidth="2.2" />

      {/* Main juicy sliced lemon */}
      <g transform="translate(58, 56)">
        <circle r="38" fill="#FCD93B" stroke="#B67F12" strokeWidth="3.5" />
        <circle r="32.5" fill="#FFF8DC" />
        {Array.from({ length: 8 }).map((_, i) => (
          <path
            key={i}
            d="M0 -3 L-9.5 -27 A29 29 0 0 1 9.5 -27 Z"
            fill="url(#clt-pulp)"
            transform={`rotate(${i * 45})`}
          />
        ))}
        <circle r="4" fill="#FFF8DC" />

        {/* Cute kawaii eyes & smile */}
        <circle cx="-11" cy="-2" r="3" fill="#2A1F10" />
        <circle cx="11" cy="-2" r="3" fill="#2A1F10" />
        <circle cx="-12" cy="-3.2" r="1" fill="#FFFFFF" />
        <circle cx="10" cy="-3.2" r="1" fill="#FFFFFF" />
        <path d="M-5.5 4.5 Q0 10.5 5.5 4.5" fill="none" stroke="#2A1F10" strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="-17" cy="4" rx="4" ry="2.4" fill="#F79B7F" opacity="0.7" />
        <ellipse cx="17" cy="4" rx="4" ry="2.4" fill="#F79B7F" opacity="0.7" />
      </g>

      {/* Diagonal slice blade glint */}
      <line x1="12" y1="88" x2="108" y2="34" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 5" />

      {/* Little flying drops */}
      <g fill="#FDE047" stroke="#A6740C" strokeWidth="1.6">
        <circle cx="42" cy="100" r="4.5" />
        <circle cx="58" cy="106" r="5.5" />
        <circle cx="76" cy="98" r="4" />
      </g>
    </svg>
  );
}
