import { RotateCcw, Volume2, Vibrate, Sparkles, Bell, Moon } from 'lucide-react';

export interface AppPreferences {
  soundEffects: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  notifications: boolean;
}

interface SettingsViewProps {
  preferences: AppPreferences;
  isDark: boolean;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onTogglePreference: (key: keyof AppPreferences) => void;
  onReplaySplash: () => void;
  onResetPreferences: () => void;
}

interface ToggleRowProps {
  icon: typeof Volume2;
  title: string;
  description: string;
  checked: boolean;
  onToggle: (origin?: { x: number; y: number }) => void;
}

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onToggle,
}: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1">
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${
            checked
              ? 'bg-[#d8fa32] text-[#111210]'
              : 'bg-[#f1f2ec] dark:bg-[#23281e] text-[#4c4f48] dark:text-[#a9afa0]'
          }`}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="text-[14.5px] font-bold text-[#111210] dark:text-[#f2f4ec] leading-tight">
            {title}
          </p>
          <p className="mt-0.5 text-[12.5px] text-[#5c5f58] dark:text-[#9da394] leading-snug">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          onToggle({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          });
        }}
        className={`relative h-[28px] w-[50px] shrink-0 cursor-pointer rounded-full p-[3px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111210] dark:focus-visible:outline-[#d6f827] ${
          checked ? 'bg-[#d6f827]' : 'bg-[#d8dad1] dark:bg-[#2c3226]'
        }`}
      >
        <span
          className={`block h-[22px] w-[22px] rounded-full transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] shadow-sm ${
            checked
              ? 'translate-x-[22px] bg-[#111210]'
              : 'translate-x-0 bg-white dark:bg-[#9aa191]'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsView({
  preferences,
  isDark,
  onToggleTheme,
  onTogglePreference,
  onReplaySplash,
  onResetPreferences,
}: SettingsViewProps) {
  return (
    <div className="animate-tab-in">
      <div className="mt-1 sm:mt-2">
        <h1 className="text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#111210] dark:text-[#f2f4ec]">
          SETTINGS<span className="text-[#cbf508]">.</span>
        </h1>
        <p className="mt-1.5 text-[15px] sm:text-[16px] font-normal text-[#3f413c] dark:text-[#9fa596]">
          Tune your experience and preferences.
        </p>
      </div>

      {/* Preferences Card */}
      <section className="mt-6 minigo-featured-card rounded-[22px] px-4 py-3 sm:px-5 sm:py-4 transition-colors duration-300">
        <p className="mb-1.5 text-[11px] font-bold tracking-[0.08em] text-[#6d7068] dark:text-[#8d9384]">
          PREFERENCES
        </p>
        <div className="divide-y divide-[#eceee6] dark:divide-white/[0.07]">
          <ToggleRow
            icon={Moon}
            title="Dark Mode"
            description="Switch between crisp light and obsidian theme"
            checked={isDark}
            onToggle={onToggleTheme}
          />
          <ToggleRow
            icon={Volume2}
            title="Sound Effects"
            description="Play audio feedback on taps and menus"
            checked={preferences.soundEffects}
            onToggle={() => onTogglePreference('soundEffects')}
          />
          <ToggleRow
            icon={Vibrate}
            title="Haptic Feedback"
            description="Subtle vibration when switching tabs"
            checked={preferences.haptics}
            onToggle={() => onTogglePreference('haptics')}
          />
          <ToggleRow
            icon={Sparkles}
            title="Reduced Motion"
            description="Minimize floating shapes and transitions"
            checked={preferences.reducedMotion}
            onToggle={() => onTogglePreference('reducedMotion')}
          />
          <ToggleRow
            icon={Bell}
            title="New Game Alerts"
            description="Stay notified when fresh titles arrive"
            checked={preferences.notifications}
            onToggle={() => onTogglePreference('notifications')}
          />
        </div>
      </section>

      {/* Actions Card */}
      <section className="mt-4 minigo-card rounded-[20px] p-4 sm:p-5 transition-colors duration-300">
        <p className="mb-3 text-[11px] font-bold tracking-[0.08em] text-[#6d7068] dark:text-[#8d9384]">
          EXPERIENCE
        </p>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onReplaySplash}
            className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#d8fa32] px-5 py-2.5 text-[13.5px] font-bold text-[#111210] transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111210] dark:focus-visible:outline-[#d6f827]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.4} />
            Replay Splash Screen
          </button>
          <button
            type="button"
            onClick={onResetPreferences}
            className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#f0f1ea] dark:bg-[#23281e] px-5 py-2.5 text-[13.5px] font-semibold text-[#2e302b] dark:text-[#e4e8dc] transition-colors duration-150 hover:bg-[#e5e7de] dark:hover:bg-[#2c3326] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111210] dark:focus-visible:outline-[#d6f827]"
          >
            Reset Defaults
          </button>
        </div>
      </section>

      {/* Compact Brand Info */}
      <div className="mt-6 flex items-center justify-between px-1 text-[12px] text-[#6f726a] dark:text-[#888f80]">
        <span className="font-semibold text-[#2f312c] dark:text-[#d7dcd0]">MINIGO Hub</span>
        <span>Version 1.0</span>
      </div>
    </div>
  );
}
