import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api } from '../api';
import {
  DEFAULT_SITE_THEME,
  resolveThemeArtwork,
  resolveThemeCopy,
  sanitizeSiteTheme,
  SiteThemeAnimationLevel,
  SiteThemeConfig,
  SiteThemePreset,
} from './siteTheme';

const OVERRIDE_PRESET_KEY = 'hl43_theme_preset_override';
const OVERRIDE_ANIM_KEY = 'hl43_theme_anim_override';
export const SITE_THEME_UPDATED_EVENT = 'site-theme-updated';

interface SiteThemeContextValue {
  serverConfig: SiteThemeConfig;
  effectivePreset: SiteThemePreset;
  effectiveAnimation: SiteThemeAnimationLevel;
  userPresetOverride: SiteThemePreset | null;
  userAnimationOverride: SiteThemeAnimationLevel | null;
  artwork: { hero: string; workflow: string };
  copy: { badge: string; greeting: string; subtitle: string };
  ready: boolean;
  setUserPresetOverride: (preset: SiteThemePreset | null) => void;
  setUserAnimationOverride: (level: SiteThemeAnimationLevel | null) => void;
  refreshFromServer: () => void;
}

const SiteThemeContext = createContext<SiteThemeContextValue>({
  serverConfig: DEFAULT_SITE_THEME,
  effectivePreset: 'default',
  effectiveAnimation: 'rich',
  userPresetOverride: null,
  userAnimationOverride: null,
  artwork: resolveThemeArtwork('default'),
  copy: resolveThemeCopy('default', DEFAULT_SITE_THEME),
  ready: false,
  setUserPresetOverride: () => {},
  setUserAnimationOverride: () => {},
  refreshFromServer: () => {},
});

function clearLegacyOverrides() {
  try {
    window.localStorage.removeItem(OVERRIDE_PRESET_KEY);
    window.localStorage.removeItem(OVERRIDE_ANIM_KEY);
  } catch {
    // Ignore storage access failures in private/restricted contexts.
  }
}

export function notifySiteThemeUpdated() {
  window.dispatchEvent(new CustomEvent(SITE_THEME_UPDATED_EVENT));
}

export function SiteThemeProvider({ children }: { children: ReactNode }) {
  // Initial render stays identical to SSR defaults to avoid hydration mismatches on '/'.
  const [serverConfig, setServerConfig] = useState<SiteThemeConfig>(DEFAULT_SITE_THEME);
  const [ready, setReady] = useState(false);

  const loadCapabilities = useCallback((signal?: AbortSignal) => {
    api<{ siteTheme?: unknown }>('/health/capabilities', {
      cache: 'no-store',
      signal,
    })
      .then((caps) => {
        if (caps?.siteTheme) {
          setServerConfig(sanitizeSiteTheme(caps.siteTheme));
        }
        setReady(true);
      })
      .catch(() => {
        setReady(true);
      });
  }, []);

  useEffect(() => {
    clearLegacyOverrides();
    const controller = new AbortController();
    loadCapabilities(controller.signal);

    const onUpdated = () => {
      loadCapabilities();
    };

    window.addEventListener(SITE_THEME_UPDATED_EVENT, onUpdated);
    return () => {
      controller.abort();
      window.removeEventListener(SITE_THEME_UPDATED_EVENT, onUpdated);
    };
  }, [loadCapabilities]);

  const effectivePreset: SiteThemePreset = serverConfig.preset;
  const effectiveAnimation: SiteThemeAnimationLevel = serverConfig.animationLevel;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = effectivePreset;
    root.dataset.themeAnim = effectiveAnimation;
    root.dataset.themeYear = String(serverConfig.year);
  }, [effectivePreset, effectiveAnimation, serverConfig.year]);

  const value = useMemo<SiteThemeContextValue>(
    () => ({
      serverConfig,
      effectivePreset,
      effectiveAnimation,
      userPresetOverride: null,
      userAnimationOverride: null,
      artwork: resolveThemeArtwork(effectivePreset),
      copy: resolveThemeCopy(effectivePreset, serverConfig),
      ready,
      setUserPresetOverride: () => {},
      setUserAnimationOverride: () => {},
      refreshFromServer: () => loadCapabilities(),
    }),
    [serverConfig, effectivePreset, effectiveAnimation, ready, loadCapabilities],
  );

  return (
    <SiteThemeContext.Provider value={value}>
      {children}
    </SiteThemeContext.Provider>
  );
}

export function useSiteTheme() {
  return useContext(SiteThemeContext);
}
