import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_PREFERENCES,
  SETTINGS_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyMotionPreference,
  applyThemeMeta,
  loadPreferences,
  savePreferences,
} from '@/lib/storage';
import type {
  AppPreferences,
  LayoutProfileId,
  ResolvedTheme,
  SidebarModePreference,
  StartupBehavior,
  ThemePreference,
} from '@/types/workspace';

interface PreferencesContextValue {
  preferences: AppPreferences;
  systemTheme: ResolvedTheme;
  resolvedTheme: ResolvedTheme;
  sidebarCollapsed: boolean;
  setTheme: (theme: ThemePreference) => void;
  setSidebarDefaultMode: (mode: SidebarModePreference) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setReduceMotion: (reduceMotion: boolean) => void;
  setStartupBehavior: (behavior: StartupBehavior) => void;
  setDefaultLayoutProfile: (profile: LayoutProfileId) => void;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function getCurrentSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getCurrentSystemTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    () => loadPreferences().sidebarDefaultMode === 'collapsed'
  );
  const lastSavedJsonRef = useRef<string>('');

  // Sync <meta name="color-scheme">, reduced motion root flag, and localStorage without redundant writes
  useEffect(() => {
    applyThemeMeta(preferences.theme);
    applyMotionPreference(preferences.reduceMotion);
    const serialized = JSON.stringify(preferences);
    if (serialized !== lastSavedJsonRef.current) {
      lastSavedJsonRef.current = serialized;
      savePreferences(preferences);
    }
  }, [preferences]);

  // Listen for OS light/dark preference changes
  useEffect(() => {
    if (!window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Sync preferences if changed from another WebView/window via storage event
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === SETTINGS_STORAGE_KEY) {
        const next = loadPreferences();
        setPreferences(next);
        setSidebarCollapsed(next.sidebarDefaultMode === 'collapsed');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const setTheme = useCallback((theme: ThemePreference) => {
    setPreferences((prev) => ({ ...prev, theme }));
  }, []);

  const setSidebarDefaultMode = useCallback((sidebarDefaultMode: SidebarModePreference) => {
    setPreferences((prev) => ({ ...prev, sidebarDefaultMode }));
    setSidebarCollapsed(sidebarDefaultMode === 'collapsed');
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const setReduceMotion = useCallback((reduceMotion: boolean) => {
    setPreferences((prev) => ({ ...prev, reduceMotion }));
  }, []);

  const setStartupBehavior = useCallback((startupBehavior: StartupBehavior) => {
    setPreferences((prev) => ({ ...prev, startupBehavior }));
  }, []);

  const setDefaultLayoutProfile = useCallback((defaultLayoutProfile: LayoutProfileId) => {
    setPreferences((prev) => ({ ...prev, defaultLayoutProfile }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
    setSidebarCollapsed(DEFAULT_PREFERENCES.sidebarDefaultMode === 'collapsed');
  }, []);

  const resolvedTheme: ResolvedTheme =
    preferences.theme === 'system' ? systemTheme : preferences.theme;

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      systemTheme,
      resolvedTheme,
      sidebarCollapsed,
      setTheme,
      setSidebarDefaultMode,
      setSidebarCollapsed,
      toggleSidebar,
      setReduceMotion,
      setStartupBehavior,
      setDefaultLayoutProfile,
      updatePreferences,
      resetPreferences,
    }),
    [
      preferences,
      systemTheme,
      resolvedTheme,
      sidebarCollapsed,
      setTheme,
      setSidebarDefaultMode,
      toggleSidebar,
      setReduceMotion,
      setStartupBehavior,
      setDefaultLayoutProfile,
      updatePreferences,
      resetPreferences,
    ]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return context;
}
