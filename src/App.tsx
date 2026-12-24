import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { SplashScreen } from './components/SplashScreen';
import { GamesHub } from './components/GamesHub';
import type { AppPreferences } from './components/SettingsView';

const STORAGE_KEY = 'minigo_preferences_v1';
const THEME_KEY = 'minigo_theme_v1';

const DEFAULT_PREFERENCES: AppPreferences = {
  soundEffects: true,
  haptics: true,
  reducedMotion: false,
  notifications: false,
};

function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      soundEffects: typeof parsed.soundEffects === 'boolean' ? parsed.soundEffects : true,
      haptics: typeof parsed.haptics === 'boolean' ? parsed.haptics : true,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : false,
      notifications: typeof parsed.notifications === 'boolean' ? parsed.notifications : false,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function loadTheme(): boolean {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark';
  } catch {
    return false;
  }
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isExitingSplash, setIsExitingSplash] = useState(false);
  const [hubVisible, setHubVisible] = useState(false);
  const [splashKey, setSplashKey] = useState(0);
  const [preferences, setPreferences] = useState<AppPreferences>(loadPreferences);
  const [isDark, setIsDark] = useState<boolean>(loadTheme);
  const exitTimerRef = useRef<number | null>(null);
  const activeTransitionRef = useRef<ViewTransitionLike | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota errors
    }
  }, [preferences]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0e110c' : '#f4f3ee');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        clearTimeout(exitTimerRef.current);
      }
      document.documentElement.classList.remove('vt-active');
    };
  }, []);

  // Original circular radial wave animation — tuned to run butter-smooth with zero mid-frame repaints
  const handleToggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      if (
        preferences.haptics &&
        typeof navigator !== 'undefined' &&
        'vibrate' in navigator
      ) {
        navigator.vibrate(8);
      }

      const nextDark = !isDark;
      const root = document.documentElement;
      const doc = document as ViewTransitionDoc;
      const prefersReduced =
        preferences.reducedMotion ||
        (typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      const applyTheme = () => {
        if (nextDark) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
        setIsDark(nextDark);
      };

      if (!doc.startViewTransition || prefersReduced || !origin) {
        applyTheme();
        return;
      }

      // Cancel any previous in-flight transition cleanly
      try {
        activeTransitionRef.current?.skipTransition?.();
      } catch {
        // Ignore
      }

      try {
        const endRadius = Math.hypot(
          Math.max(origin.x, window.innerWidth - origin.x),
          Math.max(origin.y, window.innerHeight - origin.y),
        );

        // Freeze competing CSS transitions & heavy blur during snapshot + clip-path reveal
        root.classList.add('vt-active');

        const transition = doc.startViewTransition(() => {
          flushSync(applyTheme);
        });
        activeTransitionRef.current = transition;

        transition.ready
          .then(() => {
            root.animate(
              {
                clipPath: [
                  `circle(0px at ${origin.x}px ${origin.y}px)`,
                  `circle(${Math.ceil(endRadius)}px at ${origin.x}px ${origin.y}px)`,
                ],
              },
              {
                duration: 440,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              },
            );
          })
          .catch(() => {
            root.classList.remove('vt-active');
          });

        transition.finished
          .catch(() => {
            // Ignore aborted transition rejections
          })
          .finally(() => {
            if (activeTransitionRef.current === transition) {
              activeTransitionRef.current = null;
              root.classList.remove('vt-active');
            }
          });
      } catch {
        root.classList.remove('vt-active');
        applyTheme();
      }
    },
    [isDark, preferences.haptics, preferences.reducedMotion],
  );

  const handleSplashComplete = useCallback(() => {
    setIsExitingSplash(true);
    setHubVisible(true);

    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current);
    }
    exitTimerRef.current = window.setTimeout(() => {
      setShowSplash(false);
      setIsExitingSplash(false);
    }, 660);
  }, []);

  const handleReplaySplash = useCallback(() => {
    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current);
    }
    setHubVisible(false);
    setIsExitingSplash(false);
    setSplashKey((k) => k + 1);
    setShowSplash(true);
  }, []);

  const handleTogglePreference = useCallback((key: keyof AppPreferences) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const handleResetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#f4f3ee] dark:bg-[#0e110c]">
      {/* Page 2: Games Hub mounted underneath for silky zero-flicker transition */}
      <GamesHub
        visible={hubVisible}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        preferences={preferences}
        onTogglePreference={handleTogglePreference}
        onReplaySplash={handleReplaySplash}
        onResetPreferences={handleResetPreferences}
      />

      {/* Page 1: Splash Screen loading under 4 seconds with smooth fade-scale exit */}
      {showSplash && (
        <SplashScreen
          key={splashKey}
          isExiting={isExitingSplash}
          onComplete={handleSplashComplete}
          reducedMotion={preferences.reducedMotion}
          isDark={isDark}
        />
      )}
    </div>
  );
}
