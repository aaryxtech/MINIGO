import { useState } from 'react';
import { Settings } from 'lucide-react';
import minigoMark from '../assets/images/minigo_mark.png';
import minigoWordmark from '../assets/images/minigo_wordmark.png';
import minigoMarkDark from '../assets/images/minigo_mark_dark.png';
import minigoWordmarkDark from '../assets/images/minigo_wordmark_dark.png';
import neonDriftImg from '../assets/images/neon_drift.png';
import fluxSnakeImg from '../assets/images/flux_snake.png';
import echoTilesImg from '../assets/images/echo_tiles.png';
import orbBreakerImg from '../assets/images/orb_breaker.png';
import { Thumb2048Lime, ThumbGridMatch } from './GameThumbnails';
import { CutLemonThumb } from './CutLemonThumb';
import { CutLemonGame } from './CutLemonGame';
import { SettingsView, type AppPreferences } from './SettingsView';
import { ThemeToggle } from './ThemeToggle';

export type HubTab = 'games' | 'settings';

interface GameItem {
  id: string;
  title: string;
  category: string;
  image?: string;
  customThumb?: '2048' | 'grid-match' | 'cut-lemon';
  playable?: boolean;
}

const ALL_GAMES: GameItem[] = [
  { id: 'cut-lemon', title: 'Cut the lemon', category: 'Perfect', customThumb: 'cut-lemon', playable: true },
  { id: 'flux-snake', title: 'Flux Snake', category: 'Arcade', image: fluxSnakeImg },
  { id: 'echo-tiles', title: 'Echo Tiles', category: 'Memory', image: echoTilesImg },
  { id: 'orb-breaker', title: 'Orb Breaker', category: 'Action', image: orbBreakerImg },
  { id: '2048-lime', title: '2048 Lime', category: 'Puzzle', customThumb: '2048' },
  { id: 'grid-match', title: 'Grid Match', category: 'Memory', customThumb: 'grid-match' },
];

interface GamesHubProps {
  visible: boolean;
  isDark: boolean;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  preferences: AppPreferences;
  onTogglePreference: (key: keyof AppPreferences) => void;
  onReplaySplash: () => void;
  onResetPreferences: () => void;
}

/** Custom filled gamepad icon matching the exact rounded silhouette inside the bottom nav pill */
function GamepadNavIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 28 20"
      className="h-[19px] w-[24px] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8.5 3.5h11c3.8 0 6.5 3.3 6.5 7.4 0 3-1.6 5.6-3.9 5.6-1.4 0-2.5-.9-3.6-2.1-.6-.7-1.4-1-2.3-1h-4.4c-.9 0-1.7.3-2.3 1-1.1 1.2-2.2 2.1-3.6 2.1C3.6 16.5 2 13.9 2 10.9 2 6.8 4.7 3.5 8.5 3.5Z"
        fill={active ? '#caf708' : 'none'}
        stroke={active ? '#caf708' : 'currentColor'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Left D-pad */}
      <path
        d="M8.5 7.4v4.2M6.4 9.5h4.2"
        stroke={active ? '#3a3b38' : 'currentColor'}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Right buttons */}
      <circle cx="18.2" cy="8.2" r="1.05" fill={active ? '#3a3b38' : 'currentColor'} />
      <circle cx="20.4" cy="10.4" r="1.05" fill={active ? '#3a3b38' : 'currentColor'} />
    </svg>
  );
}

/** Small solid black right-pointing triangle inside the lime play circles */
function PlayTriangle({ className = 'h-[10px] w-[10px]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`${className} translate-x-[0.5px]`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M2.6 1.55c0-.5.55-.8.98-.54l7.1 4.45a.63.63 0 0 1 0 1.08l-7.1 4.45a.63.63 0 0 1-.98-.54V1.55Z" />
    </svg>
  );
}

