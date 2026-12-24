export function CutLemonScene() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#FBEEC3]" aria-hidden="true">
      <svg
        viewBox="0 0 756 1344"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="cl-dots" x="0" y="0" width="94" height="94" patternUnits="userSpaceOnUse">
            <circle cx="24" cy="24" r="14" fill="#FFF8DD" opacity="0.58" />
            <circle cx="71" cy="71" r="14" fill="#FFF8DD" opacity="0.58" />
          </pattern>
          <linearGradient id="cl-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FAE9B7" />
            <stop offset="58%" stopColor="#FBF1D0" />
            <stop offset="100%" stopColor="#F5E4B6" />
          </linearGradient>
          <linearGradient id="cl-win-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A6DCF0" />
            <stop offset="70%" stopColor="#D8F0F8" />
            <stop offset="100%" stopColor="#EFF8EC" />
          </linearGradient>
          <linearGradient id="cl-counter" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ECC589" />
            <stop offset="18%" stopColor="#E1B272" />
            <stop offset="100%" stopColor="#C99655" />
          </linearGradient>
          <linearGradient id="cl-wood-cab" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E3BC89" />
            <stop offset="100%" stopColor="#CE9F68" />
          </linearGradient>
          <radialGradient id="cl-lemon-grad" cx="0.35" cy="0.3" r="0.7">
            <stop offset="0%" stopColor="#FFF07A" />
            <stop offset="65%" stopColor="#FAD23C" />
            <stop offset="100%" stopColor="#DFA51B" />
          </radialGradient>
        </defs>

        {/* Cream sunlit kitchen wall + polka dots */}
        <rect width="756" height="1344" fill="url(#cl-wall)" />
        <rect width="756" height="1180" fill="url(#cl-dots)" />

        {/* Subtle watermark lemon slice — top right */}
        <g transform="translate(690, 56)" opacity="0.58">
          <circle r="108" fill="#FDE047" />
          <circle r="94" fill="#FFF8DC" />
          {Array.from({ length: 8 }).map((_, i) => (
            <path
              key={i}
              d="M0 0 L-28 -80 A84 84 0 0 1 28 -80 Z"
              fill="#FBE46B"
              transform={`rotate(${i * 45})`}
            />
          ))}
          <circle r="10" fill="#FFF8DC" />
        </g>

        {/* Subtle watermark lemon slice — left middle */}
        <g transform="translate(-14, 676)" opacity="0.48">
          <circle r="70" fill="#FDE047" />
          <circle r="60" fill="#FFF8DC" />
          {Array.from({ length: 8 }).map((_, i) => (
            <path
              key={i}
              d="M0 0 L-18 -50 A52 52 0 0 1 18 -50 Z"
              fill="#FBE46B"
              transform={`rotate(${i * 45})`}
            />
          ))}
          <circle r="6" fill="#FFF8DC" />
        </g>

        {/* Right sunlit kitchen window */}
        <g transform="translate(566, 260)">
          <rect x="0" y="0" width="210" height="466" rx="6" fill="#DEC4A0" stroke="#B6966D" strokeWidth="5" />
          <rect x="26" y="26" width="184" height="404" fill="url(#cl-win-sky)" stroke="#B6966D" strokeWidth="4" />
          {/* Clouds inside window */}
          <g fill="#FFFFFF" opacity="0.82">
            <ellipse cx="96" cy="140" rx="44" ry="18" />
            <ellipse cx="128" cy="134" rx="28" ry="20" />
            <ellipse cx="152" cy="252" rx="38" ry="14" />
          </g>
          {/* Garden bushes outside */}
          <path d="M26 392 Q68 320 112 356 Q160 302 210 350 V430 H26 Z" fill="#C4DBA0" />
          <path d="M26 408 Q80 370 130 390 Q176 364 210 388 V430 H26 Z" fill="#9FBF7E" />
          {/* Window mullions */}
          <rect x="24" y="218" width="186" height="18" fill="#E3CBA8" stroke="#B6966D" strokeWidth="3" />
          {/* Window sill */}
          <rect x="-18" y="424" width="246" height="32" rx="6" fill="#E8D1B0" stroke="#B6966D" strokeWidth="4" />
          {/* Potted plant on sill */}
          <g transform="translate(88, 360)">
            <polygon points="-24,66 24,66 19,26 -19,26" fill="#CC8E68" stroke="#9B6645" strokeWidth="3.5" />
            <rect x="-27" y="18" width="54" height="11" rx="4" fill="#D99B74" stroke="#9B6645" strokeWidth="3.5" />
            <path d="M0 20 Q-18 -8 -4 -30 Q8 -12 0 20 Z" fill="#7CA86E" stroke="#537847" strokeWidth="2.5" />
            <path d="M-2 20 Q-34 4 -24 -18 Q-6 -4 -2 20 Z" fill="#8DB87D" stroke="#537847" strokeWidth="2.5" />
            <path d="M2 20 Q34 2 22 -20 Q6 -4 2 20 Z" fill="#8DB87D" stroke="#537847" strokeWidth="2.5" />
          </g>
        </g>

        {/* Left wooden cutting board */}
        <g transform="translate(-8, 766)" opacity="0.92">
          <path
            d="M28 0 Q54 0 58 24 L62 56 L104 68 Q120 74 120 92 V260 H0 V74 Q0 58 14 54 L24 24 Q28 0 28 0 Z"
            fill="#DCBB91"
            stroke="#AD8455"
            strokeWidth="4.5"
          />
          <circle cx="42" cy="24" r="9" fill="#FBF1D0" stroke="#AD8455" strokeWidth="3.5" />
          <path d="M20 96 V220 M42 84 V235 M78 96 V218 M98 112 V200" stroke="#C6A074" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
        </g>

        {/* Left whitewashed kitchen cabinet */}
        <g transform="translate(-14, 962)">
          <rect x="0" y="0" width="180" height="24" rx="6" fill="#E6C392" stroke="#B78D5B" strokeWidth="4" />
          <rect x="0" y="24" width="166" height="210" fill="#F6EBCE" stroke="#C5B08B" strokeWidth="4" />
          <rect x="18" y="48" width="128" height="106" rx="8" fill="#EFE0BE" stroke="#C5B08B" strokeWidth="3.5" />
          <circle cx="72" cy="96" r="10" fill="#C29463" stroke="#8C6239" strokeWidth="3" />
        </g>

        {/* Right oak cabinet + lower potted plant */}
        <g transform="translate(538, 948)">
          <g transform="translate(158, -96)">
            <polygon points="-32,96 32,96 24,38 -24,38" fill="#C98A63" stroke="#8C5939" strokeWidth="4" />
            <rect x="-36" y="26" width="72" height="16" rx="5" fill="#D9986E" stroke="#8C5939" strokeWidth="4" />
            <path d="M-2 28 Q-28 -18 -8 -42 Q8 -12 -2 28 Z" fill="#7CA86E" stroke="#4D7041" strokeWidth="3" />
            <path d="M4 28 Q34 -14 26 -38 Q6 -12 4 28 Z" fill="#8EBC7F" stroke="#4D7041" strokeWidth="3" />
            <path d="M0 28 Q-44 8 -34 -24 Q-10 -6 0 28 Z" fill="#88B579" stroke="#4D7041" strokeWidth="3" />
            <path d="M2 28 Q46 8 36 -22 Q12 -4 2 28 Z" fill="#749E66" stroke="#4D7041" strokeWidth="3" />
          </g>
          <rect x="-10" y="0" width="240" height="28" rx="6" fill="#E3BC86" stroke="#B0814C" strokeWidth="4" />
          <rect x="6" y="28" width="224" height="230" fill="url(#cl-wood-cab)" stroke="#AE804D" strokeWidth="4" />
          <line x1="184" y1="28" x2="184" y2="258" stroke="#AE804D" strokeWidth="4" />
          <rect x="160" y="138" width="12" height="26" rx="6" fill="#BA8852" stroke="#8A5E31" strokeWidth="2.5" />
          <rect x="200" y="138" width="12" height="26" rx="6" fill="#BA8852" stroke="#8A5E31" strokeWidth="2.5" />
        </g>

        {/* Top-left leafy lemon branch */}
        <g>
          <path d="M-12 -10 Q72 48 168 30 Q220 18 264 -10" fill="none" stroke="#845834" strokeWidth="9" strokeLinecap="round" />
          <path d="M62 28 Q96 86 116 146" fill="none" stroke="#845834" strokeWidth="6" strokeLinecap="round" />
          {/* Leaves */}
          <g fill="#7FA96B" stroke="#4E7340" strokeWidth="3.5" strokeLinejoin="round">
            <path d="M52 28 Q10 62 -10 100 Q46 96 76 58 Z" />
            <path d="M126 32 Q122 80 156 106 Q178 66 150 32 Z" />
            <path d="M168 30 Q208 62 252 62 Q232 24 190 18 Z" />
            <path d="M36 96 Q2 138 14 180 Q54 148 56 106 Z" />
            <path d="M18 158 Q-4 192 26 218 Q52 184 36 158 Z" />
          </g>
          {/* Hanging plump lemon */}
          <g transform="translate(76, 128) rotate(-14)">
            <ellipse cx="0" cy="0" rx="42" ry="50" fill="url(#cl-lemon-grad)" stroke="#C28D17" strokeWidth="4" />
            <ellipse cx="0" cy="49" rx="10" ry="7" fill="#E3AD20" stroke="#C28D17" strokeWidth="3" />
            <ellipse cx="-14" cy="-16" rx="9" ry="18" fill="#FFF8B8" opacity="0.55" transform="rotate(14 -14 -16)" />
          </g>
        </g>

        {/* Mid-left leafy lemon branch */}
        <g transform="translate(-8, 340)">
          <path d="M0 0 Q56 42 86 98" fill="none" stroke="#845834" strokeWidth="7" strokeLinecap="round" />
          <g fill="#83AD70" stroke="#4E7340" strokeWidth="3.5" strokeLinejoin="round">
            <path d="M24 22 Q68 2 108 18 Q80 54 34 42 Z" />
            <path d="M62 66 Q116 62 146 86 Q106 108 66 84 Z" />
            <path d="M26 52 Q-12 72 -8 106 Q28 96 42 66 Z" />
          </g>
          <g transform="translate(14, 122) rotate(16)">
            <ellipse cx="0" cy="0" rx="34" ry="42" fill="url(#cl-lemon-grad)" stroke="#C28D17" strokeWidth="3.5" />
            <ellipse cx="-10" cy="-14" rx="7" ry="14" fill="#FFF8B8" opacity="0.55" />
          </g>
          <g transform="translate(86, 124) rotate(-20)">
            <ellipse cx="0" cy="0" rx="38" ry="46" fill="url(#cl-lemon-grad)" stroke="#C28D17" strokeWidth="3.5" />
            <ellipse cx="-12" cy="-14" rx="8" ry="15" fill="#FFF8B8" opacity="0.55" />
          </g>
        </g>

        {/* Warm wooden countertop table */}
        <g>
          <rect x="-10" y="1182" width="776" height="172" fill="url(#cl-counter)" stroke="#A77943" strokeWidth="5" />
          {/* Soft wood grain lines */}
          <path
            d="M0 1212 H756 M24 1258 Q180 1244 330 1262 T756 1252 M0 1304 Q240 1288 490 1310 T756 1296"
            fill="none"
            stroke="#BE8D4F"
            strokeWidth="3.5"
            opacity="0.45"
          />
          {/* Top edge sunlit highlight */}
          <line x1="0" y1="1192" x2="756" y2="1192" stroke="#F8DEA8" strokeWidth="5" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}
