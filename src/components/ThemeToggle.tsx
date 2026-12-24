import type { MouseEvent } from 'react';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: (origin?: { x: number; y: number }) => void;
  reducedMotion?: boolean;
}

export function ThemeToggle({
  isDark,
  onToggle,
  reducedMotion = false,
}: ThemeToggleProps) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onToggle({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      onClick={handleClick}
      className={`group relative flex h-[34px] w-[62px] shrink-0 cursor-pointer items-center rounded-full p-[4px] select-none transition-[background-color,border-color] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111210] dark:focus-visible:outline-[#d6f827] ${
        isDark
          ? 'bg-[#1a1e18] border border-[#d6f827]/35 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]'
          : 'bg-[#e6e8df] border border-[#cfd3c6]/80 shadow-[inset_0_1px_2px_rgba(24,28,16,0.1)]'
      }`}
    >
      {/* Decorative micro-stars visible in Dark Mode (left side) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-[10px] top-[9px] h-[3px] w-[3px] rounded-full bg-[#d6f827] transition-[opacity,transform] duration-[260ms] ease-out ${
          isDark ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        } ${isDark && !reducedMotion ? 'animate-star-twinkle-a' : ''}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-[18px] bottom-[9px] h-[2px] w-[2px] rounded-full bg-[#f4f6ee] transition-[opacity,transform] duration-[260ms] ease-out ${
          isDark ? 'opacity-90 scale-100' : 'opacity-0 scale-50'
        } ${isDark && !reducedMotion ? 'animate-star-twinkle-b' : ''}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-[22px] top-[11px] h-[2px] w-[2px] rounded-full bg-[#d6f827]/80 transition-[opacity,transform] duration-[260ms] ease-out ${
          isDark ? 'opacity-80 scale-100' : 'opacity-0 scale-50'
        }`}
      />

      {/* Subtle mini dot hint in Light Mode (right side) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-[12px] h-[4px] w-[4px] rounded-full bg-[#9aa08f]/60 transition-[opacity,transform] duration-[260ms] ease-out ${
          isDark ? 'opacity-0 scale-50' : 'opacity-100 scale-100'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-[19px] top-[11px] h-[2.5px] w-[2.5px] rounded-full bg-[#b5baa9]/65 transition-[opacity,transform] duration-[260ms] ease-out ${
          isDark ? 'opacity-0 scale-50' : 'opacity-100 scale-100'
        }`}
      />

      {/* Sliding GPU-composited thumb holding morphing Sun / Moon icons */}
      <span
        className={`theme-toggle-thumb relative z-10 flex h-[26px] w-[26px] items-center justify-center rounded-full shadow-sm will-change-transform ${
          reducedMotion
            ? ''
            : 'transition-[transform,background-color] duration-[320ms] ease-[cubic-bezier(0.34,1.4,0.64,1)]'
        } ${
          isDark
            ? 'translate-x-[26px] bg-[#d6f827] text-[#111210]'
            : 'translate-x-0 bg-white text-[#151713]'
        }`}
      >
        {/* Sun Icon (active in Light Mode) */}
        <svg
          viewBox="0 0 24 24"
          className={`absolute h-[15px] w-[15px] transition-[opacity,transform] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark
              ? 'rotate-90 scale-0 opacity-0'
              : 'rotate-0 scale-100 opacity-100'
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity="0.18" />
          <path d="M12 2.6v2.2M12 19.2v2.2M4.9 4.9l1.55 1.55M17.55 17.55l1.55 1.55M2.6 12h2.2M19.2 12h2.2M4.9 19.1l1.55-1.55M17.55 6.45l1.55-1.55" />
        </svg>

        {/* Moon Icon (active in Dark Mode) */}
        <svg
          viewBox="0 0 24 24"
          className={`absolute h-[14.5px] w-[14.5px] transition-[opacity,transform] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark
              ? 'rotate-0 scale-100 opacity-100'
              : '-rotate-90 scale-0 opacity-0'
          }`}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M20.35 14.32A8.5 8.5 0 0 1 9.68 3.65a.75.75 0 0 0-.96-.93A10 10 0 1 0 21.28 15.28a.75.75 0 0 0-.93-.96Z" />
        </svg>
      </span>
    </button>
  );
}
