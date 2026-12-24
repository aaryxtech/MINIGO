import { useEffect, useState } from 'react';
import minigoMark from '../assets/images/minigo_mark.png';
import minigoWordmark from '../assets/images/minigo_wordmark.png';
import minigoMarkDark from '../assets/images/minigo_mark_dark.png';
import minigoWordmarkDark from '../assets/images/minigo_wordmark_dark.png';

interface SplashScreenProps {
  /** Whether the splash screen is currently fading/transitioning out */
  isExiting: boolean;
  /** Called when the under-4s loading animation completes */
  onComplete: () => void;
  /** Respect user reduced-motion preference */
  reducedMotion?: boolean;
  /** Active theme */
  isDark?: boolean;
}

const LOAD_DURATION_MS = 2750; // Completes well under 4 seconds including transition
const HOLD_AFTER_FULL_MS = 180;

export function SplashScreen({
  isExiting,
  onComplete,
  reducedMotion = false,
  isDark = false,
}: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    let timeoutId = 0;
    const duration = reducedMotion ? 1100 : LOAD_DURATION_MS;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);

      // Smooth natural progress curve (swift start, brief mid glide, crisp finish)
      const eased =
        t < 0.35
          ? (t / 0.35) * 0.48
          : t < 0.7
            ? 0.48 + ((t - 0.35) / 0.35) * 0.3
            : 0.78 + (1 - Math.pow(1 - (t - 0.7) / 0.3, 2)) * 0.22;

      setProgress(Math.min(100, Math.round(eased * 1000) / 10));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        timeoutId = window.setTimeout(() => {
          onComplete();
        }, HOLD_AFTER_FULL_MS);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
    };
  }, [onComplete, reducedMotion]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#f4f3ee] dark:bg-[#0e110c] select-none transition-all duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting
          ? 'pointer-events-none opacity-0 scale-[1.035]'
          : 'opacity-100 scale-100'
      }`}
      aria-label="Loading MINIGO"
      role="status"
      aria-live="polite"
    >
      {/* Top-left layered organic waves, contour lines, and neon lime corner blob */}
      <svg
        className="pointer-events-none absolute top-0 left-0 h-[44vh] max-h-[580px] w-[72vw] max-w-[560px]"
        viewBox="0 0 540 500"
        fill="none"
        preserveAspectRatio="xMinYMin slice"
        aria-hidden="true"
      >
        {/* Outer soft beige / dark olive sweeping wave */}
        <path
          d="M0 0 H452 C438 115 392 215 292 272 C192 329 90 342 0 432 Z"
          fill={isDark ? '#1a2016' : '#e6e2d9'}
          opacity={isDark ? '0.9' : '0.72'}
        />
        {/* Lighter inner layered ribbon */}
        <path
          d="M0 0 H332 C310 95 256 178 168 232 C108 269 48 310 0 385 Z"
          fill={isDark ? '#232a1d' : '#dcd8ce'}
          opacity={isDark ? '0.78' : '0.58'}
        />
        {/* Sweeping thin contour curve 1 */}
        <path
          d="M448 -10 C425 140 345 255 182 322 C96 357 38 395 -10 462"
          stroke={isDark ? '#323a2a' : '#d1ccc0'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Sweeping thin contour curve 2 (upper-right faint arc) */}
        <path
          d="M525 -10 C505 110 450 205 322 252 C276 269 240 278 214 290"
          stroke={isDark ? '#283021' : '#d9d4c8'}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Bright neon lime top-left corner blob */}
        <path
          d="M0 0 H224 C206 94 128 164 0 212 Z"
          fill="#d6f827"
        />
        {/* Small neon lime floating accent dot */}
        <circle cx="77" cy="244" r="16.5" fill="#d2f81f" />
      </svg>

      {/* Upper-right soft tilted plus icon */}
      <svg
        className={`pointer-events-none absolute top-[12.5%] right-[6.5%] w-[64px] sm:w-[78px] md:w-[88px] h-auto ${
          reducedMotion ? '' : 'animate-plus-a'
        }`}
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
      >
        <rect x="40" y="10" width="40" height="100" rx="18" fill={isDark ? '#1e2419' : '#e2ded4'} />
        <rect x="10" y="40" width="100" height="40" rx="18" fill={isDark ? '#1e2419' : '#e2ded4'} />
      </svg>

      {/* Lower-left soft tilted plus icon */}
      <svg
        className={`pointer-events-none absolute bottom-[14.5%] left-[5.5%] w-[58px] sm:w-[72px] md:w-[82px] h-auto ${
          reducedMotion ? '' : 'animate-plus-b'
        }`}
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
      >
        <rect x="41" y="11" width="38" height="98" rx="17" fill={isDark ? '#1e2419' : '#e2ded4'} />
        <rect x="11" y="41" width="98" height="38" rx="17" fill={isDark ? '#1e2419' : '#e2ded4'} />
      </svg>

      {/* Bottom-right layered organic waves, arcs, and bright neon lime mound */}
      <svg
        className="pointer-events-none absolute right-0 bottom-0 h-[40vh] max-h-[540px] w-[72vw] max-w-[540px]"
        viewBox="0 0 540 500"
        fill="none"
        preserveAspectRatio="xMaxYMax slice"
        aria-hidden="true"
      >
        {/* Soft gray / dark olive outer curved sweep */}
        <path
          d="M540 165 C430 165 372 252 385 370 C392 435 372 475 330 505 H540 Z"
          fill={isDark ? '#1e2419' : '#e2ded4'}
          opacity={isDark ? '0.92' : '0.82'}
        />
        {/* Faint curved arc line sweeping bottom-center to top-right */}
        <path
          d="M170 510 C220 340 340 232 545 208"
          stroke={isDark ? '#323a2a' : '#d1ccc0'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Faint neon-lime thin sweeping arc line */}
        <path
          d="M202 510 C252 365 372 268 545 236"
          stroke="#c3e847"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity={isDark ? '0.55' : '0.85'}
        />
        {/* Bright neon lime bottom-right organic hill */}
        <path
          d="M540 250 C362 248 238 358 198 505 H540 Z"
          fill="#d6f827"
        />
      </svg>

      {/* Centered MINIGO Brand Lockup + Progress Bar */}
      <div className="relative z-10 flex w-full max-w-[320px] sm:max-w-[350px] flex-col items-center px-6">
        <div
          className={`flex flex-col items-center ${
            reducedMotion ? '' : 'animate-logo-enter'
          }`}
        >
          {/* Exact MINIGO Icon Mark — scaled compactly */}
          <img
            src={isDark ? minigoMarkDark : minigoMark}
            alt="MINIGO logo"
            className="w-[152px] sm:w-[168px] h-auto select-none object-contain"
            draggable={false}
          />

          {/* Exact MINIGO Wordmark — scaled compactly */}
          <img
            src={isDark ? minigoWordmarkDark : minigoWordmark}
            alt="MINIGO"
            className="mt-1 w-[158px] sm:w-[174px] h-auto select-none object-contain"
            draggable={false}
          />
        </div>

        {/* Sleek Pill Progress Bar Track + Animated Lime Fill */}
        <div
          className="mt-6 sm:mt-7 h-[9px] w-[158px] sm:w-[174px] overflow-hidden rounded-full bg-[#e1ddd2] dark:bg-[#242a20]"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Loading progress"
        >
          <div
            className={`h-full rounded-full bg-[#d6f821] ${
              reducedMotion ? '' : 'loading-bar-shimmer'
            }`}
            style={{
              width: `${progress}%`,
              transition: reducedMotion ? 'none' : 'width 80ms linear',
            }}
          />
        </div>

        {/* Animated LOADING text with wave dots + Live Percentage */}
        <div className="mt-3 flex w-[158px] sm:w-[174px] items-center justify-between font-ui text-[11px] sm:text-[11.5px] font-medium text-[#222320] dark:text-[#e6eadf]">
          <span
            className={`inline-flex items-center tracking-[0.22em] ${
              reducedMotion ? '' : 'animate-loading-text'
            }`}
          >
            LOADING
            <span className="inline-flex items-center tracking-normal ml-[1px]" aria-hidden="true">
              <span className={reducedMotion ? '' : 'animate-loading-dot-1'}>.</span>
              <span className={reducedMotion ? '' : 'animate-loading-dot-2'}>.</span>
              <span className={reducedMotion ? '' : 'animate-loading-dot-3'}>.</span>
            </span>
          </span>
          <span className="tabular-nums font-semibold tracking-[0.04em] text-[#222320] dark:text-[#d6f827]">
            {Math.round(progress)}%
          </span>
        </div>
      </div>
    </div>
  );
}