export function GamesHub({
  visible,
  isDark,
  onToggleTheme,
  preferences,
  onTogglePreference,
  onReplaySplash,
  onResetPreferences,
}: GamesHubProps) {
  const [activeTab, setActiveTab] = useState<HubTab>('games');
  const [isCutLemonOpen, setIsCutLemonOpen] = useState(false);

  const handleTabChange = (next: HubTab) => {
    if (next === activeTab) return;
    if (preferences.haptics && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(8);
    }
    setActiveTab(next);
  };

  const handleOpenGame = (game: GameItem) => {
    if (!game.playable) return;
    if (preferences.haptics && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(12);
    }
    if (game.id === 'cut-lemon') {
      setIsCutLemonOpen(true);
    }
  };

  return (
    <>
      <div
        className={`hub-canvas-pattern min-h-dvh w-full transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.985]'
        }`}
      >
        {/* Responsive container: locks proportions cleanly across all devices and safe areas */}
        <div className="mx-auto flex min-h-dvh w-full max-w-[460px] sm:max-w-[560px] md:max-w-[740px] lg:max-w-[820px] flex-col overflow-x-clip pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] min-[390px]:pl-[max(18px,env(safe-area-inset-left))] min-[390px]:pr-[max(18px,env(safe-area-inset-right))] sm:px-6 pt-[max(28px,env(safe-area-inset-top))] sm:pt-[max(36px,env(safe-area-inset-top))] pb-[calc(96px+env(safe-area-inset-bottom))]">
        {/* Top Bar: MINIGO logo lockup (left) + Animated Dark Mode Toggle (right) */}
        <header className="flex items-center justify-between pt-1 pb-5 sm:pb-6">
          <div className="flex items-center gap-2.5 sm:gap-3 -translate-y-[5px]">
            {/* Both logo variants pre-mounted for zero-decode opacity crossfade */}
            <div className="relative h-[29px] sm:h-[33px]">
              <img
                src={minigoMark}
                alt="MINIGO mark"
                className={`theme-logo-layer h-full w-auto object-contain select-none transition-opacity duration-[240ms] ease-out ${
                  isDark ? 'opacity-0' : 'opacity-100'
                }`}
                draggable={false}
              />
              <img
                src={minigoMarkDark}
                alt=""
                aria-hidden="true"
                className={`theme-logo-layer pointer-events-none absolute inset-0 h-full w-auto object-contain select-none transition-opacity duration-[240ms] ease-out ${
                  isDark ? 'opacity-100' : 'opacity-0'
                }`}
                draggable={false}
              />
            </div>
            <div className="relative h-[15px] sm:h-[17px]">
              <img
                src={minigoWordmark}
                alt="MINIGO"
                className={`theme-logo-layer h-full w-auto object-contain select-none transition-opacity duration-[240ms] ease-out ${
                  isDark ? 'opacity-0' : 'opacity-100'
                }`}
                draggable={false}
              />
              <img
                src={minigoWordmarkDark}
                alt=""
                aria-hidden="true"
                className={`theme-logo-layer pointer-events-none absolute inset-0 h-full w-auto object-contain select-none transition-opacity duration-[240ms] ease-out ${
                  isDark ? 'opacity-100' : 'opacity-0'
                }`}
                draggable={false}
              />
            </div>
          </div>

          <div className="-translate-y-[3px]">
            <ThemeToggle
              isDark={isDark}
              onToggle={onToggleTheme}
              reducedMotion={preferences.reducedMotion}
            />
          </div>
        </header>

        {/* Active Tab Content */}
        <main className="flex-1">
          {activeTab === 'games' ? (
            <div className="animate-tab-in">
              {/* Hero Heading Block */}
              <div className="mt-1 sm:mt-2">
                <h1 className="text-[clamp(21px,6.8vw,36px)] md:text-[40px] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#111210] dark:text-[#f2f4ec] whitespace-nowrap transition-colors duration-300">
                  PLAY SOMETHING FUN<span className="text-[#d6fc1e]">.</span>
                </h1>
                <p className="mt-1.5 text-[clamp(14px,3.9vw,17px)] font-normal tracking-[-0.005em] text-[#3f413c] dark:text-[#a2a898] transition-colors duration-300">
                  Pick a game. Jump right in.
                </p>
              </div>

              {/* Featured Game Card — visual only, game intentionally non-playable */}
              <section
                aria-label="Featured game"
                className="minigo-featured-card mt-5 sm:mt-6 rounded-[20px] p-3 sm:p-4 transition-colors duration-300"
              >
                <div className="flex items-stretch gap-3 min-[390px]:gap-3.5 sm:gap-5">
                  {/* Left Square Artwork */}
                  <div className="relative aspect-square w-[43%] min-[390px]:w-[46%] sm:w-[42%] max-w-[230px] shrink-0 overflow-hidden rounded-[15px] bg-[#0f130d]">
                    <img
                      src={neonDriftImg}
                      alt="Neon Drift arcade drifting cars on glowing lime grid"
                      className="h-full w-full scale-[1.03] object-cover select-none"
                      draggable={false}
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Right Details Column */}
                  <div className="flex flex-1 flex-col justify-between py-0.5 sm:py-1 min-w-0">
                    <div>
                      <span className="inline-flex w-fit items-center rounded-full bg-[#d8fa32] px-2.5 sm:px-3 py-[3px] text-[10px] sm:text-[11px] font-bold tracking-[0.04em] text-[#111210] uppercase">
                        FEATURED
                      </span>
                      <h2 className="mt-2 min-[390px]:mt-2.5 sm:mt-3 text-[clamp(17px,5vw,24px)] font-extrabold leading-tight tracking-[-0.02em] text-[#111210] dark:text-[#f4f6ee] transition-colors duration-300">
                        Neon Drift
                      </h2>
                      <p className="mt-1 min-[390px]:mt-1.5 text-[clamp(11.5px,3.1vw,14px)] leading-[1.38] text-[#3a3c36] dark:text-[#a2a899] transition-colors duration-300">
                        High-speed arcade drifting across glowing city grids.
                      </p>
                    </div>

                    <div className="mt-2.5 min-[390px]:mt-3 flex justify-end">
                      <div
                        aria-disabled="true"
                        className="inline-flex items-center gap-1.5 min-[390px]:gap-2 rounded-full bg-[#d8fb2c] pl-3 min-[390px]:pl-3.5 sm:pl-4 pr-1.5 min-[390px]:pr-2 sm:pr-2.5 py-[6px] min-[390px]:py-[6.5px] sm:py-[8px] text-[12px] min-[390px]:text-[12.5px] sm:text-[13.5px] font-bold text-[#111210] select-none whitespace-nowrap"
                      >
                        <span>Play Now</span>
                        <span className="flex h-[17px] w-[17px] min-[390px]:h-[18px] min-[390px]:w-[18px] sm:h-[20px] sm:w-[20px] items-center justify-center rounded-full bg-[#111210] text-white">
                          <PlayTriangle className="h-[8px] w-[8px] sm:h-[9px] sm:w-[9px]" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* ALL GAMES Section */}
              <section aria-label="All games" className="mt-6 sm:mt-7">
                <h2 className="text-[14.5px] sm:text-[15.5px] font-extrabold tracking-[0.01em] text-[#111210] dark:text-[#f2f4ec] uppercase transition-colors duration-300">
                  ALL GAMES
                </h2>

                <div className="mt-3 sm:mt-3.5 grid grid-cols-1 min-[340px]:grid-cols-2 gap-2.5 min-[390px]:gap-3 sm:gap-3.5">
                  {ALL_GAMES.map((game) => {
                    const isPlayable = Boolean(game.playable);
                    return (
                      <article
                        key={game.id}
                        role={isPlayable ? 'button' : undefined}
                        tabIndex={isPlayable ? 0 : undefined}
                        aria-label={isPlayable ? `Play ${game.title}` : undefined}
                        onClick={isPlayable ? () => handleOpenGame(game) : undefined}
                        onKeyDown={
                          isPlayable
                            ? (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleOpenGame(game);
                                }
                              }
                            : undefined
                        }
                        className={`minigo-card relative flex items-center gap-2 min-[390px]:gap-2.5 sm:gap-3.5 rounded-[16px] p-2 sm:p-3 min-h-[72px] min-[390px]:min-h-[78px] sm:min-h-[92px] select-none min-w-0 transition-[color,background-color,border-color,transform] duration-200 ${
                          isPlayable
                            ? 'group cursor-pointer hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#caf708]'
                            : ''
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="h-[48px] w-[48px] min-[375px]:h-[54px] min-[375px]:w-[54px] min-[390px]:h-[60px] min-[390px]:w-[60px] sm:h-[72px] sm:w-[72px] shrink-0 overflow-hidden rounded-[12px] bg-[#f4f5f0] dark:bg-[#23281e]">
                          {game.image ? (
                            <img
                              src={game.image}
                              alt={game.title}
                              className="h-full w-full scale-[1.04] object-cover"
                              draggable={false}
                              referrerPolicy="no-referrer"
                            />
                          ) : game.customThumb === 'cut-lemon' ? (
                            <CutLemonThumb />
                          ) : game.customThumb === '2048' ? (
                            <Thumb2048Lime />
                          ) : (
                            <ThumbGridMatch />
                          )}
                        </div>

                        {/* Title & Category */}
                        <div className="flex min-w-0 flex-1 flex-col self-stretch pt-0.5 sm:pt-1.5 pr-1">
                          <h3 className="text-[12.5px] min-[390px]:text-[13.5px] sm:text-[15.5px] font-extrabold leading-tight tracking-[-0.015em] text-[#111210] dark:text-[#f2f4ec] truncate transition-colors duration-300">
                            {game.title}
                          </h3>
                          <p className="mt-0.5 pr-6 text-[11px] min-[390px]:text-[11.5px] sm:text-[13px] font-normal text-[#4b4e47] dark:text-[#989e8e] truncate transition-colors duration-300">
                            {game.category}
                          </p>
                        </div>

                        {/* Bright Lime Circular Play Badge */}
                        <span
                          aria-hidden="true"
                          className={`absolute right-2 bottom-2 min-[390px]:right-2.5 min-[390px]:bottom-2.5 sm:right-3 sm:bottom-3 flex h-[22px] w-[22px] min-[390px]:h-[26px] min-[390px]:w-[26px] sm:h-[28px] sm:w-[28px] items-center justify-center rounded-full bg-[#d6fc20] text-[#111210] ${
                            isPlayable ? 'transition-transform duration-150 group-hover:scale-105 shadow-[0_2px_6px_rgba(17,18,16,0.16)]' : ''
                          }`}
                        >
                          <PlayTriangle className="h-[8px] w-[8px] min-[390px]:h-[9px] min-[390px]:w-[9px] sm:h-[10px] sm:w-[10px]" />
                        </span>
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          ) : (
            <SettingsView
              preferences={preferences}
              isDark={isDark}
              onToggleTheme={onToggleTheme}
              onTogglePreference={onTogglePreference}
              onReplaySplash={onReplaySplash}
              onResetPreferences={onResetPreferences}
            />
          )}
        </main>
        </div>
      </div>

      {/* Floating Bottom Translucent Capsule Tab Bar — pinned directly to viewport outside transformed wrapper */}
      <nav
        aria-label="Primary navigation"
        className={`pointer-events-none fixed inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] z-40 flex justify-center transition-opacity duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="minigo-nav-capsule pointer-events-auto relative flex h-[54px] sm:h-[58px] max-w-[calc(100vw-24px)] items-center rounded-full p-[5px]">
          {/* Animated sliding pill highlight behind the active tab */}
          <span
            aria-hidden="true"
            className="minigo-nav-pill-active pointer-events-none absolute top-[5px] bottom-[5px] left-[5px] w-[calc(50%-5px)] rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: activeTab === 'games' ? 'translateX(0%)' : 'translateX(100%)',
            }}
          />

          <button
            type="button"
            onClick={() => handleTabChange('games')}
            aria-current={activeTab === 'games' ? 'page' : undefined}
            className={`relative z-10 flex h-full w-[clamp(116px,36vw,144px)] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] sm:text-[15.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#caf708] ${
              activeTab === 'games'
                ? 'text-[#caf708]'
                : 'text-[#d8dad4] hover:text-white'
            }`}
          >
            <GamepadNavIcon active={activeTab === 'games'} />
            <span>Games</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('settings')}
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`relative z-10 flex h-full w-[clamp(116px,36vw,144px)] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] sm:text-[15.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#caf708] ${
              activeTab === 'settings'
                ? 'text-[#caf708]'
                : 'text-[#d8dad4] hover:text-white'
            }`}
          >
            <Settings
              className="h-[19px] w-[19px] shrink-0"
              strokeWidth={activeTab === 'settings' ? 2.1 : 1.7}
            />
            <span>Settings</span>
          </button>
        </div>
      </nav>

      {/* Full-screen Cut the lemon game (Title screen -> Gameplay) */}
      {isCutLemonOpen && (
        <CutLemonGame
          onExit={() => setIsCutLemonOpen(false)}
          initialSoundEnabled={preferences.soundEffects}
        />
      )}
    </>
  );
}
